# Ultra Pro Packers and Movers — Website (`https://ultrapropackers.in`)

Static website, instant Chennai Moving Cost Calculator, structured schema (`@graph`), and automated build/verification suite for Ultra Pro Packers and Movers (Okkiyam Thoraipakkam, Chennai).

## How to Update Prices (~Every 6 Months)

All house shifting rates, bike transport rates, floor/lift handling rules, and AC/geyser add-ons are controlled from a single source of truth: **`data/pricing-config.json`**.

1. Open `data/pricing-config.json` and update the target rates.
2. Bump `meta.version` and update `meta.last_updated` (ISO date `YYYY-MM-DD`).
3. Rebuild all HTML pages, schemas, sitemap dates, and the `calculator.js` offline fallback block:
   - Staging build (`noindex, nofollow` + `_headers` `X-Robots-Tag`):
     ```powershell
     npm.cmd run build:staging
     ```
   - Production build (`index, follow` on public pages, `noindex, nofollow` on `thank-you.html`):
     ```powershell
     npm.cmd run build:prod
     ```
4. Run the verification suite (must exit `0` with zero failures):
   ```powershell
   npm.cmd run verify
   ```

> **Important:** Never hand-edit `₹` prices in HTML files, `schema/organization.json`, or inside `/* AUTO:... */` / `<!-- AUTO:... -->` blocks. Always edit `data/pricing-config.json` and re-run the build.

## How to Update Site Stats (~Every 2–4 Weeks)

Google rating, review count, move count, call hours, MSME/IPTA credentials, and Google Ads conversion labels live in **`data/site-facts.json`**.

1. Edit `data/site-facts.json` (e.g., `rating`, `reviews`, `moves`, `rating_as_of`, `analytics.gads_labels`).
2. Run:
   ```powershell
   npm.cmd run build:prod
   npm.cmd run verify
   ```

## FAQ Content Files

- Calculator page 13 FAQs: `data/faq-calculator.json`
- Pricing page 5 FAQs: `data/faq-pricing.json`
- Main FAQ page categories: `data/faq-main.json`

All FAQ files support `{{token}}` syntax (resolved automatically into both visible HTML and `FAQPage` JSON-LD).

## Shared Header Navigation

- Master navigation template: `partials/header.html`
- Edit `partials/header.html` and re-run `npm.cmd run build:staging` (or `build:prod`) to update all 8 HTML pages identically.

## What Is Staging?

Staging builds add `noindex, nofollow` to every page and set `/* X-Robots-Tag: noindex, nofollow` in `_headers` so search engines do not index preview branches or deploy-preview URLs. Production builds remove that global block (keeping `noindex` only on `thank-you.html`) so public pages are crawlable and indexable on `https://ultrapropackers.in`. Deploy previews and branch deploys on Netlify automatically run staging mode (`netlify.toml`), while the live production branch builds in production mode.

## Deploy to Production

1. Configure any remaining `TODO_OWNER` items (such as `analytics.gads_labels` or `sameAs` links in `data/site-facts.json`).
2. Run the production release guard (builds production, runs all verification & UI tests, and enforces `verify:prod`):
   ```powershell
   npm.cmd run release
   ```
   *(On Linux/macOS/Netlify CI: `npm run release`)*
3. Verify `_headers` only lists `/thank-you.html` under `noindex, nofollow` (no `/*` global `noindex` rule).
4. Upload all generated/changed files listed by `npm run release` to GitHub / hosting.
5. After deploy, confirm HTTP headers on the live homepage contain **no** `X-Robots-Tag: noindex`, submit `https://ultrapropackers.in/sitemap.xml` in Google Search Console, and spot-check on Lighthouse & mobile browsers.
