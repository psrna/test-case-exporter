// Test to verify conditional test.fixme detection
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test } from "@playwright/test";
import { Common, setupBrowser } from "../../utils/common";

let common: Common;

test.describe("Auditor check for RBAC Plugin", () => {
  test.fixme(
    process.env.IS_OPENSHIFT === "false",
    "Failing on Kubernetes clusters, fix https://issues.redhat.com/browse/RHIDP-7559",
  );
  
  test.beforeAll(async ({ browser }, testInfo) => {
    const page = (await setupBrowser(browser, testInfo)).page;
    common = new Common(page);
    await common.loginAsKeycloakUser();
  });

  test("role-read → all", async () => {
    await rbacApi.getRoles();
  });

  test("policy-read → by-role", async () => {
    await rbacApi.getPoliciesByRole(ROLE_NAME);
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
