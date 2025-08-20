// Simple test to verify our multiline parsing works
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test } from "@playwright/test";
import { Common } from "../utils/common";

test.describe
  .serial("Verify TLS configuration with Postgres DB health check", () => {
  
  //TODO: Remove the skip once the issue is fixed
  test.skip("Verify successful DB connection and successful initialization of plugins with latest-1 postgres version", async ({
    page,
  }) => {
    const common = new Common(page);
    await common.loginAsGuest();
  });

  test("Normal enabled test", async ({ page }) => {
    await page.goto('/');
  });

  test.fixme("Test that needs fixing", async ({ page }) => {
    await page.goto('/broken');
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
  
} catch (error) {
  console.error('❌ Parsing failed:', error.message);
}
