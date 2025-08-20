import { TestCase, TestType, Complexity, Priority, TestStatus, ParsedTestFile } from '../types';

export class PlaywrightParser {
  /**
   * Validate that the file content is actually a Playwright test file
   */
  private isPlaywrightTestFile(content: string): boolean {
    // Check for Playwright-specific imports (more flexible)
    const playwrightImports = [
      /@playwright\/test/,
      /import.*test.*from.*@playwright/,
      /import.*expect.*from.*@playwright/,
      /import.*Page.*from.*playwright/,
      /import.*Browser.*from.*playwright/,
      /browserTest/,                  // Custom Playwright test configs
      /contextTest/,                  // Custom Playwright contexts
      /pageTest/,                     // Custom Playwright page tests
      /fixtureTest/,                  // Custom Playwright fixtures
      /from.*playwright/              // Any Playwright import
    ];

    // Check for Playwright-specific test patterns (more flexible)
    const playwrightPatterns = [
      /\bit\s*\(/,                    // it() function calls (common in Playwright)
      /test\s*\(/,                    // test() function calls
      /test\.describe\s*\(/,          // test.describe() calls
      /describe\s*\(/,                // describe() calls
      /page\./,                       // page object usage
      /browser\./,                    // browser object usage
      /context\./,                    // browser context usage
      /browserType\./,                // browserType usage
      /await.*page\./,                // async page operations
      /expect\(/,                     // expect assertions
      /locator\s*\(/,                 // locator usage
      /\.click\s*\(/,                 // click actions
      /\.fill\s*\(/,                  // fill actions
      /\.goto\s*\(/,                  // navigation
      /server\./,                     // test server usage (common in Playwright)
      /\.newPage\s*\(/,               // new page creation
      /\.newContext\s*\(/             // new context creation
    ];

    // Check for test function patterns
    const hasTestFunction = /\b(it|test|describe)\s*\(/.test(content);
    
    // Must have either Playwright import OR (test function + Playwright patterns)
    const hasPlaywrightImport = playwrightImports.some(pattern => pattern.test(content));
    const hasPlaywrightPatterns = playwrightPatterns.filter(pattern => pattern.test(content)).length >= 2;

    return hasPlaywrightImport || (hasTestFunction && hasPlaywrightPatterns);
  }

  /**
   * Parse a Playwright TypeScript test file and extract test cases
   */
  parseTestFile(filePath: string, content: string): ParsedTestFile {
    // Validate that this is actually a Playwright test file
    if (!this.isPlaywrightTestFile(content)) {
      throw new Error(`File ${filePath} does not appear to be a Playwright test file`);
    }
    const testCases: TestCase[] = [];
    const imports = this.extractImports(content);
    const suites = this.extractTestSuites(content);
    
    // Use regex with multiline flag to handle multi-line test declarations
    const testRegex = /(?:test\.(?:skip|fixme|only|fail|slow)|test|it\.(?:skip|fixme|only|fail|slow)|it)\s*\(\s*['"`]([^'"`]+)['"`]/gm;
    const suiteRegex = /(?:describe\.(?:skip|only)|test\.describe\.(?:skip|only|serial)|test\.describe|describe)\s*(?:\.\w+)?\s*\(\s*['"`]([^'"`]+)['"`]/gm;
    
    // Detect suite-level modifiers by finding standalone test.modifier() calls
    // These are not individual tests but apply to the entire suite
    
    let currentSuite = '';
    
    // Extract test cases
    let testMatch;
    while ((testMatch = testRegex.exec(content)) !== null) {
      const testName = testMatch[1];
      const matchIndex = testMatch.index;
      
      // Check if this is actually a suite-level modifier (not a real test)
      // Suite-level modifiers don't have an async function after the closing parenthesis
      const afterMatch = content.substring(matchIndex);
      const fullMatch = afterMatch.match(/^[^{]*?\)\s*;?\s*$/m);
      if (fullMatch && /^(?:test\.(?:skip|fixme|only|fail|slow)|it\.(?:skip|fixme|only|fail|slow))\s*\(/.test(afterMatch)) {
        // This is a suite-level modifier, skip it as a test case
        continue;
      }
      
      // Find the line number
      const beforeMatch = content.substring(0, matchIndex);
      const lineNumber = beforeMatch.split('\n').length;
      
      // Find the suite context for this test and check if it has modifiers
      let testSuite = '';
      let bestSuiteIndex = -1;
      let suiteModifier = '';
      
      // Reset suite regex and find the closest preceding suite
      suiteRegex.lastIndex = 0;
      let currentSuiteMatch;
      while ((currentSuiteMatch = suiteRegex.exec(content)) !== null) {
        if (currentSuiteMatch.index < matchIndex && currentSuiteMatch.index > bestSuiteIndex) {
          bestSuiteIndex = currentSuiteMatch.index;
          testSuite = currentSuiteMatch[1];
          
          // Check if this suite is skipped by examining the full match
          const fullSuiteMatch = currentSuiteMatch[0];
          if (/(?:describe\.skip|test\.describe\.skip)\s*\(/i.test(fullSuiteMatch)) {
            suiteModifier = 'skip';
          }
        }
      }
      
      // Check for suite-level modifiers using a safer approach
      // Look for test.modifier() calls that appear before this test but after the suite declaration
      if (bestSuiteIndex >= 0) {
        const suiteToTestContent = content.substring(bestSuiteIndex, matchIndex);
        
        // Check for suite-level modifiers (simple approach)
        if (/test\.skip\s*\(/i.test(suiteToTestContent)) {
          suiteModifier = 'skip';
        } else if (/test\.fixme\s*\(/i.test(suiteToTestContent)) {
          suiteModifier = 'fixme';
        } else if (/test\.only\s*\(/i.test(suiteToTestContent)) {
          suiteModifier = 'only';
        } else if (/test\.fail\s*\(/i.test(suiteToTestContent)) {
          suiteModifier = 'fail';
        } else if (/test\.slow\s*\(/i.test(suiteToTestContent)) {
          suiteModifier = 'slow';
        }
      }
      
      const testCode = this.extractTestCodeFromContent(content, matchIndex);
      const testCase = this.createTestCase(
        filePath,
        testName,
        testSuite,
        lineNumber,
        testCode,
        content,
        suiteModifier
      );
      testCases.push(testCase);
    }

    return {
      filePath,
      testCases,
      imports,
      totalTests: testCases.length,
      suites
    };
  }

  /**
   * Extract import statements from the file
   */
  private extractImports(content: string): string[] {
    const importRegex = /^import\s+.*?from\s+['"`][^'"`]+['"`];?$/gm;
    const matches = content.match(importRegex);
    return matches || [];
  }

  /**
   * Extract test suite names
   */
  private extractTestSuites(content: string): string[] {
    const suiteRegex = /(?:describe\.(?:skip|only)|test\.describe\.(?:skip|only|serial)|test\.describe|describe)\s*(?:\.\w+)?\s*\(\s*['"`]([^'"`]+)['"`]/gm;
    const suites: string[] = [];
    let match;
    
    while ((match = suiteRegex.exec(content)) !== null) {
      suites.push(match[1]);
    }
    
    return suites;
  }

  /**
   * Extract test code snippet from content starting at a given index
   */
  private extractTestCodeFromContent(content: string, startIndex: number): string {
    const lines = content.split('\n');
    const beforeMatch = content.substring(0, startIndex);
    const lineNumber = beforeMatch.split('\n').length - 1; // 0-based index
    
    return this.extractTestCode(lines, lineNumber);
  }

  /**
   * Extract the full test code block
   */
  private extractTestCode(lines: string[], startIndex: number): string {
    let braceCount = 0;
    let codeLines: string[] = [];
    let started = false;
    
    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      codeLines.push(line);
      
      // Count braces to find the end of the test function
      for (const char of line) {
        if (char === '{') {
          braceCount++;
          started = true;
        } else if (char === '}') {
          braceCount--;
        }
      }
      
      if (started && braceCount === 0) {
        break;
      }
    }
    
    return codeLines.join('\n');
  }

  /**
   * Create a TestCase object from parsed information
   */
  private createTestCase(
    filePath: string,
    testName: string,
    suite: string,
    lineNumber: number,
    codeSnippet: string,
    fullContent: string,
    suiteModifier: string = ''
  ): TestCase {
    const directory = this.extractDirectoryFromPath(filePath);
    
    return {
      id: this.generateTestId(filePath, testName, lineNumber),
      name: testName,
      filePath,
      directory,
      category: suite || this.inferCategoryFromPath(filePath),
      testType: this.inferTestType(codeSnippet, filePath),
      complexity: this.assessComplexity(codeSnippet),
      priority: this.assessPriority(codeSnippet, testName),
      status: this.determineTestStatus(codeSnippet, testName, suiteModifier),
      lineNumber,
      codeSnippet: this.cleanCodeSnippet(codeSnippet)
    };
  }

  /**
   * Generate unique test ID
   */
  private generateTestId(filePath: string, testName: string, lineNumber: number): string {
    const pathHash = Buffer.from(filePath).toString('base64').slice(0, 8);
    const nameHash = Buffer.from(testName).toString('base64').slice(0, 8);
    return `${pathHash}-${nameHash}-${lineNumber}`;
  }

  /**
   * Extract directory from file path
   */
  private extractDirectoryFromPath(filePath: string): string {
    const parts = filePath.split('/');
    return parts.slice(0, -1).join('/');
  }

  /**
   * Infer Playwright test type from code content and file path
   */
  private inferTestType(codeSnippet: string, filePath: string): TestType {
    const content = codeSnippet.toLowerCase();
    const path = filePath.toLowerCase();
    
    // Path-based classification (more specific for Playwright)
    if (path.includes('e2e') || path.includes('end-to-end')) return TestType.E2E;
    if (path.includes('api') || path.includes('request')) return TestType.API;
    if (path.includes('performance') || path.includes('load')) return TestType.PERFORMANCE;
    if (path.includes('mobile') || path.includes('device')) return TestType.E2E;
    if (path.includes('visual') || path.includes('screenshot')) return TestType.UI;
    
    // Playwright-specific content analysis
    if (content.includes('page.goto') && content.includes('locator')) return TestType.E2E;
    if (content.includes('request.') || content.includes('apicontext') || content.includes('fetch')) return TestType.API;
    if (content.includes('screenshot') || content.includes('visual') || content.includes('compare')) return TestType.UI;
    if (content.includes('browser.newcontext') || content.includes('page.emulate')) return TestType.E2E;
    if (content.includes('performance') || content.includes('timing') || content.includes('metrics')) return TestType.PERFORMANCE;
    if (content.includes('test.slow()') || content.includes('timeout')) return TestType.PERFORMANCE;
    
    // Default for Playwright is typically E2E since it's primarily an E2E testing framework
    if (content.includes('page.') || content.includes('locator') || content.includes('click') || content.includes('fill')) {
      return TestType.E2E;
    }
    
    return TestType.E2E; // Default to E2E for Playwright tests
  }

  /**
   * Assess Playwright test complexity based on code structure and Playwright-specific patterns
   */
  private assessComplexity(codeSnippet: string): Complexity {
    const lines = codeSnippet.split('\n').length;
    const awaitCount = (codeSnippet.match(/await/g) || []).length;
    const loopCount = (codeSnippet.match(/for\s*\(|while\s*\(|forEach/g) || []).length;
    
    // Playwright-specific complexity indicators
    const pageActions = (codeSnippet.match(/page\.(click|fill|type|select|hover|drag)/g) || []).length;
    const locators = (codeSnippet.match(/locator\(/g) || []).length;
    const expectations = (codeSnippet.match(/expect\(/g) || []).length;
    const browserContexts = (codeSnippet.match(/browser\.newContext|context\./g) || []).length;
    const frameHandling = (codeSnippet.match(/frame\.|frameLocator/g) || []).length;
    const fileUploads = (codeSnippet.match(/setInputFiles|upload/g) || []).length;
    const networkInterception = (codeSnippet.match(/route\.|intercept|mock/g) || []).length;
    const multiplePages = (codeSnippet.match(/newPage\(|page\d+/g) || []).length;
    
    // Calculate complexity score
    let complexityScore = 0;
    
    // Basic code metrics
    if (lines > 50) complexityScore += 2;
    else if (lines > 25) complexityScore += 1;
    
    if (awaitCount > 15) complexityScore += 2;
    else if (awaitCount > 8) complexityScore += 1;
    
    if (loopCount > 2) complexityScore += 2;
    else if (loopCount > 0) complexityScore += 1;
    
    // Playwright-specific complexity
    if (pageActions > 10) complexityScore += 2;
    else if (pageActions > 5) complexityScore += 1;
    
    if (locators > 8) complexityScore += 1;
    if (expectations > 10) complexityScore += 1;
    if (browserContexts > 1) complexityScore += 1;
    if (frameHandling > 0) complexityScore += 2;
    if (fileUploads > 0) complexityScore += 1;
    if (networkInterception > 0) complexityScore += 2;
    if (multiplePages > 0) complexityScore += 2;
    
    // Special patterns that indicate high complexity
    if (codeSnippet.includes('test.step(')) complexityScore += 1;
    if (codeSnippet.includes('parallel')) complexityScore += 1;
    if (codeSnippet.includes('screenshot')) complexityScore += 1;
    
    if (complexityScore >= 5) return Complexity.HIGH;
    if (complexityScore >= 2) return Complexity.MEDIUM;
    return Complexity.LOW;
  }

  /**
   * Determine Playwright test status based on code content
   */
  private determineTestStatus(codeSnippet: string, testName: string, suiteModifier: string = ''): TestStatus {
    // If the suite has a modifier, apply it to all tests in the suite
    // unless the individual test has its own modifier that overrides this
    if (suiteModifier) {
      // Check if the test has its own .only modifier that would override the suite modifier
      if (/test\.only\s*\(/i.test(codeSnippet) || /it\.only\s*\(/i.test(codeSnippet)) {
        return TestStatus.ONLY;
      }
      
      // Apply suite-level modifier
      switch (suiteModifier.toLowerCase()) {
        case 'skip':
          return TestStatus.SKIPPED;
        case 'fixme':
          return TestStatus.FIXME;
        case 'fail':
          return TestStatus.FAIL;
        case 'only':
          return TestStatus.ONLY;
        case 'slow':
          return TestStatus.SLOW;
        default:
          break;
      }
    }
    
    // Check for Playwright test modifiers using more flexible regex patterns
    // This handles multi-line declarations and various whitespace patterns
    
    // test.skip() - highest precedence for skipped tests
    if (/test\.skip\s*\(/i.test(codeSnippet) || /it\.skip\s*\(/i.test(codeSnippet)) {
      return TestStatus.SKIPPED;
    }
    
    // test.fixme() - tests that need fixing
    if (/test\.fixme\s*\(/i.test(codeSnippet) || /it\.fixme\s*\(/i.test(codeSnippet)) {
      return TestStatus.FIXME;
    }
    
    // test.fail() - tests expected to fail
    if (/test\.fail\s*\(/i.test(codeSnippet) || /it\.fail\s*\(/i.test(codeSnippet)) {
      return TestStatus.FAIL;
    }
    
    // test.only() - tests that run exclusively
    if (/test\.only\s*\(/i.test(codeSnippet) || /it\.only\s*\(/i.test(codeSnippet)) {
      return TestStatus.ONLY;
    }
    
    // test.slow() - slow tests (still enabled but marked)
    if (/test\.slow\s*\(\s*\)/i.test(codeSnippet) || /it\.slow\s*\(\s*\)/i.test(codeSnippet)) {
      return TestStatus.SLOW;
    }
    
    // Default to enabled if no modifiers found
    return TestStatus.ENABLED;
  }

  /**
   * Assess Playwright test priority based on name and content
   */
  private assessPriority(codeSnippet: string, testName: string): Priority {
    const content = (codeSnippet + testName).toLowerCase();
    
    // Critical functionality tests
    if (content.includes('critical') || 
        content.includes('login') || 
        content.includes('auth') ||
        content.includes('payment') || 
        content.includes('checkout') ||
        content.includes('security') ||
        content.includes('data loss') ||
        content.includes('crash')) {
      return Priority.CRITICAL;
    }
    
    // High priority tests
    if (content.includes('important') || 
        content.includes('core') || 
        content.includes('main') ||
        content.includes('smoke') ||
        content.includes('sanity') ||
        content.includes('navigation') ||
        content.includes('user flow') ||
        content.includes('regression')) {
      return Priority.HIGH;
    }
    
    // Low priority tests
    if (content.includes('edge case') || 
        content.includes('optional') ||
        content.includes('visual') ||
        content.includes('tooltip') ||
        content.includes('animation') ||
        content.includes('cosmetic') ||
        content.includes('nice to have')) {
      return Priority.LOW;
    }
    
    // Playwright-specific priority indicators
    if (content.includes('test.skip') || content.includes('test.fixme')) {
      return Priority.LOW;
    }
    
    if (content.includes('test.slow')) {
      return Priority.MEDIUM; // Slow tests are typically not critical path
    }
    
    return Priority.MEDIUM;
  }

  /**
   * Clean up code snippet for export
   */
  private cleanCodeSnippet(codeSnippet: string): string {
    return codeSnippet
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');
  }

  /**
   * Infer category from file path
   */
  private inferCategoryFromPath(filePath: string): string {
    const parts = filePath.split('/');
    
    // Look for common test directory patterns
    for (const part of parts) {
      if (part.includes('auth')) return 'Authentication';
      if (part.includes('user')) return 'User Management';
      if (part.includes('payment') || part.includes('billing')) return 'Payment';
      if (part.includes('api')) return 'API';
      if (part.includes('ui') || part.includes('frontend')) return 'UI';
      if (part.includes('admin')) return 'Admin';
      if (part.includes('mobile')) return 'Mobile';
      if (part.includes('plugin')) return 'Plugins';
      if (part.includes('audit-log')) return 'Audit Log';
    }
    
    return 'General';
  }
}
