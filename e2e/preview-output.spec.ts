import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from 'vite';
import { routeInventory } from '../src/app/route-inventory';

const prefix = '/template/fashion-store';
test.skip(process.env.FLUIVIX_PREVIEW !== '1', 'Run against the production preview build');

test('direct output excludes images and source metadata and embeds only public R2 configuration', () => {
  const output = path.resolve('../../fluivix-preview/public/template/fashion-store');
  const files = fs
    .readdirSync(output, { recursive: true })
    .map(String)
    .filter((file) => fs.statSync(path.join(output, file)).isFile());
  expect(files).toContain('index.html');
  expect(files.some((file) => /\.(webp|png|jpe?g|svg|ico|json|md)$/i.test(file))).toBe(false);
  expect(fs.existsSync('dist')).toBe(false);
  const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
  expect(html).toContain(`${prefix}/assets/`);
  const env = loadEnv('production', process.cwd(), 'R2_');
  expect(html).toContain(`${env.R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/`);
  const bundles = files
    .filter((file) => file.endsWith('.js'))
    .map((file) => fs.readFileSync(path.join(output, file), 'utf8'))
    .join('\n');
  for (const key of ['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']) {
    if (env[key]) expect(bundles.includes(env[key]), `${key} must stay private`).toBe(false);
  }
});

for (const locale of ['vi', 'en', 'ko', 'zh-CN', 'ja']) {
  test(`all 34 routes work under the preview prefix in ${locale}`, async ({ page }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${prefix}/`);
    await page.locator('.header select').selectOption(locale);
    await page.evaluate(() => {
      const identity = JSON.parse(localStorage.getItem('fluivix:v1:identity')!);
      identity.state.session = 'demo-user';
      localStorage.setItem('fluivix:v1:identity', JSON.stringify(identity));
      localStorage.setItem(
        'fluivix:v1:shopping',
        JSON.stringify({
          version: 1,
          state: {
            carts: { 'demo-user': [{ productId: 'p-001', variantId: 'p-001-ink-M', quantity: 1 }] },
            intent: {
              id: 'prefix-intent',
              ownerId: 'demo-user',
              source: 'BUY_NOW',
              items: [{ productId: 'p-001', variantId: 'p-001-ink-M', quantity: 1 }],
            },
          },
        }),
      );
    });
    for (const [pattern] of routeInventory) {
      let route = pattern
        .replace('/category/:slug', '/category/tshirts')
        .replace('/collections/:slug', '/collections/everyday')
        .replace('/product/:slug', '/product/fluivix-tshirts-1')
        .replace(':id', 'FLX-DEMO-1');
      if (route === '/checkout/payment') route += '?orderId=FLX-DEMO-6';
      if (route === '/checkout/success') route += '?orderId=FLX-DEMO-1';
      const response = await page.goto(`${prefix}${route}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator('main h1').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page).not.toHaveURL(/login\?redirect=/);
      const hrefs = await page
        .locator('a[href^="/"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      expect(
        hrefs.every((href) => href === prefix || href?.startsWith(`${prefix}/`)),
        route,
      ).toBe(true);
    }
    await page.goto(`${prefix}/product/fluivix-tshirts-1`);
    await page.reload();
    await expect(page.locator('main h1')).toBeVisible();
    await page.locator('.gallery-main img').evaluate((img: HTMLImageElement) => img.decode());
    await page.evaluate(() => document.fonts.ready);
    if (locale === 'vi')
      expect(await page.evaluate(() => document.fonts.check('16px Gelasio'))).toBe(true);
    expect(errors).toEqual([]);
  });
}
