import { TestCase, CategoryRule, CategorizationResult, TestType } from '../types';

export class CategorizationEngine {
  private directoryRules: CategoryRule[] = [
    // Authentication & Security
    { pattern: /auth|login|signin|signup|register/i, category: 'Authentication', priority: 10 },
    { pattern: /security|permissions|roles|access/i, category: 'Security', priority: 9 },
    { pattern: /oauth|sso|saml|jwt/i, category: 'OAuth/SSO', priority: 10 },
    
    // User Management
    { pattern: /user|profile|account/i, category: 'User Management', priority: 8 },
    { pattern: /admin|administrator/i, category: 'Administration', priority: 8 },
    
    
    // API & Integration
    { pattern: /api|endpoint|service|integration/i, category: 'API', priority: 8 },
    { pattern: /webhook|callback|notification/i, category: 'Integration', priority: 7 },
    
    // UI & Frontend (User Interface category removed)
    { pattern: /form|input|validation/i, category: 'Forms', priority: 7 },
    { pattern: /navigation|menu|header|footer/i, category: 'Navigation', priority: 6 },
    
    // Data & Database
    { pattern: /database|db|data|migration/i, category: 'Data Management', priority: 7 },
    { pattern: /search|filter|sort|query/i, category: 'Search & Filter', priority: 6 },
    
    // Performance & Monitoring
    { pattern: /performance|load|stress|benchmark/i, category: 'Performance', priority: 8 },
    { pattern: /monitoring|logging|analytics/i, category: 'Monitoring', priority: 6 },
    
    // Mobile & Device
    { pattern: /mobile|ios|android|responsive/i, category: 'Mobile', priority: 7 },
    { pattern: /device|browser|cross-browser/i, category: 'Compatibility', priority: 6 },
    
    // Error Handling
    { pattern: /error|exception|failure|fallback/i, category: 'Error Handling', priority: 7 },
    { pattern: /retry|timeout|recovery/i, category: 'Recovery', priority: 7 },
    
    // Additional Patterns
    { pattern: /plugin/i, category: 'Plugins', priority: 8 },
    { pattern: /audit-log/i, category: 'Audit Log', priority: 8 },
    { pattern: /configuration/i, category: 'Configuration', priority: 8 }
  ];



  /**
   * Categorize test cases based on directory structure
   */
  categorizeTestCases(testCases: TestCase[]): TestCase[] {
    return testCases.map(testCase => {
      const directoryResult = this.categorizeByDirectory(testCase);
      
      return {
        ...testCase,
        category: directoryResult.category
      };
    });
  }

  /**
   * Categorize based on directory structure
   */
  private categorizeByDirectory(testCase: TestCase): CategorizationResult {
    const directoryPath = testCase.directory.toLowerCase();
    
    for (const rule of this.directoryRules) {
      if (rule.pattern.test(directoryPath)) {
        return {
          category: rule.category,
          confidence: 0.8,
          reason: `Matched directory pattern: ${rule.pattern.source}`
        };
      }
    }
    
    // Fallback to file path analysis
    const filePath = testCase.filePath.toLowerCase();
    for (const rule of this.directoryRules) {
      if (rule.pattern.test(filePath)) {
        return {
          category: rule.category,
          confidence: 0.6,
          reason: `Matched file path pattern: ${rule.pattern.source}`
        };
      }
    }
    
    return {
      category: 'Core',
      confidence: 0.1,
      reason: 'No directory pattern matched'
    };
  }

  /**
   * Get category statistics for a set of test cases
   */
  getCategoryStatistics(testCases: TestCase[]): Record<string, number> {
    const stats: Record<string, number> = {};
    
    testCases.forEach(testCase => {
      const category = testCase.category;
      stats[category] = (stats[category] || 0) + 1;
    });
    
    return stats;
  }

  /**
   * Suggest improvements for categorization
   */
  suggestImprovements(testCases: TestCase[]): string[] {
    const suggestions: string[] = [];
    const uncategorized = testCases.filter(tc => tc.category === 'Uncategorized');
    
    if (uncategorized.length > testCases.length * 0.3) {
      suggestions.push('Consider adding more specific directory structures or naming conventions');
    }
    
    const categories = this.getCategoryStatistics(testCases);
    const maxCategory = Object.keys(categories).reduce((a, b) => 
      categories[a] > categories[b] ? a : b
    );
    
    if (categories[maxCategory] > testCases.length * 0.5) {
      suggestions.push(`Consider breaking down the '${maxCategory}' category into more specific subcategories`);
    }
    
    return suggestions;
  }
}
