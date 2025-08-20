// Debug the skip detection
const sampleCode = `test.describe("Simple Suite", () => {
  test.skip("Simple skip message");
  
  test("test affected by skip", async ({ page }) => {
    await page.goto('/');
  });
});`;

const suiteRegex = /(?:describe\.(?:skip|only)|test\.describe\.(?:skip|only|serial)|test\.describe|describe)\s*(?:\.\w+)?\s*\(\s*['"`]([^'"`]+)['"`]/gm;
const testRegex = /(?:test\.(?:skip|fixme|only|fail|slow)|test|it\.(?:skip|fixme|only|fail|slow)|it)\s*\(\s*['"`]([^'"`]+)['"`]/gm;

console.log('--- Test matches ---');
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
    
    // Test the patterns
    const skipTest = /test\.skip\s*\(\s*(?!['""`])/i.test(suiteToTestContent);
    console.log('Skip pattern matches:', skipTest);
  }
  console.log('---');
}
