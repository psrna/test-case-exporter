const { PlaywrightParser } = require('./dist/services/PlaywrightParser');
const { CategorizationEngine } = require('./dist/services/CategorizationEngine');
const fs = require('fs');
const path = require('path');

async function testLocalParsing() {
  console.log('🧪 Testing local file parsing...');
  
  const parser = new PlaywrightParser();
  const categorizer = new CategorizationEngine();
  
  // Read the example test file
  const testFilePath = './example-tests/auth/login.spec.ts';
  const content = fs.readFileSync(testFilePath, 'utf8');
  
  console.log('📄 Parsing test file:', testFilePath);
  
  // Parse the test file
  const parsedFile = parser.parseTestFile(testFilePath, content);
  
  console.log(`✅ Found ${parsedFile.testCases.length} test cases`);
  
  // Categorize test cases
  const categorizedTests = categorizer.categorizeTestCases(parsedFile.testCases);
  
  console.log('\n📋 Test Cases:');
  categorizedTests.forEach((testCase, index) => {
    console.log(`\n${index + 1}. ${testCase.name}`);
    console.log(`   Category: ${testCase.category}`);
    console.log(`   Type: ${testCase.testType}`);
    console.log(`   Priority: ${testCase.priority}`);
    console.log(`   Complexity: ${testCase.complexity}`);
    console.log(`   Tags: ${testCase.tags.join(', ')}`);
  });
  
  // Test CSV export functionality
  console.log('\n📊 Testing CSV export...');
  
  const csvRows = [];
  
  // Add header
  csvRows.push([
    'Test ID', 'Test Name', 'Description', 'Category', 'Sub Category',
    'Test Type', 'Priority', 'Complexity', 'File Path', 'Directory',
    'Line Number', 'Tags', 'Steps', 'Expected Result'
  ].join(','));

  // Add test case data
  categorizedTests.forEach(testCase => {
    const row = [
      testCase.id,
      `"${testCase.name}"`,
      `"${testCase.description || ''}"`,
      testCase.category,
      testCase.subCategory || '',
      testCase.testType.toString(),
      testCase.priority.toString(),
      testCase.complexity.toString(),
      testCase.filePath,
      testCase.directory,
      testCase.lineNumber.toString(),
      `"${testCase.tags.join('; ')}"`,
      `"${testCase.steps?.join('; ') || ''}"`,
      `"${testCase.expectedResult || ''}"`
    ];
    csvRows.push(row.join(','));
  });

  const csvContent = csvRows.join('\n');
  fs.writeFileSync('test_export.csv', csvContent, 'utf8');
  
  console.log('✅ CSV export successful: test_export.csv');
  console.log(`📊 Exported ${categorizedTests.length} test cases`);
  
  // Show file contents preview
  console.log('\n📄 CSV Preview (first 3 lines):');
  const lines = csvContent.split('\n');
  lines.slice(0, 3).forEach(line => console.log(line));
}

testLocalParsing().catch(console.error);
