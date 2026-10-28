import { test, expect } from '@playwright/test';
import { loadEnv } from 'vite';

const env = loadEnv('production', process.cwd(), 'R2_');
const base = (env.R2_PUBLIC_BASE_URL || '').replace(/\/+$/, '');
const prefix = (env.R2_KEY_PREFIX || '').replace(/^\/+|\/+$/g, '');
const imageBase = `${base}${prefix ? `/${prefix}` : ''}`;
test.skip(!base, 'R2 public URL is not configured');

test('production images load from R2 across locales, viewports and product colors', async ({
  page,
}) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    for (const locale of ['vi', 'en', 'ko', 'zh-CN', 'ja']) {
      await page.goto('/');
      await page.locator('.header select').selectOption(locale);
      const hero = page.locator('.hero-media>img');
      await hero.evaluate((img: HTMLImageElement) => img.decode());
      expect(await hero.evaluate((img: HTMLImageElement) => img.currentSrc)).toBe(
        `${imageBase}/assets/photos/${width > 900 ? 'campaign-hero-wide' : 'campaign-hero'}.webp`,
      );
      for (const route of ['/product/fluivix-tshirts-1', '/collections', '/lookbook', '/about']) {
        await page.goto(route);
        const images = page.locator('main img');
        await expect(images.first()).toBeVisible();
        for (const img of await images.all()) {
          await expect(img).toHaveAttribute(
            'src',
            new RegExp(`^${imageBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/assets/`),
          );
        }
        await images.first().evaluate((img: HTMLImageElement) => img.decode());
      }
    }
  }
  await page.goto('/product/fluivix-tshirts-1');
  await page.locator('.header select').selectOption('en');
  for (const color of ['Ink', 'Sand', 'Olive']) {
    await page.getByRole('button', { name: color, exact: true }).click();
    const img = page.locator('.gallery-main img');
    await expect(img).toHaveAttribute(
      'src',
      `${imageBase}/assets/photos/p-001-${color.toLowerCase()}.webp`,
    );
    await img.evaluate((node: HTMLImageElement) => node.decode());
  }
});

test('R2 failures show inline placeholders without local image requests', async ({ page }) => {
  await page.route(`${base}/**`, (route) => route.abort());
  await page.setViewportSize({ width: 1440, height: 950 });
  const localImages: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image' && !request.url().startsWith(base))
      localImages.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('.hero-media>svg')).toBeVisible();
  await page.goto('/product/fluivix-tshirts-1');
  await expect(page.locator('.gallery-main svg')).toBeVisible();
  expect(localImages).toEqual([]);
});
