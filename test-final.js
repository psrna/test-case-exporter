// Final comprehensive test
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test } from "@playwright/test";

// Suite with conditional test.fixme (your original example)
test.describe("Auditor check for RBAC Plugin", () => {
  test.fixme(
    process.env.IS_OPENSHIFT === "false",
    "Failing on Kubernetes clusters, fix https://issues.redhat.com/browse/RHIDP-7559",
  );
  
  test("role-read → all", async () => {
    await rbacApi.getRoles();
  });

  test("policy-read → by-role", async () => {
    await rbacApi.getPoliciesByRole(ROLE_NAME);
  });
});

// Suite with simple skip
test.describe("Simple Suite", () => {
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
});`;

console.log('Starting comprehensive parse test...');
const parser = new PlaywrightParser();

try {
  const result = parser.parseTestFile('test.spec.ts', sampleCode);
  console.log('✅ Parse completed successfully!');
  console.log(`Found ${result.testCases.length} test cases:`);
  
  result.testCases.forEach((testCase, index) => {
    console.log(`${index + 1}. "${testCase.name}"`);
    console.log(`   Status: ${testCase.status}`);
    console.log(`   Suite: ${testCase.category}`);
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
  console.error('❌ Parse failed:', error.message);
}
