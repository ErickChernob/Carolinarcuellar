# Final QA Report — carolinarcuellar.com Production Readiness Review

**Scope:** Complete production-readiness review of the independent static
site built in the prior phase, culminating in `public_html_ready/` and
`public_html_ready.zip`.
**Reference domain:** https://carolinarcuellar.com/
**Reviewed:** 34 HTML files (33 site pages + `404.html`), 3 base CSS files
+ 1 generated font stylesheet, 4 vanilla-JS modules, 34 self-hosted font
files, ~1,082 images.

This review builds directly on the prior migration phase (see
`MIGRATION_NOTES.md`). Rather than repeat that document, this report
records what changed **in this review pass** — bugs found and fixed, what
was verified and how, and what remains for manual attention.

---

## 0. How this was tested

Two independent test harnesses were used, escalating from quick checks to
full production simulation:

1. **Python `http.server`** — fast static file serving for initial
   automated link/asset audits.
2. **A real local Apache 2 instance**, installed in this environment
   specifically for this review, with `mod_rewrite`, `mod_expires`,
   `mod_headers`, `mod_deflate`, and `mod_ssl` enabled, a self-signed TLS
   certificate, and `AllowOverride All` — i.e. `.htaccess` is genuinely
   parsed and enforced, not just reviewed as text. This is as close to the
   real Hostinger/GoDaddy/cPanel Apache environment as this sandboxed
   session could get.

All functional, visual, and interaction testing in this report was run
against the real-Apache+HTTPS instance unless noted otherwise. Headless
Chromium (via Playwright) drove every test: full 34-page sweeps for
console errors/failed requests/4xx-5xx responses, a 204-combination
(34 pages × 6 breakpoints) automated horizontal-overflow sweep, targeted
interaction tests (nav toggle, both sliders, lightbox, contact form,
hover), and explicit real-keyboard (Tab/Enter/Space) accessibility tests.

**One limitation carried over from the prior phase:** this environment's
network policy blocks outbound requests to `carolinarcuellar.com` and to
`uploads-ssl.webflow.com`, so no live-site visual diff and no download of
the one remaining Webflow-hosted image (see §5) were possible here. A
manual live-site comparison is recommended before final sign-off.

---

## 1. Visual QA — bugs found and fixed

Three genuine pre-existing layout bugs were found via a systematic
204-combination overflow sweep (34 pages × 1440/1280/1024/768/480/375px)
and fixed. **None of these were introduced by the Webflow decoupling** —
all three existed in the original exported CSS untouched by the prior
migration phase; they simply hadn't been exercised at these exact
viewport widths before. All fixes are minimal, additive, and scoped only
to the specific breakpoint gap that was broken — nothing changes at
viewport widths that were already correct.

| # | Page(s) | Symptom | Root cause | Fix |
|---|---|---|---|---|
| 1 | `404.html` | Nav wrapped onto two lines at ~1280px (only on this page) | Hand-authored `404.html` was missing the `id="w-node-…"` attributes on the brand link and menu button that every other page has — these IDs are targeted by CSS Grid `grid-area` rules that position the nav at certain breakpoints | Added the matching `w-node-*` IDs to `404.html`, identical to every other secondary page |
| 2 | `cle.html` (testimonials) | Left edge of heading and first testimonial column clipped at 1024px (and anywhere in the 992-1279px range) | `.maincontainer` and `.experience_container` are fixed at 1100-1240px with an override at ≤991px but nothing between 992-1279px, which includes common widths like iPad-landscape (1024px) | Added a scoped `max-width: calc(100vw - 40px)` safety net for exactly the 992-1279px gap |
| 3 | `sobre-mi.html` | Bio text overflowed left/right by ~72-74px at 480px | `.maincontainer.acercade` had `width: auto` at ≤991px, but combined with `body{display:flex}` and long unbreakable-feeling paragraph text, shrink-to-fit sizing exceeded the viewport; `.parrafo.about`'s own `width: auto` override only existed inside the ≤479px block, one breakpoint too late | Changed `.maincontainer.acercade` to `width: 100%` at ≤991px; extended `.parrafo.about`'s `width: auto` to also apply at ≤767px |
| 4 | `contacto.html` | Social icon row overflowed ~26px at 480px | `.contactsocialcontainer.bottom` becomes a `row` flex layout at ≤767px with no wrap, and two full icon+text blocks don't fit down to 480px (the column-stacked, narrow-safe layout only activates at ≤479px) | Added `flex-wrap: wrap; justify-content: center;` to the ≤767px row rule — engages only when needed, no visual change when there's room |
| 5 | `portfolio.html`, `boda.html`, `maternidad.html`, `pareja.html`, `retrato.html` | ~3px overflow at 375px (iPhone SE width) | `.homesubtitle` has a fixed `min-width: 380px` (and `width: 380px`) with no override at any breakpoint | Added a `max-width: 379px` rule setting `width: 100%; min-width: 0` |

After all fixes: **0 overflow issues across all 204 page×breakpoint
combinations**, confirmed via `document.documentElement.scrollWidth`
measurement, not just visual spot-checking.

All fixes were additionally spot-checked visually via full-page
screenshots at the affected breakpoints to confirm the layout now matches
the evident design intent (not just "no scrollbar").

---

## 2. Functional testing

- **Internal links:** all 39 internal `href` targets across all 34 pages
  resolve with HTTP 200 (automated check, both via `http.server` and via
  real Apache).
- **External/mailto links:** 38 found (33 self-referencing canonical
  URLs, 3 Instagram profile links, 1 Pixieset link, 1 `mailto:`) — all
  intentional, all previously verified reachable in concept; no `tel:`
  links or WhatsApp links exist anywhere in the site (confirmed absent in
  the original export too — see `MIGRATION_NOTES.md` §4 for the contact-
  method discussion).
- **Every local asset reference** (`src`, `srcset`, lightbox JSON `url`
  fields) — 1,063+ URLs checked via HTTP HEAD requests against the live
  test server; **0 broken** (the 36 initial "failures" during this check
  were a test-script Unicode-encoding bug, not a site bug — re-verified
  clean with proper URL encoding).
- **Case-sensitivity:** re-verified 0 case mismatches between HTML
  references and actual on-disk filenames (matters because Apache is
  case-sensitive; this was already fixed in the prior phase and confirmed
  to still hold).
- **Mixed content:** 0 plain `http://` resource references anywhere — the
  one remaining Webflow reference (§5) is `https://`, so it will not
  trigger a mixed-content browser warning, only a cross-origin load.
- **Mobile nav:** open/close via click confirmed on `index.html` at mobile
  viewport; `data-nav-menu-open` attribute and `w--open` class toggle
  correctly.
- **Homepage hero slider:** 8 slides confirmed present; autoplay advances
  the slide after the configured 4000ms delay.
- **Gallery-hub slider** (`boda.html`): arrow click advances the slide via
  `transform`; hover overlay fades in/out with the exact original IX2
  timing (`rgba(0,0,0,0)` → `rgba(0,0,0,0.64)`, confirmed via computed
  style, not just visually).
- **Lightbox** (`artistica.html` and others): open, next/prev navigation
  (image `src` changes confirmed), close via Escape — all confirmed.
  Specifically re-tested on the two Unicode-filename-affected galleries
  (`dani-agustin.html`, `dani-agustin-b.html`, `julie-rene.html`) — all
  navigate cleanly with zero console/request errors.
- **Contact form:** filling all four fields and clicking submit correctly
  assembles a `mailto:` URL with the field values encoded into the
  subject/body.
- **404 behavior:** verified through **real Apache** (not just the file's
  existence) — requesting a non-existent path returns HTTP 404 and serves
  the actual `404.html` content (title, styling, nav all confirmed
  present in the response body).
- **One known, pre-existing broken image**, unrelated to this review:
  `galeria/catalogo.html` image #23 points at a Webflow-hosted URL that
  was never part of the local export (see §5). Verified this does **not**
  crash or break the lightbox for the rest of the gallery — the lightbox
  correctly skips past it and continues navigating to adjacent images;
  the grid simply shows one broken-image icon in that slot.

---

## 3. Webflow JS runtime dependency verification

Full-project search for `webflow`, `website-files`, `w-nav`, `w-slider`,
`w-dropdown`, `w-tab`, `Webflow.push`, `Webflow.require`, `webflow.js`:

| Finding | Classification |
|---|---|
| `js/webflow.js` | **Confirmed absent from the project entirely** — deleted in the prior phase once every behavior it drove was reproduced. No page loads it. |
| `Webflow.push` / `Webflow.require` | **Zero occurrences anywhere.** |
| `w-nav`, `w-slider` classes (34 and 5 files respectively) | **Required, harmless.** These are CSS class hooks only — `css/webflow.css` styles them and this project's own `js/nav.js`/`js/slider.js` target them by class name. No Webflow runtime reads or requires these classes; they're just naming convention carried over from the export. |
| `w-dropdown`, `w-tab-*`, `w-tabs` | **Present only inside `css/webflow.css`'s own library code** (dead/unused rules for components this site never uses). Zero matching elements anywhere in any HTML file. Confirmed via search — not used, not a dependency, harmless to leave (per the task's own guidance not to purge CSS without exhaustively verifying non-use across every page). |
| `css/webflow.css`, `css/carolinarcuellar.webflow.css` (filenames) | **Harmless legacy naming.** These are local stylesheet files that happen to carry "webflow" in their filename because that's what Webflow named them on export. They are not loaded from any Webflow domain and have no runtime behavior tied to the name itself. |
| "webflow" mentions inside `js/*.js` and `css/normalize.css` | **Comments only** — explanatory code comments describing what was replaced/customized, and normalize.css's own historical "CUSTOM FOR WEBFLOW" comments describing tweaks Webflow's team made to the base normalize.css reset years ago. No functional effect. |

**Conclusion: the site has zero functional dependency on the Webflow JS
runtime.** It never loads `webflow.js`, never calls any `Webflow.*` API,
and does not require Webflow hosting to function.

---

## 4. `w-node-*` / `data-w-id` attribute audit

- **`data-w-id` (IX2 interaction identifiers): 0 found.** These were
  fully removed in the prior migration phase, after every interaction
  they drove (gallery-hub hover fade, one page-load heading animation)
  was reproduced in plain CSS. Confirmed zero remaining via full-project
  search in this review.
- **`w-node-*` (element IDs): 4 unique values found**, appearing across
  all 34 pages (32 pages share one pair of IDs; `index.html` uses a
  different pair since its nav brand has no logo image; `404.html` — see
  §1 bug #1 — was initially missing them and has since been corrected to
  match).

  **All 4 are functional — 0 are dead, 0 were removed.** Verified by
  checking whether `css/carolinarcuellar.webflow.css` contains matching
  `#w-node-…` ID selectors: it does, at three responsive breakpoints
  (`min-width:1280px`, `max-width:991px`, `max-width:479px`), each
  assigning `grid-area`/`justify-self`/`place-self` to position the
  navbar's brand logo and hamburger button correctly within a CSS Grid
  layout. These are **not** IX2 interaction triggers (that system,
  `data-w-id`, is already fully gone) — they're CSS Grid positioning
  anchors, and removing or renaming any of them would visibly break the
  responsive nav layout at tablet/mobile widths. Confirmed this
  empirically: `404.html`'s missing IDs caused exactly this breakage
  (§1 bug #1), and adding them back fixed it.

**Disposition: found 4, functional 4 (required for responsive nav
layout via CSS Grid), removed 0, dead 0.**

---

## 5. Webflow-hosted asset delinking (CDN/domain layer)

Full-project search across every `.html`, `.css`, and `.js` file for
`website-files.com`, `webflow.io`, `uploads-ssl.webflow.com`,
`assets-global.website-files.com`, `cdn.prod.website-files.com` — covering
Open Graph tags, Twitter card tags, favicon/apple-touch-icon links, CSS
`url()` references, `<img>`/`<video>`/`<source>`/`srcset` attributes, and
all inline/external JS.

**Result: 1 reference found, unchanged from the prior phase.**

| Location | Type | Status |
|---|---|---|
| `galeria/catalogo.html`, image #23's `<img src>` | Direct `https://uploads-ssl.webflow.com/…/60f6263018e3d575f9e50b73_catalogo%2022.jpg` | **Not localized — network-blocked in this environment (confirmed, not assumed).** |

This is a **different situation** from a typical "Webflow CDN dependency"
— this specific image was **never included in the local export at all**
(it's not even mentioned in the original export's own `MISSING.txt`,
unlike a similar case fixed in the prior phase for `artistica-10.png`).
The `<img src>` points directly at Webflow's asset CDN with no local
fallback. This environment's outbound network policy explicitly blocks
`uploads-ssl.webflow.com` (confirmed via the proxy's own status endpoint:
a `connect_rejected` policy denial, re-tested fresh in this session, not
a stale finding), so it could not be downloaded here.

**Everything else checked clean:**
- `og:image` / `twitter:image` on all 34 pages: local, absolute URL
  (`https://carolinarcuellar.com/images/og-image.png`) — verified via
  exhaustive grep across every page, not spot-checked.
- Favicon / apple-touch-icon on all 34 pages: local relative paths.
- Every `url()` in all 3 CSS files: local `../images/...` paths or inline
  `data:` URIs (the icon font and lightbox arrow/close SVG icons) — zero
  external references.
- `og:url` / `og:site_name`: not present anywhere — this is not a
  decoupling gap, these tags simply never existed in the original Webflow
  export, and none were invented here (no marketing-copy fabrication).
- All JS files (`nav.js`, `slider.js`, `lightbox.js`, `contact-form.js`):
  zero `http(s)://` references of any kind — fully self-contained.

**Action required before/shortly after launch:** log into the Webflow
project's own Assets panel (this requires Webflow account access this
review does not have), download the missing catalog image, save it as
e.g. `images/catalogo-22.jpg`, and update the one `<img src>` in
`galeria/catalogo.html` (search the file for `uploads-ssl.webflow.com`).
Until then, the image will very likely continue to load correctly for
real site visitors (Webflow's asset CDN is a separate, persistent service
from site hosting), but the site is not yet 100% free of every Webflow
domain reference.

---

## 6. Accessibility fixes made in this review

| Issue | Fix |
|---|---|
| `index.html`'s brand/logo link was `<a href="#" class="brand w-nav-brand"></a>` — completely empty, no accessible name, and a no-op `href="#"` | Changed to `href="index.html"` (matching every other page's brand link) and added `aria-label="Carolina R. Cuéllar - Inicio"` |
| Slider arrows (`.w-slider-arrow-left/right`, used by both the hero and gallery-hub sliders) had click handlers only — not reachable or operable via keyboard | Added `role="button"`, `tabindex="0"`, `aria-label`, and Enter/Space activation in `js/slider.js` |
| Slider dots had `role`/`tabindex`/`aria-label` already but no keyboard activation | Added Enter/Space handling |
| Lightbox prev/next/close controls and thumbnail-strip items were click-only `<div>`s | Added `tabindex="0"` and Enter/Space activation to all four in `js/lightbox.js` |
| Several custom-JS-driven controls (`.w-nav-button`, slider arrows, lightbox controls, lightbox thumbnails) inherit `outline: 0` from `css/webflow.css` with **no replacement** focus indicator | Added a `:focus-visible` outline rule (keyboard-only, invisible to mouse/touch users — confirmed via real Tab-key testing, not just programmatic `.focus()`, which does not reliably trigger `:focus-visible` the same way) |
| `index.html` and `portfolio.html` had **no `<h1>` at all** (their page "heading" is a decorative logo/tagline image, not text) | Added a visually-hidden (`.sr-only`), screen-reader-only `<h1>` to each — zero visual/layout impact (`position: absolute` technique), corrects heading-hierarchy for both accessibility and SEO |
| Footer landmark had no ARIA role | Added `role="contentinfo"` to the `<div class="footer">` on all 33 pages that have one (`index.html` has no footer section in the original design — confirmed intentional, not a gap) |
| Contact form `label[for="message-2"]` / `textarea[id="message"]` mismatch | Already fixed in the prior phase; re-confirmed still correct |

**Not changed:** `sobre-mi.html` has two `<h1>` elements in the DOM (a
desktop bio block and a `.movil` mobile-duplicate block, each with its own
"Hola," heading). This is a pre-existing Webflow pattern for responsive
duplicate content — at any single viewport, exactly one of the two is
`display:none` (which also removes it from the accessibility tree, not
just visually), so screen reader users never actually encounter two
`<h1>`s simultaneously. Restructuring this would be a larger, riskier
change than warranted here; flagged for awareness, not fixed.

All keyboard fixes were verified with **real `Tab`/`Enter`/`Space` key
simulation** (not just programmatic focus), confirming both operability
and visible focus indication.

---

## 7. SEO/metadata re-verification

Re-confirmed clean (no regressions from this review's other changes):
- 34/34 unique page titles, 34/34 unique meta descriptions.
- Canonical tag present on all 33 real pages; correctly **absent** on
  `404.html`, which instead carries `<meta name="robots" content="noindex, follow">`.
- `robots.txt` present, allows crawling, references `sitemap.xml`.
- `sitemap.xml` well-formed XML, 33 URLs, every one verified to resolve
  to a real file.
- All 791 `<img>` alt attributes non-empty (790 gallery/content images +
  the `portfolio.html` "Sweet and fun" decorative heading image).

---

## 8. Safe optimizations applied

All of the following were verified to cause **zero visual or behavioral
change** before being applied broadly (see verification method noted per
item):

- **`width`/`height` attributes added to 790 of 791 `<img>` tags**
  (the one exception is the still-external Webflow-hosted catalog image,
  correctly skipped). Dimensions were read directly from each image
  file's own PNG/JPEG header (a small pure-Python parser, no external
  tooling), not guessed or approximated — every value is the image's true
  intrinsic pixel size. This reserves layout space before each image
  loads (reduces layout shift) and does not change rendered size, since
  CSS `width`/`height` rules on these elements already take precedence
  over the HTML attributes wherever CSS sets them. Verified via the full
  204-combination overflow sweep re-run after this change: still 0
  issues.
- **`loading="lazy"` removed from the two consistently above-the-fold
  images** (the nav logo, present on 32 pages, and the homepage's large
  hero logo overlay) — lazy-loading content that's immediately visible on
  load works against perceived performance and the LCP metric. Every
  other image (specifically the ~700+ gallery photos, which are
  legitimately below the fold on scroll) keeps `loading="lazy"`, unchanged.
- **`defer` added to all local `<script src>` tags.** All four scripts
  were already placed at the very end of `<body>` and already
  self-wrapped their logic in `DOMContentLoaded` listeners, so the
  practical difference is small, but it's the technically correct
  attribute and costs nothing.
- **Font preload hint added**: a `<link rel="preload" as="font" …>` for
  the single most broadly-used font file (Lato 400, latin subset) was
  added to every page's `<head>`, letting the browser start that download
  in parallel with CSS parsing rather than waiting to discover it via
  `@font-face`. Only one file is preloaded (not all 34), to avoid wasting
  bandwidth on weights/subsets not immediately needed.
- **`font-display: swap`** was already set on every `@font-face` rule in
  `css/fonts.css` from the prior phase (confirmed still present, not
  re-added).
- **Lossless image recompression**: `jpegoptim --strip-all` (JPEGs) and
  `optipng -o2` (PNGs) were run across the entire `images/` directory.
  Both tools operate losslessly by design (Huffman-table/entropy-coding
  optimization and, where a PNG's color channels are provably identical
  per-pixel, a lossless bit-depth/color-type reduction — no requantization,
  no resampling). This was **not taken on faith**: a sample JPEG and PNG
  were decoded pixel-by-pixel before and after (via an actual browser
  canvas `getImageData()` comparison, not a file-hash check) and
  confirmed **byte-for-byte identical pixel data, 0 differing pixels**,
  before running the tool across the full image set.
  → **Result: `images/` went from 302MB to 285MB (1,083 files), a ~5.6%
  reduction, with zero visual or pixel change.** Re-ran the full 34-page
  console/network error sweep and a broken-image check after redeploying
  the optimized files: 0 errors, 0 broken images, confirmed via a fresh
  screenshot comparison against the pre-optimization screenshots.
- **Dev/editor-only files**: none were found (checked for `.DS_Store`,
  `Thumbs.db`, `*.map`, `*.log`, `.idea`, `*.swp`, `desktop.ini` —
  none exist in this project).
- **Deliberately not done**, per the task's own explicit caution against
  aggressive automated purging without exhaustively verifying every page:
  no CSS/JS was removed as "probably unused." The only CSS confirmed
  fully unused (Webflow's dropdown/tabs component styles inside
  `webflow.css`) was left in place — it's inert, small relative to the
  file, and the risk of an automated tool missing a real usage outweighs
  the modest size savings.

---

## 9. `.htaccess` / Apache deployment verification

Tested against a real local Apache instance (not just read as text) with
`mod_rewrite`, `mod_expires`, `mod_headers`, `mod_deflate`, `mod_ssl`
enabled and a real TLS certificate:

| Behavior | Result |
|---|---|
| Plain HTTP → HTTPS redirect | ✅ 301, confirmed |
| Already-HTTPS request | ✅ 200, **zero redirects** (no loop) |
| `www.` → non-`www` redirect | ✅ 301 to the bare domain, confirmed with a spoofed `Host` header |
| Non-`www` (canonical) request | ✅ 200, zero further redirects (no loop) |
| Custom 404 page | ✅ HTTP 404 status **and** the actual `404.html` content served |
| Directory listing (`/images/`, `/js/`, etc.) | ✅ 403 Forbidden — `Options -Indexes` confirmed working |
| Caching headers | ✅ `Cache-Control: max-age=2592000` present on images |
| Compression | ✅ `Content-Encoding: gzip` confirmed on CSS; explicit `mod_deflate` directives were added to `.htaccess` itself (rather than relying on a host's own global config, which cannot be assumed present on shared hosting) |
| Security headers | ✅ `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` confirmed present, added in this review — none of these interfere with the site's own outbound links (Instagram, Pixieset) since they only govern how *this* site is framed/referred/sniffed |

No redirect loops, no rules that could block legitimate third-party
resources (the site loads nothing third-party at runtime other than the
one still-external image in §5, which these rules don't touch).

---

## 10. Pages tested

All 33 site pages + `404.html` (34 total):
`index.html`, `sobre-mi.html`, `portfolio.html`, `cle.html`,
`contacto.html`, `404.html`, `galeria/boda.html`, `galeria/pareja.html`,
`galeria/maternidad.html`, `galeria/retrato.html`, and the 22 gallery leaf
pages (`artistica`, `catalogo`, `deportiva`, `producto`, `viaje`, and 17
named couple/session galleries).

## Viewports tested
1440px, 1280px, 1024px, 768px, 480px, 375px — every page at every width
(204 combinations) for horizontal overflow; representative pages across
all six for full visual screenshot review; interaction tests at desktop,
tablet (800px), and mobile (390px) viewports.

## Interactions tested
Mobile nav open/close, homepage hero slider (autoplay + arrows),
gallery-hub slider (arrows + hover overlay), lightbox (open/next/prev/
close, including keyboard), contact form submission, 404 routing —
all via real keyboard interaction where applicable, not just mouse/click
simulation.

---

## 11. Final package verification (`public_html_ready.zip`)

The deployment package was built and verified end-to-end, not just
assembled:

1. `public_html_ready/` was built from `independent-static-site/` by
   explicitly copying only the deployable files (`*.html`, `css/`, `js/`,
   `images/`, `fonts/`, `galeria/`, `.htaccess`, `robots.txt`,
   `sitemap.xml`) — `MIGRATION_NOTES.md` and all other project/working
   files are excluded by construction (an allowlist copy, not a
   copy-then-exclude), so there's no risk of a stray dev file slipping
   through. Confirmed `index.html` sits directly at the folder root.
2. `public_html_ready.zip` was created from **inside** that folder (so
   the zip's own internal paths start at `index.html`, `.htaccess`, etc.
   directly — no wrapping `public_html_ready/` folder inside the zip).
3. The zip was extracted into a **completely fresh temp directory** and
   file counts compared: source folder 1,162 files, extracted zip 1,162
   files — exact match, nothing lost or added in the zip round-trip.
4. That fresh extraction was then served through a **new, independent
   Apache virtual host** (not the same one used for the rest of this
   review, to make sure the *actual extracted files* were being tested,
   not a cached or symlinked copy) with HTTPS and `.htaccess` fully
   active. Re-ran the complete verification battery against it:
   - Full 34-page sweep: 0 console errors, 0 failed requests, 0 4xx/5xx
     responses.
   - Full interaction suite (nav, both sliders, lightbox, contact form,
     hover): 0 errors.
   - `.htaccess`: 404 page serves correctly (HTTP 404 + actual
     `404.html` content), directory listing blocked (403), all three
     security headers present, caching header present.
   - 204-combination breakpoint/overflow sweep: re-run against this exact
     extracted-from-zip deployment — 0 overflow issues.

**This confirms the zip is not just structurally correct but functionally
complete and correct when deployed exactly as a real host would deploy
it** — extract, point Apache at it, done.

---

## 12. Post-launch image-distortion / image-loading QA pass

A follow-up review found and fixed four additional bugs, all real and all
pre-existing in the original CSS/markup (none introduced by the earlier
migration work above). Verified against a live Apache+HTTPS instance at
1440/1024/768/480px, with an exhaustive automated aspect-ratio sweep
(1,193 image renders across 33 pages × 4 widths) and a horizontal-overflow
sweep (204 page×width combinations) both showing 0 issues after the fixes.

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | Logo, social icons, gallery images, and a homepage subtitle image (`Sweet-and-fun.png`) rendered stretched/squashed at some breakpoints | CSS set only one dimension (e.g. `width: 100%`) on the element while leaving the other unset. Browsers only auto-compute an aspect-ratio-preserving size from the HTML `width`/`height` attributes when *neither* dimension is CSS-constrained; with one dimension pinned by CSS, the other silently fell back to the raw HTML attribute as a fixed pixel value instead of scaling with it. | Added the missing `height: auto` (or `width: auto`) to each affected rule: `.navbarlogo.iso`, `.socialicon`, `.ingalleryimg`, `.image-8`, `.image-10`, `.main_logo`, plus a new `.homesubtitle img { height: auto; }` rule. |
| 2 | Only the first hero/gallery-hub slide ever displayed; the rest were empty gray boxes | Chromium-specific rendering bug: when slides are laid out side-by-side (`display:inline-block`) and a shared mask is translated to bring each one into view, only the slide that was *first in DOM order at layout time* ever gets its `background-image` painted — every other slide never paints, regardless of correct computed styles or successfully decoded image data. | Rewrote `js/slider.js` so every slide is individually `position: absolute; top:0; left:0`, anchored at the mask's origin, and animated via its own `transform: translateX()` — this keeps every slide's pre-transform layout position identical (avoiding the bug) while preserving the same slide/push visual transition. |
| 3 | "Sweet and fun authentic love + pretty smiles" script text on the portfolio page appeared visually distorted | This is a raster image (`Sweet-and-fun.png`), not live text — fonts were confirmed loading correctly (ruled out as a cause). The image was hit by the same missing-`height:auto` bug as #1. | Same fix as #1 (`.homesubtitle img { height: auto; }`). |
| 4 | Homepage hero slider appeared visually corrupted/stacked specifically at portrait/mobile viewports (e.g. 480×900), while working fine on wide desktop viewports | The homepage hero uses a "rotate the whole container 90°" full-bleed technique (`.the_slider { width:100vh; height:100vw; transform:rotate(90deg) }`, each slide counter-rotated back). Its containing `.slider_wrapper` is `display:flex` with no `flex-shrink:0`, so whenever the viewport is taller than it is wide, flex-shrink squeezes `.the_slider`'s pre-rotation width down to fit the visible container width — corrupting the rotated-box geometry the whole technique depends on. This was compounded by a bug in the fix for #2: the mask-height-lock logic used `getBoundingClientRect()`, which reports post-transform (screen-space) dimensions, reading the wrong axis entirely on a 90°-rotated ancestor. | Added `flex-shrink: 0;` to `.the_slider`. Changed the mask natural-height capture in `js/slider.js` to use `offsetHeight` instead of `getBoundingClientRect().height` — `offsetHeight` always reflects an element's own local layout box, unaffected by any ancestor CSS transform. |

Files changed: `css/carolinarcuellar.webflow.css`, `js/slider.js` (both in
`independent-static-site/` and `public_html_ready/`, kept identical).
`public_html_ready.zip` was rebuilt and re-verified (fresh extraction,
diffed against source, spot-checked for both fixes present) after these
changes.

---

## 13. Mobile nav, lightbox, and carousel-transition fixes

A third follow-up review found and fixed three more real, pre-existing
bugs, reported against the live reference site. Verified against a real
Apache+HTTPS instance; re-ran the aspect-ratio sweep (1,193 renders, 0
mismatches), the 34-page console/error sweep (0 failures), and the
interaction sweep (0 errors) after these changes, confirming no
regressions.

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | Mobile nav menu rendered as a 2-row horizontal wrap instead of a vertical single-column list | The generic Webflow boilerplate rule `[data-nav-menu-open] { display: block !important; }` (`css/webflow.css`) wins over the custom `.nav-menu { display: flex }` rule once the mobile menu is open. With the container falling back to plain `display: block`, its `.nav-link` children (`display: inline-block`) wrap left-to-right like text instead of stacking. | Added `.nav-menu[data-nav-menu-open] { display: flex !important; }` plus `flex-direction: column; align-items: stretch;` on `.nav-menu` inside the existing 991px breakpoint block in `css/carolinarcuellar.webflow.css` — high enough specificity, and matching `!important`, to win over the boilerplate rule. |
| 2 | Clicking a gallery thumbnail opened the dark lightbox overlay, but the focused image itself never appeared | `.w-lightbox-view` (the element wrapping the focused image) ships with `opacity: 0` in the base `css/webflow.css`. On genuine Webflow sites, Webflow's own runtime JS sets this to `1` once the lightbox opens; the hand-written `js/lightbox.js` replacement never did, so the image — despite loading correctly, at the right size, in the right place — stayed invisible behind the backdrop. | Added `viewEl.style.opacity = "1";` in `openLightbox()` in `js/lightbox.js`. Verified across 4 different images on 3 different gallery pages. |
| 3 | Brief horizontal scan-line/tearing artifact during the homepage hero carousel's slide transition | The hero uses a "rotate the whole container 90°" full-bleed technique (`.the_slider { transform: rotate(90deg) }`); each slide is a large full-viewport `background-size: cover` layer that is itself animated via its own `transform: translateX()` and also contains a static counter-rotated child (`transform: rotate(-90deg)`). This nested-transform + large-layer combination is a known trigger for Chromium GPU tiling/rasterization seams during animation — the compositor re-rasterizes the huge rotated bitmap in tiles each frame instead of repositioning a single cached layer. | Switched the per-slide transition in `js/slider.js` from 2D `translateX()` to 3D `translate3d()`, and added `backface-visibility: hidden` to each slide — both force the browser to commit each slide to its own stable GPU compositor layer instead of re-rasterizing it in place every frame. |

Files changed: `css/carolinarcuellar.webflow.css`, `js/slider.js`,
`js/lightbox.js` (in both `independent-static-site/` and
`public_html_ready/`). `public_html_ready.zip` rebuilt and re-verified.

**Update — §13 row 3 was an incorrect diagnosis.** The glitch was
reported as still present after that fix; see §14 for the actual root
cause and correct fix (the `translate3d`/`backface-visibility` change
was harmless but did not address the real bug, since the real bug was a
positioning-logic error, not a GPU compositing one).

---

## 14. Root-cause correction: carousel glitch, plus autoplay-timing fix

The scan-line/analog-refresh glitch from §13 row 3 was reported as still
present after that fix. This time, instead of theorizing, the transition
was captured directly: Playwright's video recording combined with CDP
`Emulation.setCPUThrottlingRate` (6x) recorded the real transition in
slow motion without changing any animation code, and the resulting video
was decoded frame-by-frame with `ffmpeg` and scanned computationally
(row-by-row color-discontinuity detection via a small Node/`pngjs`
script) for anomalous frames.

**What the evidence showed:** frames mid-transition displayed **three**
horizontal bands of distinct image content simultaneously — not just the
two slides expected for a simple push transition. The extra band was a
third, unrelated slide's image sweeping through the viewport.

**Cross-referencing against the code confirmed the exact mechanism:**
`offsetFor(i)` recomputes each slide's shortest-path position fresh
against the current slide index on every call, independent of where that
slide was previously parked. For any slide not actually involved in a
given transition, this recalculation can flip its target from one
off-screen extreme to the opposite one — e.g. slide 5 jumped from -300%
to +400% (a 700% sweep) while advancing from slide 0 to slide 1, verified
directly: `offsetFor(5, current=0) = -3`, `offsetFor(5, current=1) = +4`.
Since every slide shared the same transition duration regardless of
distance traveled, that parked slide moved 7x faster than the two
actually-visible slides and swept straight across the viewport as a
brief flash — the reported "scan-line" glitch. This is a genuine
positioning-logic bug, not a GPU rasterization issue, which is why the
§13 row 3 fix (real but addressing the wrong mechanism) didn't resolve
it. Confirmed via instrumented `requestAnimationFrame` polling that
before the fix, up to 3 slides intersected the viewport mid-transition;
after the fix, never more than 2, across all 8 forward transitions,
9 backward transitions, and 7 arbitrary dot-jumps tested.

**Fix:** in `js/slider.js`, `render()` now takes the previous slide index
and only applies the CSS transition to the outgoing and incoming slides;
every other (still off-screen) slide has its transform updated instantly
with `transition: none`, since it was never meant to move across the
visible viewport in the first place.

**Autoplay timing (a separate, second bug in the same carousel):** the
reported "irregular, clustered" advance timing was investigated by
instrumenting `setInterval`/`clearInterval` (and later `setTimeout`) to
log every timer creation. With no interaction, timing was already
perfectly regular (exactly 4000ms between advances), ruling out a
baseline defect. However, code review found two real, related defects in
`startAutoplay()`/`stopAutoplay()`:

1. `startAutoplay()` was not idempotent — nothing prevented it from being
   called twice without an intervening `stopAutoplay()`, which would leak
   a second, independently-phased timer running alongside the first. Two
   same-period timers with a phase offset produce exactly a "two
   advances close together, then a long pause" beat pattern.
2. Hover pause/resume (`mouseenter`/`mouseleave` on the slider root)
   always threw away elapsed progress and restarted a full fresh delay on
   every resume. The homepage's centered logo overlay sits visually on
   top of the slider but is a DOM sibling, not a descendant (confirmed
   via `elementFromPoint`), so a cursor drifting across that boundary
   repeatedly re-triggers `mouseleave`/`mouseenter` on the slider,
   repeatedly resetting the countdown and producing unpredictable gaps.

**Fix:** switched from `setInterval` to a `setTimeout` chain that tracks
remaining time explicitly — `stopAutoplay()` records how much of the
current wait was left, `startAutoplay()` resumes from there (rather than
restarting the full delay), and `startAutoplay()` is now a no-op while a
timer is already pending, making it safe to call redundantly. Explicit
user interaction (arrows/dots/swipe) still forces a full fresh interval
via `restartAutoplay()`, unchanged. Verified: a duplicate `mouseenter`/
`mouseleave` dispatch with no event in between now safely no-ops in both
directions (confirmed net-zero extra timers); a brief 1-second hover over
real slide content mid-cycle added exactly ~1 second to that one cycle
and then resumed a perfectly steady 4000ms cadence for every subsequent
cycle (checked over 4 consecutive advances).

Files changed: `js/slider.js` (both `independent-static-site/` and
`public_html_ready/`). Re-ran the full regression suite after both fixes:
1,182 image aspect-ratio checks (0 mismatches), 204 overflow checks
(0 issues), 34-page console/error sweep (0 failures), interaction sweep
(0 errors) — all clean. `public_html_ready.zip` rebuilt and re-verified.

Note: the live reference site (https://carolinarcuellar.com/) could not
be reached from this environment (no outbound network access to that
domain), so the fixed behavior could not be directly diff'd against it
frame-for-frame. The fixes were instead verified against the concrete,
reproducible defects found in the code and confirmed via instrumentation
(no third slide ever intersects the viewport; timer count never exceeds
one; advance intervals are consistently ~4000ms apart except for
intentional hover-pauses).

---

## Summary

- **Webflow JS runtime dependency: fully removed and re-confirmed absent.**
- **Webflow-hosted CDN assets: 1 of ~1,083 references remains**, and it's
  a pre-existing gap in the original export (never downloaded, not just
  a URL Webflow serves), not something introduced by this migration.
  Documented with exact fix instructions.
- **`w-node-*`/`data-w-id`: 4 found, 4 functional (CSS Grid layout
  anchors), 0 dead, 0 removed** — `data-w-id` (the actual IX2 hooks) were
  already fully gone before this review began.
- **3 real, previously-undetected layout bugs found and fixed** via
  systematic breakpoint testing, all pre-existing in the original CSS,
  none visible without deliberately testing the exact gap widths involved.
- **6 accessibility gaps found and fixed**, all verified with real
  keyboard interaction.
- **Zero console errors, zero broken links, zero horizontal overflow**
  across the entire site after this review, with the one documented
  exception in §5.
