// Test directory-only categorization
const { CategorizationEngine } = require('./dist/services/CategorizationEngine.js');

const testCases = [
  {
    id: '1',
    name: 'should handle plugin management',
    filePath: 'tests/plugins/management.spec.ts',
    directory: 'tests/plugins',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 10,
    codeSnippet: 'test("should handle plugin management", async ({ page }) => { expect(page).toHaveTitle("Plugins"); });'
  },
  {
    id: '2',
    name: 'should log audit events',
    filePath: 'tests/audit-log/events.spec.ts',
    directory: 'tests/audit-log',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 15,
    codeSnippet: 'test("should log audit events", async ({ page }) => { await page.goto("/audit"); });'
  },
  {
    id: '3',
    name: 'should update configuration',
    filePath: 'tests/configuration/update.spec.ts',
    directory: 'tests/configuration',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 20,
    codeSnippet: 'test("should update configuration", async ({ page }) => { await page.goto("/config"); });'
  },
  {
    id: '4',
    name: 'should perform CRUD operations with smoke test patterns',
    filePath: 'tests/random/crud.spec.ts',
    directory: 'tests/random',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 25,
    codeSnippet: 'test("should perform CRUD operations with smoke test patterns", async ({ page }) => { /* smoke test with crud operations */ });'
  }
];

console.log('🏷️  Directory-Only Categorization Test:\n');

const engine = new CategorizationEngine();
const categorized = engine.categorizeTestCases(testCases);

categorized.forEach((testCase, index) => {
  console.log(`${index + 1}. "${testCase.name}"`);
  console.log(`   Directory: ${testCase.directory}`);
  console.log(`   Category: ${testCase.category}`);
  if (testCase.subCategory) {
    console.log(`   Sub Category: ${testCase.subCategory}`);
  }
  console.log('');
});

console.log('📊 Category Distribution:');
const stats = engine.getCategoryStatistics(categorized);
Object.entries(stats).forEach(([category, count]) => {
  console.log(`   • ${category}: ${count} test(s)`);
});

console.log('\n🎯 Key Points:');
console.log('   • Test #4 has "CRUD" and "smoke" in content but should be "Uncategorized"');
console.log('   • Only directory patterns should determine categories');
console.log('   • Content analysis is completely disabled');
