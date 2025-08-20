// Comprehensive test for suite-level modifiers
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test } from "@playwright/test";

// Suite with conditional test.fixme
test.describe("Suite with conditional fixme", () => {
  test.fixme(
    process.env.IS_OPENSHIFT === "false",
    "Failing on Kubernetes clusters, fix https://issues.redhat.com/browse/RHIDP-7559",
  );
  
  test("test affected by fixme", async ({ page }) => {
    await page.goto('/');
  });

  test.only("test.only overrides suite fixme", async ({ page }) => {
    await page.goto('/only');
  });
});

// Suite with simple test.skip
test.describe("Suite with simple skip", () => {
  test.skip("Simple skip message");
  
  test("test affected by skip", async ({ page }) => {
    await page.goto('/');
  });
});

// Normal suite for comparison
test.describe("Normal Suite", () => {
  test("normal test", async ({ page }) => {
    await page.goto('/');
  });

  test.skip("individually skipped test", async ({ page }) => {
    await page.goto('/skip');
  });
});

// Suite with describe.skip (existing functionality)
test.describe.skip("Describe Skip Suite", () => {
  test("test in describe skip", async ({ page }) => {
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
