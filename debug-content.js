// Debug the content extraction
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

const suiteRegex = /(?:describe\.(?:skip|only)|test\.describe\.(?:skip|only|serial)|test\.describe|describe)\s*(?:\.\w+)?\s*\(\s*['"`]([^'"`]+)['"`]/gm;
const testRegex = /(?:test\.(?:skip|fixme|only|fail|slow)|test|it\.(?:skip|fixme|only|fail|slow)|it)\s*\(\s*['"`]([^'"`]+)['"`]/gm;

console.log('Content:');
console.log(sampleCode);
console.log('\n--- Suite matches ---');

let suiteMatch;
while ((suiteMatch = suiteRegex.exec(sampleCode)) !== null) {
  console.log('Suite:', suiteMatch[1], 'at index:', suiteMatch.index);
}

console.log('\n--- Test matches ---');
suiteRegex.lastIndex = 0; // Reset
let testMatch;
while ((testMatch = testRegex.exec(sampleCode)) !== null) {
  console.log('Test:', testMatch[1], 'at index:', testMatch.index);
  
  // Find closest suite
  suiteRegex.lastIndex = 0;
  let bestSuiteIndex = -1;
  let currentSuiteMatch;
  while ((currentSuiteMatch = suiteRegex.exec(sampleCode)) !== null) {
    if (currentSuiteMatch.index < testMatch.index && currentSuiteMatch.index > bestSuiteIndex) {
      bestSuiteIndex = currentSuiteMatch.index;
    }
  }
  
  if (bestSuiteIndex >= 0) {
    const suiteToTestContent = sampleCode.substring(bestSuiteIndex, testMatch.index);
    console.log('Content between suite and test:');
    console.log('---START---');
    console.log(suiteToTestContent);
    console.log('---END---');
    
    // Test the regex
    const fixmeTest = /test\.fixme\s*\(\s*(?:[^)]*,\s*)?['"`][^'"`]*['"`]\s*\)\s*;?\s*$/m.test(suiteToTestContent);
    console.log('Fixme regex matches:', fixmeTest);
  }
}
