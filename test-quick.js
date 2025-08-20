// Quick test to verify no infinite loop
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test } from "@playwright/test";

test.describe("Simple Test", () => {
  test.fixme(
    process.env.IS_OPENSHIFT === "false",
    "Failing on Kubernetes clusters",
  );
  
  test("simple test", async ({ page }) => {
    await page.goto('/');
  });
});`;

console.log('Starting parse test...');
const parser = new PlaywrightParser();

try {
  const result = parser.parseTestFile('test.spec.ts', sampleCode);
  console.log('✅ Parse completed successfully!');
  console.log(`Found ${result.testCases.length} test cases`);
  
  result.testCases.forEach((testCase, index) => {
    console.log(`${index + 1}. "${testCase.name}" - Status: ${testCase.status}`);
  });
  
} catch (error) {
  console.error('❌ Parse failed:', error.message);
}
