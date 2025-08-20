// Debug the regex patterns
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

const suiteModifierRegex = /(?:test\.(?:skip|fixme|only|fail|slow))\s*\(\s*(?:[^"'`]+,\s*)?['"`]([^'"`]+)['"`]/gm;

console.log('Testing suite modifier regex...');
let match;
while ((match = suiteModifierRegex.exec(sampleCode)) !== null) {
  console.log('Found suite modifier:', match[0]);
  console.log('Message:', match[1]);
  console.log('Index:', match.index);
  console.log('---');
}
