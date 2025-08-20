// Test removal of User Interface category and Sub Category functionality
const { CategorizationEngine } = require('./dist/services/CategorizationEngine.js');

const testCases = [
  {
    id: '1',
    name: 'should handle UI components',
    filePath: 'tests/ui/components.spec.ts',
    directory: 'tests/ui',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 10,
    codeSnippet: 'test("should handle UI components", async ({ page }) => {});'
  },
  {
    id: '2',
    name: 'should validate form inputs',
    filePath: 'tests/forms/validation.spec.ts',
    directory: 'tests/forms',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 15,
    codeSnippet: 'test("should validate form inputs", async ({ page }) => {});'
  },
  {
    id: '3',
    name: 'should handle navigation menu',
    filePath: 'tests/navigation/menu.spec.ts',
    directory: 'tests/navigation',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 20,
    codeSnippet: 'test("should handle navigation menu", async ({ page }) => {});'
  },
  {
    id: '4',
    name: 'should handle plugin configuration',
    filePath: 'tests/plugins/config.spec.ts',
    directory: 'tests/plugins',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 25,
    codeSnippet: 'test("should handle plugin configuration", async ({ page }) => {});'
  },
  {
    id: '5',
    name: 'should handle unknown directory',
    filePath: 'tests/unknown/test.spec.ts',
    directory: 'tests/unknown',
    category: '',
    testType: 'End-to-End',
    complexity: 'Medium',
    priority: 'Medium',
    status: 'Enabled',
    lineNumber: 30,
    codeSnippet: 'test("should handle unknown directory", async ({ page }) => {});'
  }
];

console.log('🧪 Testing Removed Categories and No Sub Categories:\n');

const engine = new CategorizationEngine();
const categorized = engine.categorizeTestCases(testCases);

categorized.forEach((testCase, index) => {
  console.log(`${index + 1}. "${testCase.name}"`);
  console.log(`   Directory: ${testCase.directory}`);
  console.log(`   Category: ${testCase.category}`);
  // subCategory should not exist anymore
  if (testCase.subCategory !== undefined) {
    console.log(`   ❌ ERROR: subCategory still exists: ${testCase.subCategory}`);
  }
  console.log('');
});

console.log('📊 Category Distribution:');
const stats = engine.getCategoryStatistics(categorized);
Object.entries(stats).forEach(([category, count]) => {
  console.log(`   • ${category}: ${count} test(s)`);
});

console.log('\n🎯 Expected Results:');
console.log('   • "ui" directory → "Core" (User Interface category removed)');
console.log('   • "forms" directory → "Forms" (was subCategory, now main category)');
console.log('   • "navigation" directory → "Navigation" (was subCategory, now main category)');
console.log('   • "plugins" directory → "Plugins" (should still work)');
console.log('   • "unknown" directory → "Core" (default fallback)');
console.log('   • No subCategory field should exist');
