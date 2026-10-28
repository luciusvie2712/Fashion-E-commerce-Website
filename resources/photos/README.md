# FLUIVIX generated photography

These original photorealistic images were created with the built-in ImageGen tool for this demonstration. They do not document actual merchandise or real FLUIVIX campaigns. No existing brand photography was copied.

- `campaign-hero.webp`: homepage campaign photograph.
- `campaign-hero-wide.webp`: 1983 × 793 (~2.5:1) AI-expanded homepage desktop variant; the original campaign image remains the phone/tablet source. Both sources are served from R2 through a responsive picture element.
- `collection-*.webp`: editorial collection, discovery and lookbook images.
- `about-atelier.webp`: brand-story section photograph.
- `p-NNN-ink.webp`, `p-NNN-sand.webp`, `p-NNN-olive.webp`: individual catalog product/color photographs. Single-color accessories use `ink`.
- `PROMPTS.json`: exact generation prompts, keyed by final asset filename.

PNG originals remain in Codex's generated-images directory. Project assets were encoded as WebP at quality 84. `scripts/encode-photo-assets.mjs` consumes a local manifest with `{id, source, prompt}` entries. All 158 public image files, including 135 WebP photographs, were uploaded to R2 and removed from public after their SHA-256 matched the verified upload report. `src/data/image-manifest.json` preserves keys, sizes, hashes and photograph dimensions. This directory preserves generation records and is not copied to the build.

Historical SVG illustration paths are mapped to their R2 objects at rendering time. Image failures use an accessible inline SVG placeholder; no local image fallback files are shipped. Fonts remain local with their license.
