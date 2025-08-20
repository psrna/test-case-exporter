// Comprehensive test for all status detection scenarios
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test } from "@playwright/test";

// Normal describe block
test.describe("Normal Suite", () => {
  test("normal test", async ({ page }) => {
    await page.goto('/');
  });

  test.skip("individually skipped test", async ({ page }) => {
    await page.goto('/skip');
  });

  test.fixme("individually fixme test", async ({ page }) => {
    await page.goto('/fixme');
  });
});

// Skipped describe block
test.describe.skip("Skipped Suite", () => {
  test("test in skipped suite", async ({ page }) => {
    await page.goto('/');
  });

  test.only("test.only in skipped suite", async ({ page }) => {
    await page.goto('/only');
  });

  test.skip("test.skip in skipped suite", async ({ page }) => {
    await page.goto('/skip');
  });
});

// describe.only block
describe.only("Only Suite", () => {
  test("test in only suite", async ({ page }) => {
    await page.goto('/');
  });
});`;

const parser = new PlaywrightParser();
try {
  const result = parser.parseTestFile('test.spec.ts', sampleCode);
  console.log('✅ Parsing successful!');
  console.log(`Found ${result.testCases.length} test cases:`);
  
  result.testCases.forEach((testCase, index) => {
    console.log(`${index + 1}. "${testCase.name}"`);
    console.log(`   Status: ${testCase.status}`);
    console.log(`   Suite: ${testCase.category}`);
    console.log(`   Line: ${testCase.lineNumber}`);
    console.log('');
  });
  
  // Count status distribution
  const statusCounts = {};
  result.testCases.forEach(testCase => {
    statusCounts[testCase.status] = (statusCounts[testCase.status] || 0) + 1;
  });
  
  console.log('📊 Status Distribution:');
  Object.entries(statusCounts).forEach(([status, count]) => {
    console.log(`   ${status}: ${count}`);
  });
  
} catch (error) {
  console.error('❌ Parsing failed:', error.message);
}
