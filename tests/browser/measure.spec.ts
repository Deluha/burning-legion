/** The page that measures how fast a device searches. */
import { expect, test } from '@playwright/test';

test('measures every contract and gives the numbers as text', async ({ page }) => {
  // The searches for two demons take several seconds each.
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/measure.html');
  await page.getByLabel('Which phone is it?').fill('Test phone');
  await page.getByRole('button', { name: 'Start measuring' }).click();
  const report = page.getByLabel('The numbers so far');
  await expect(report).toHaveValue(/Empty page: usually \d+\.\d\d s, at worst \d+\.\d\d s \(5 times, leaky\)/);
  await page.getByRole('button', { name: 'Copy the numbers' }).click();
  await expect(page.getByText('Done.', { exact: true })).toBeVisible({ timeout: 200_000 });
  await expect(report).toHaveValue(/^Phone: Test phone\n/);
  await expect(report).toHaveValue(/\nImpossible contract: .*impossible\)\nAirtight contract: .*airtight\)\n/);
  await expect(report).toHaveValue(/\nTwo demons, airtight for one: .*airtight\)\nTwo demons, more than the search allows: .*too big\)\nTwo demons, impossible contract: .*impossible\)$/);
  await expect(page.getByText(/^Copied|copy it by hand/)).toHaveCount(0); // More numbers have come since.
  expect(await page.evaluate('document.documentElement.scrollWidth')).toBeLessThanOrEqual(360);
});

test('a demon that breaks down is part of the numbers', async ({ page }) => {
  await page.route('**/demon.worker*', (route) => route.fulfill({
    contentType: 'text/javascript', body: 'onmessage = () => { throw new Error("broken"); };',
  }));
  await page.goto('/measure.html');
  await page.getByRole('button', { name: 'Start measuring' }).click();
  await expect(page.getByLabel('The numbers so far')).toHaveValue(/It stopped early\. The demon broke down on "Empty page"\.$/);
});
