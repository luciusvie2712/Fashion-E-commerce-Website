import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
export default defineConfig(({ mode, command, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), 'R2_');
  const publicBase = (env.R2_PUBLIC_BASE_URL ?? '').trim().replace(/\/+$/, '');
  if (!publicBase && mode !== 'test')
    throw new Error('R2_PUBLIC_BASE_URL is required: images are hosted on R2');
  if (publicBase) {
    const url = new URL(publicBase);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new Error(
        'R2_PUBLIC_BASE_URL must be a public HTTPS URL without credentials, query or hash',
      );
    }
  }
  const prefix = (env.R2_KEY_PREFIX ?? '').replace(/^\/+|\/+$/g, '');
  const imageBase = publicBase ? `${publicBase}${prefix ? `/${prefix}` : ''}` : '';
  return {
    base: command === 'build' || isPreview ? '/template/fashion-store/' : '/',
    // Explicitly expose only the public image URL; never expose the R2 env group.
    define: {
      'import.meta.env.R2_IMAGE_BASE_URL': JSON.stringify(mode === 'test' ? '' : imageBase),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'preview-public-assets',
        async generateBundle() {
          for (const file of [
            'fonts/Gelasio-Variable.ttf',
            'fonts/Gelasio-Italic-Variable.ttf',
            'fonts/OFL-Gelasio.txt',
            '_redirects',
          ]) {
            this.emitFile({
              type: 'asset',
              fileName: file,
              source: await readFile(path.resolve('public', file)),
            });
          }
        },
      },
      {
        name: 'r2-icons',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) =>
            html.replace(
              /href="\/(favicon\.(?:ico|svg)|favicon-32x32\.png|apple-touch-icon\.png)"/g,
              (_match, file: string) => `href="${imageBase}/${file}"`,
            ),
        },
      },
    ],
    build: {
      // Ship only the explicit font/license/routing allowlist above.
      copyPublicDir: false,
      outDir: path.resolve(process.cwd(), '../../fluivix-preview/public/template/fashion-store'),
      // Dedicated generated directory; never clear the parent preview site.
      emptyOutDir: true,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](?:react|react-dom|scheduler|react-router)[\\/]/,
              },
              { name: 'ui', test: /node_modules[\\/](?:@radix-ui|sonner|lucide-react)[\\/]/ },
              { name: 'validation', test: /node_modules[\\/]zod[\\/]/ },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
    },
  };
});
