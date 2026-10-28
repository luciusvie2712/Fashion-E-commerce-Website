import { test, expect } from '@playwright/test';

test.skip(
  !process.env.FLUIVIX_PREVIEW && !process.env.FLUIVIX_BASE_URL,
  'Requires a prefixed production build',
);

for (const suffix of ['', '/']) {
  test(`template root renders with suffix ${JSON.stringify(suffix)}`, async ({ page }) => {
    if (process.env.FLUIVIX_PREVIEW === '1' && !process.env.FLUIVIX_BASE_URL && !suffix) {
      // Vite preview redirects directory roots to a trailing slash. Serve the
      // same built HTML at the exact URL to reproduce Vercel's 200 rewrite.
      await page.route('**/template/fashion-store', async (route) => {
        const response = await route.fetch({ url: `${route.request().url()}/index.html` });
        await route.fulfill({ response });
      });
    }
    const response = await page.goto(`/template/fashion-store${suffix}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('.hero-media')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/template/fashion-store${suffix}$`));
    await page.reload();
    await expect(page.locator('main h1').first()).toBeVisible();
    await page.locator('.header a[href="/template/fashion-store/shop"]').first().click();
    await expect(page).toHaveURL(/\/template\/fashion-store\/shop$/);
    await expect(page.locator('main h1').first()).toBeVisible();
  });
}
