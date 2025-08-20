// Test to verify describe.skip detection
const { PlaywrightParser } = require('./dist/services/PlaywrightParser.js');

const sampleCode = `import { test as base } from "@playwright/test";
import GithubApi from "../support/api/github";
import { CATALOG_FILE, JANUS_QE_ORG } from "../utils/constants";
import { Common } from "../utils/common";
import { assert } from "console";
import { Catalog } from "../support/pages/catalog";

type GithubDiscoveryFixture = {
  catalogPage: Catalog;
  githubApi: GithubApi;
  testOrganization: string;
};

const test = base.extend<GithubDiscoveryFixture>({
  catalogPage: async ({ page }, use) => {
    await new Common(page).loginAsGithubUser();
    const catalog = new Catalog(page);
    await catalog.go();
    use(catalog);
  },
  githubApi: new GithubApi(),
  testOrganization: JANUS_QE_ORG,
});

//TODO: skipping due to RHIDP-4992
test.describe.skip("Github Discovery Catalog", () => {
  test(\`Discover Organization's Catalog\`, async ({
    catalogPage,
    githubApi,
    testOrganization,
  }) => {
    const organizationRepos = await githubApi.getReposFromOrg(testOrganization);
    const reposNames: string[] = organizationRepos.map((repo) => repo["name"]);
    const realComponents: string[] = reposNames.filter(
      async (repo) =>
        await githubApi.fileExistsOnRepo(
          \`\${testOrganization}/\${repo}\`,
          CATALOG_FILE,
        ),
    );

    for (let i = 0; i != realComponents.length; i++) {
      const repo = realComponents[i];
      await catalogPage.search(repo);
      const row = await catalogPage.tableRow(repo);
      assert(await row.isVisible());
    }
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
