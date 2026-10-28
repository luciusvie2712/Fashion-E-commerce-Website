# Run the FLUIVIX demo

This is a frontend-only fashion storefront. Accounts, payments, deliveries, reviews and policies are demonstrations. Use sample details. No password is stored or verified, no card data is collected, and no customer data is sent to a service.

## Local development

Use Node 24 LTS and npm 11, matching the verified environment. Exact dependency versions are recorded in `package-lock.json`.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite (normally `http://127.0.0.1:5173`). On Windows with a restrictive PowerShell execution policy, use `npm.cmd` and `npx.cmd` for these commands.

Set `R2_PUBLIC_BASE_URL` and `R2_KEY_PREFIX` in `.env` first. Existing images live only on R2; missing public URL is a configuration error. S3 upload credentials are not needed for dev/build.

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

`check` runs strict TypeScript, ESLint, Vitest/React Testing Library and the production build. Browser tests are separate. E2E screenshots go to `.tmp/visual/`; failure traces go to `test-results/`. These are local artifacts and are not committed.

To repeat the production-build browser verification in PowerShell:

```powershell
npm.cmd run build
$env:FLUIVIX_PREVIEW = '1'
npx.cmd playwright test e2e/preview-output.spec.ts
Remove-Item Env:FLUIVIX_PREVIEW
```

This starts Vite preview on port 4173 and verifies the output under `/template/fashion-store/`, including all 170 route × locale combinations and direct/reloaded entry. The existing general-purpose suite uses the development server at `/` on port 5173; run it without FLUIVIX_PREVIEW. There are 48 unit/component tests; actual browser results and review limits are recorded in `progress/BUILD-STATUS.md`. Automated tests do not replace complete human accessibility or linguistic review.

## Try the shopping flows

- Select a language in the header: Vietnamese (default), English, Korean, Simplified Chinese or Japanese. Prices stay in VND.
- Open a product, select a color and size, then add to the bag. Each variant has its own stock. Size M / Ink on the first T-shirt is available. The final accessory is sold out deliberately.
- The bag supports quantity changes, variant edits, merge, remove and confirmed clearing. Favorites and recent views are scoped by local identity.
- Buy Now creates a separate checkout intent and keeps the regular bag intact.
- Fill the shipping form with sample details such as phone `0900000000`. Standard shipping is 30,000 VND and free from 599,000 VND **after** merchandise discounts; Express is 49,000 VND.
- `FLUIVIX10`: 10% off a merchandise subtotal from 300,000 VND, capped at 100,000 VND. `FREESHIP`: standard shipping free from 250,000 VND. Only one voucher applies. `WELCOME50`, `EXPIRED`, `DISABLED` and `PREMIUM` provide other boundary fixtures.
- COD records an unpaid demo order. Online DEMO offers success, failure, cancellation and retry on the same order ID. No real payment is processed.
- Follow the receipt to guest tracking or account orders. The visible simulation controls advance fulfillment, guard cancellation after dispatch, and allow returns within seven days of simulated delivery. Refunds are local status changes only.

## Demo accounts and local data

Sign in with `demo@fluivix.local` and **any** password of at least eight characters. This is a disclosed form simulation, not authentication. Six sample orders are available for that profile. You can also register another local profile, edit its name/phone and manage saved addresses.

On sign-in, the guest bag merges into the selected profile with quantities capped at stock; favorite IDs are combined. Guest orders stay guest-owned. Logout restores the guest view without deleting profile records.

Browser state uses versioned `fluivix:v1:` keys and schema validation. If storage is unavailable, the current SPA session works in memory with a warning; full refresh cannot preserve that session. Use **Reset demo data** in the footer and confirm to clear FLUIVIX data only. Unrelated browser keys are preserved. There is no cross-device sync or security boundary against a person who can edit browser storage.

## Architecture and assets

Feature modules live in `src/features/`. Pure pricing/cart/order rules are separate from UI and are tested with deterministic data. The catalog contains 48 products, six categories and four collections. All 158 public images, including 135 original WebP photographs, were uploaded to R2 and removed locally after matching verified hashes. `src/data/image-manifest.json` retains their object keys, hashes, sizes and photograph dimensions. Prompts and source documentation are in `resources/`, excluded from the build. Historical image paths are mapped to R2 while rendering; failures show an inline accessible SVG placeholder. Fonts remain local.

Translations are authored locally in `src/features/i18n/dictionaries.ts`, with localized catalog and policy fixtures in `src/data/`. Currency uses `Intl` presentation only. Product/variant IDs, snapshots and integer prices do not change with language.

Typography uses the system Georgia font with local serif/CJK fallbacks. Vietnamese uses bundled Gelasio, a Georgia-compatible serif with complete Vietnamese glyph coverage, so accented letters never mix with a different system face. Regular/bold and italic variable fonts and their SIL OFL license are in `public/fonts/`. Anime.js 4.5.0 powers masked section/heading reveals, short card staggering, subtle image zoom and in/out fades. Text is not split into characters. Dialogs combine masked depth transitions with animated inner content. The announcement scrolls away and the header hides when scrolling down, returning when scrolling up or receiving keyboard focus. Operating-system reduced-motion preferences disable effects and restore all content; keyboard focus also reveals controls immediately. No font or animation service is requested at runtime.

## Static hosting

`npm run build` writes `index.html`, JS/CSS, fonts/license and `_redirects` directly to `D:\PersonalProjects\Fluivix\fluivix-preview\public\template\fashion-store` (relative location: `../../fluivix-preview/public/template/fashion-store`). No `dist` is created. This dedicated output directory is cleared on each build; keep authored files elsewhere. Public-directory copying is disabled; only the explicit font/license/routing allowlist is emitted. Images and source metadata are never copied automatically.

Production serves at `/template/fashion-store/`; Vite base and React Router basename are configured together. Open `http://127.0.0.1:4173/template/fashion-store/` after `npm run preview`. `fluivix-preview/vercel.json` has a scoped SPA rewrite for nested fashion-store routes; `public/_redirects` is the equivalent for compatible hosts. No deployment was performed. Dev still serves at `/`. Client-rendered metadata does not provide SSR/SSG indexing.

The storefront palette uses terracotta for prices, key shopping actions and section accents; deep teal for new-product tags; warm gold for bestseller tags; and neutral stone for sold-out tags. Labels remain translated in all five languages. Price calculations and stock rules are independent of these presentation colors.

Checkout suggestions show voucher conditions from local pricing fixtures and require Apply before changing totals. Product rows in checkout, receipts, order cards and tracking use fixed 80x100px thumbnails centered vertically. New orders snapshot the purchased color image; existing order snapshots remain unchanged.

Forms use compact spacing, 44px controls and paired fields where space allows. Auth uses a short always-visible local-demo note with expandable full details; checkout voucher suggestions expand on demand. Login, registration and demo password recovery share an editorial form layout whose default card fills the viewport space below the measured announcement/header, with a small bottom gutter. Expanded details and validation content can grow naturally. Mobile prioritizes the form; desktop adds bundled Studio photography. Password visibility controls keep values in memory, mode changes clear fields, and account-entry links retain safe internal return destinations.

The header groups the wordmark, active-page navigation, native language picker and shopping utilities. Phones use a compact second row for language/tracking and a right-side navigation drawer with keyboard focus return. Search, account, favorites and bag retain their existing behavior; numeric badges appear for nonempty lists/bags. Scroll-direction visibility and reduced-motion support remain enabled.

Verification details, commit references and remaining acceptance limits are recorded in [progress/BUILD-STATUS.md](progress/BUILD-STATUS.md).
