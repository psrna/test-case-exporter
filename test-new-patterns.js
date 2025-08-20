// Test the new directory patterns
const { CategorizationEngine } = require('./dist/services/CategorizationEngine.js');

// Mock test cases with the new directory patterns
const mockTestCases = [
  {
    id: '1',
    name: 'should load plugin configuration',
    filePath: 'tests/plugins/config.spec.ts',
    directory: 'tests/plugins',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 10,
    codeSnippet: 'test("should load plugin configuration", async ({ page }) => { await page.goto("/plugins"); });'
  },
  {
    id: '2', 
    name: 'should track user actions in audit log',
    filePath: 'tests/audit-log/tracking.spec.ts',
    directory: 'tests/audit-log',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 15,
    codeSnippet: 'test("should track user actions in audit log", async ({ page }) => { await page.goto("/audit"); });'
  },
  {
    id: '3',
    name: 'should update system configuration',
    filePath: 'tests/configuration/settings.spec.ts', 
    directory: 'tests/configuration',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 20,
    codeSnippet: 'test("should update system configuration", async ({ page }) => { await page.goto("/config"); });'
  },
  {
    id: '4',
    name: 'should handle normal user flow',
    filePath: 'tests/user/normal.spec.ts',
    directory: 'tests/user', 
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 25,
    codeSnippet: 'test("should handle normal user flow", async ({ page }) => { await page.goto("/user"); });'
  }
];

const engine = new CategorizationEngine();
const categorizedTests = engine.categorizeTestCases(mockTestCases);

console.log('🏷️  New Directory Pattern Categorization Results:\n');

categorizedTests.forEach((testCase, index) => {
  console.log(`${index + 1}. "${testCase.name}"`);
  console.log(`   Directory: ${testCase.directory}`);
  console.log(`   Category: ${testCase.category}`);
  if (testCase.subCategory) {
    console.log(`   Sub Category: ${testCase.subCategory}`);
  }
  console.log('');
});

// Show category statistics
const stats = engine.getCategoryStatistics(categorizedTests);
console.log('📊 Category Distribution:');
Object.entries(stats).forEach(([category, count]) => {
  console.log(`   ${category}: ${count} test(s)`);
});
