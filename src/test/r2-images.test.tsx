import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { imageUrl } from '../lib/image-url';
import { LocalImage } from '../components/LocalImage';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

it('maps bundled images to the configured prefix without changing unrelated URLs', () => {
  const base = 'https://images.example.com/fashion-store/';
  expect(imageUrl('/assets/photos/p-001-ink.webp', base)).toBe(
    'https://images.example.com/fashion-store/assets/photos/p-001-ink.webp',
  );
  expect(imageUrl('/assets/campaign.svg', base)).toBe(
    'https://images.example.com/fashion-store/assets/campaign.svg',
  );
  expect(imageUrl('/assets/photos/p-001-ink.webp', '')).toBe('/assets/photos/p-001-ink.webp');
  expect(imageUrl('https://other.example.com/a.webp', base)).toBe(
    'https://other.example.com/a.webp',
  );
  expect(imageUrl('/fonts/font.ttf', base)).toBe('/fonts/font.ttf');
});

it('shows the inline placeholder on R2 failure and resets when a variant changes', () => {
  vi.stubEnv('R2_IMAGE_BASE_URL', 'https://images.example.com/fashion-store');
  const { rerender } = render(<LocalImage src="/assets/photos/p-001-ink.webp" alt="Product" />);
  expect(screen.getByRole('img')).toHaveAttribute(
    'src',
    'https://images.example.com/fashion-store/assets/photos/p-001-ink.webp',
  );
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByRole('img').tagName.toLowerCase()).toBe('svg');
  rerender(<LocalImage src="/assets/photos/p-001-sand.webp" alt="Product" />);
  expect(screen.getByRole('img')).toHaveAttribute(
    'src',
    'https://images.example.com/fashion-store/assets/photos/p-001-sand.webp',
  );
});
