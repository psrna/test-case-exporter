import { test, expect } from '@playwright/test';

test.describe('Status Demo Tests', () => {
  test('normal enabled test', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Example/);
  });

  test.skip('skipped test due to bug', async ({ page }) => {
    // This test is skipped because of a known bug
    await page.goto('/broken-page');
  });

  test.fixme('test that needs fixing', async ({ page }) => {
    // This test needs to be fixed
    await page.goto('/');
  });

  test.only('exclusive test', async ({ page }) => {
    // This test runs exclusively when test.only is used
    await page.goto('/special');
  });

  test('slow test', async ({ page }) => {
    test.slow();
    await page.goto('/slow-page');
    await page.waitForTimeout(5000);
  });

  test.fail('test expected to fail', async ({ page }) => {
    // This test is expected to fail
    await page.goto('/');
    await expect(page).toHaveTitle(/NonExistent/);
  });
});

test.describe.skip('Entire suite skipped', () => {
  test('test in skipped suite', async ({ page }) => {
    await page.goto('/');
  });
});
