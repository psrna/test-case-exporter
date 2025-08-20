// Demo: How Tags and Description are extracted

function extractDescription(codeSnippet) {
  // Look for JSDoc comments (/** ... */)
  const commentMatch = codeSnippet.match(/\/\*\*([\s\S]*?)\*\//);
  if (commentMatch) {
    return commentMatch[1].replace(/\s*\*\s?/g, ' ').trim();
  }
  
  // Look for single-line comments (// ...)
  const singleCommentMatch = codeSnippet.match(/\/\/\s*(.+)/);
  if (singleCommentMatch) {
    return singleCommentMatch[1].trim();
  }
  
  return '';
}

function extractTags(codeSnippet, testName) {
  const tags = [];
  
  // 1. Extract tags from test name (e.g., @smoke, @regression)
  const tagMatches = testName.match(/@(\w+)/g);
  if (tagMatches) {
    tags.push(...tagMatches.map(tag => tag.substring(1)));
  }
  
  // 2. Extract tags from comments in code
  const commentTags = codeSnippet.match(/@(\w+)/g);
  if (commentTags) {
    tags.push(...commentTags.map(tag => tag.substring(1)));
  }
  
  // 3. Add implicit tags based on Playwright-specific content
  if (codeSnippet.includes('test.slow()')) tags.push('slow');
  if (codeSnippet.includes('test.skip()')) tags.push('skip');
  if (codeSnippet.includes('test.fixme()')) tags.push('fixme');
  
  // Remove duplicates
  return [...new Set(tags)];
}

console.log('🏷️  TAGS AND DESCRIPTION EXTRACTION DEMO\n');

// Example 1: Test with JSDoc comment
const example1 = {
  testName: 'should login with valid credentials @smoke',
  codeSnippet: `/**
 * This test verifies that users can successfully log in
 * with valid username and password credentials
 * @regression @critical
 */
test('should login with valid credentials @smoke', async ({ page }) => {
  await page.goto('/login');
  await page.fill('#username', 'user@example.com');
  await page.fill('#password', 'password123');
  await page.click('#login-button');
  await expect(page).toHaveURL('/dashboard');
});`
};

console.log('📝 Example 1: JSDoc Comment');
console.log('Test Name:', example1.testName);
console.log('Description:', extractDescription(example1.codeSnippet));
console.log('Tags:', extractTags(example1.codeSnippet, example1.testName));
console.log('');

// Example 2: Test with single-line comment
const example2 = {
  testName: 'should handle network timeout',
  codeSnippet: `// Test network timeout handling with slow connection
test('should handle network timeout', async ({ page }) => {
  test.slow(); // Mark as slow test
  await page.goto('/api/data');
  await expect(page.locator('.loading')).toBeVisible();
});`
};

console.log('📝 Example 2: Single-line Comment');
console.log('Test Name:', example2.testName);
console.log('Description:', extractDescription(example2.codeSnippet));
console.log('Tags:', extractTags(example2.codeSnippet, example2.testName));
console.log('');

// Example 3: Test with skip/fixme
const example3 = {
  testName: 'broken test case @bug',
  codeSnippet: `test('broken test case @bug', async ({ page }) => {
  test.fixme(); // TODO: Fix this test
  test.skip(); // Skip for now
  // This test is currently broken due to API changes
  await page.goto('/broken-page');
});`
};

console.log('📝 Example 3: Skip/Fixme Test');
console.log('Test Name:', example3.testName);
console.log('Description:', extractDescription(example3.codeSnippet));
console.log('Tags:', extractTags(example3.codeSnippet, example3.testName));
console.log('');

// Example 4: Test with no comments
const example4 = {
  testName: 'should validate form input',
  codeSnippet: `test('should validate form input', async ({ page }) => {
  await page.goto('/form');
  await page.fill('#email', 'invalid-email');
  await page.click('#submit');
  await expect(page.locator('.error')).toBeVisible();
});`
};

console.log('📝 Example 4: No Comments');
console.log('Test Name:', example4.testName);
console.log('Description:', extractDescription(example4.codeSnippet));
console.log('Tags:', extractTags(example4.codeSnippet, example4.testName));
console.log('');

console.log('📋 EXTRACTION RULES SUMMARY:');
console.log('');
console.log('🏷️  TAGS are extracted from:');
console.log('   1. Test name: @smoke, @regression, @critical');
console.log('   2. Code comments: @tag1, @tag2');
console.log('   3. Playwright methods: test.slow(), test.skip(), test.fixme()');
console.log('   4. Duplicates are automatically removed');
console.log('');
console.log('📝 DESCRIPTION is extracted from:');
console.log('   1. JSDoc comments (/** ... */) - preferred');
console.log('   2. Single-line comments (// ...)');
console.log('   3. If no comments found, description is empty');
console.log('   4. JSDoc formatting (* symbols) is cleaned up');
