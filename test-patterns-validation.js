// Test to validate the new directory patterns are working
const { CategorizationEngine } = require('./dist/services/CategorizationEngine.js');

const testCases = [
  {
    id: '1',
    name: 'should load plugin settings',
    filePath: 'tests/plugins/settings.spec.ts',
    directory: 'tests/plugins',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 10,
    codeSnippet: 'test("should load plugin settings", async ({ page }) => {});'
  },
  {
    id: '2',
    name: 'should track audit events',
    filePath: 'tests/audit-log/events.spec.ts',
    directory: 'tests/audit-log',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 15,
    codeSnippet: 'test("should track audit events", async ({ page }) => {});'
  },
  {
    id: '3',
    name: 'should update configuration values',
    filePath: 'tests/configuration/values.spec.ts',
    directory: 'tests/configuration',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 20,
    codeSnippet: 'test("should update configuration values", async ({ page }) => {});'
  }
];

console.log('🧪 Testing New Directory Patterns...\n');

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

console.log('\n✅ Pattern validation complete!');
