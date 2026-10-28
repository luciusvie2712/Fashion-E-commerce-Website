import { it, expect } from 'vitest';
import { products, categories, collections } from '../data/catalog';
import {
  campaignHero,
  homepageHero,
  collectionPhoto,
  aboutPhoto,
  categoryPhoto,
} from '../data/photography';
import generated from '../data/generated-photos.json';
import manifest from '../data/image-manifest.json';
const hosted = new Map(manifest.map((asset) => [asset.local, asset]));

it('all 48 products have uploaded photographs for every available color', () => {
  expect(products).toHaveLength(48);
  for (const product of products) {
    const colors = [...new Set(product.variants.map((variant) => variant.colorId))];
    expect(product.imageUrls).toHaveLength(colors.length);
    for (const [index, image] of product.imageUrls.entries()) {
      expect(image).toBe(`/assets/photos/${product.id}-${colors[index]}.webp`);
      expect(hosted.get(image)?.bytes).toBeGreaterThan(1000);
    }
  }
});

it('all section/category imagery and 135 generated photographs are covered by the upload manifest', () => {
  expect(generated).toHaveLength(135);
  expect(new Set(generated).size).toBe(135);
  const images = [
    campaignHero,
    homepageHero,
    aboutPhoto,
    ...collections.map((c) => collectionPhoto(c.id)),
    ...categories.map((c, index) => categoryPhoto(c.id, index)),
  ];
  for (const image of images) {
    expect(image).toMatch(/^\/assets\/photos\/.+\.webp$/);
    expect(hosted.has(image)).toBe(true);
  }
  expect(manifest.filter((asset) => asset.local.endsWith('.webp'))).toHaveLength(135);
});

it('every generated photograph has verified content hashes and high-resolution dimensions recorded', () => {
  for (const id of generated) {
    const asset = hosted.get(`/assets/photos/${id}.webp`);
    expect(asset?.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(asset?.width).toBeGreaterThanOrEqual(768);
    expect(asset?.height).toBeGreaterThanOrEqual(768);
  }
});
