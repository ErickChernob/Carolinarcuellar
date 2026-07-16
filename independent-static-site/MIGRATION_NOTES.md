# Migration Notes — Webflow → Independent Static Site

**Project:** Carolina R. Cuéllar Photography Portfolio
**Reference domain:** https://carolinarcuellar.com/
**Source:** Webflow HTML export (repository root, unmodified)
**Output:** `independent-static-site/` (this directory — a standalone copy; the original export was not modified)
**Date:** 2026-07-15

This document records exactly what changed between the Webflow export and this
independent build, what remains external and why, and what still needs a human
look before launch. Read it alongside the Phase 1 audit report for the full
inventory this migration was based on.

---

## 1. How this was verified

The task asked for the live site (https://carolinarcuellar.com/) to be used as
the visual/behavioral source of truth. **This environment's network policy
blocks outbound requests to `carolinarcuellar.com` entirely** (confirmed via
the proxy's own status endpoint — a `connect_rejected` policy denial, not a
transient failure), so no live comparison was possible in this session.

Verification instead relied on:
- The exported HTML/CSS as the ground truth for layout, spacing, and content.
- Extracting the exact interaction configuration (slider timings, IX2 hover/
  animation values) from the data already embedded in the export (`data-*`
  attributes, and the IX2 JSON baked into `js/webflow.js`) rather than
  guessing behavior.
- A local static server plus the pre-installed headless Chromium, driving
  every one of the 33 pages (34 with `404.html`) at desktop (1280–1440px),
  tablet (800px), and mobile (390px) viewports, checking for console errors,
  failed requests, and exercising every interactive component (see §7,
  "Testing performed").

**Recommendation:** before launch, do one manual side-by-side pass against
the live site from a normal network connection — this build could not do
that final visual diff itself.

---

## 2. Removed Webflow dependencies

| Removed | Replaced with |
|---|---|
| `js/webflow.js` (213KB Webflow runtime bundle) | `js/nav.js`, `js/slider.js`, `js/lightbox.js`, `js/contact-form.js` (plain JS, no dependencies) — see §3 |
| jQuery 3.5.1 (`d3e54v103j8qbb.cloudfront.net`) | Removed entirely. Nothing in the rebuilt scripts uses jQuery. |
| Webflow's `webfont.js` loader (`ajax.googleapis.com`) + inline `WebFont.load(...)` call | `css/fonts.css` — self-hosted `@font-face` rules, see §5 |
| Splide.js carousel (`cdn.jsdelivr.net/npm/@splidejs/splide@latest`, unpinned) + its inline `<style>` block + inline `slider1()` script | Removed entirely. This was **dead code** in the original export — it targeted a `.slider1` class that does not exist anywhere in the markup, so it never ran. Confirmed via the loop count logic before deleting it. |
| `data-wf-page`, `data-wf-site` on `<html>` | Replaced with `lang="es"` |
| `<meta name="generator" content="Webflow">` | Removed |
| The two "This site was created in Webflow" / "Last Published" HTML comments | Removed |
| `data-wf-page-id`, `data-wf-element-id` on the contact form | Removed (Webflow's own form-routing attributes; the form no longer depends on Webflow's hosted form backend — see §3) |
| `data-w-id` (IX2 interaction hooks) on every element | Removed once each interaction was reproduced in CSS/JS (see §3) |
| Webflow badge / branding | None was present in the export to begin with (only the inert badge-injection code inside `webflow.js`, which is now gone along with the rest of that file) |

Nothing was removed before its behavior was either reproduced or confirmed
unused, per the task's rule 2.

---

## 3. Replaced interactions

| Interaction | Original mechanism | New mechanism | File |
|---|---|---|---|
| Mobile nav (hamburger open/close) | Webflow `navbar` JS module reading `data-collapse="medium"` | Plain JS toggling the same `[data-nav-menu-open]` attribute and `w--open` class the existing CSS already styles — no CSS changes needed | `js/nav.js` |
| Homepage hero slider | Webflow `slider` JS module | Plain JS reading the *same* `data-delay`/`data-duration`/`data-easing`/`data-autoplay`/`data-infinite` attributes already in the HTML, animating the mask via CSS `transform: translateX()` | `js/slider.js` |
| Gallery-hub cover slider (`boda`, `pareja`, `maternidad`, `retrato`) | Same Webflow `slider` module, different config | Same `js/slider.js`, config-driven by the page's own `data-*` values (autoplay off, 500ms, not infinite) | `js/slider.js` |
| Gallery lightbox (22 leaf pages, ~700 images) | Webflow `lightbox` JS module reading inline `<script type="application/json" class="w-json">` per image | Plain JS reading the *same* JSON blocks, building the *same* DOM structure/class names Webflow's own lightbox uses (`w-lightbox-backdrop`, `-container`, `-view`, `-frame`, `-figure`, `-strip`, `-thumbnail`, etc.) — this means **zero new CSS was needed**; the existing `css/webflow.css` lightbox styles apply unchanged | `js/lightbox.js` |
| Gallery-hub cover hover overlay | IX2 (`MOUSE_OVER`/`MOUSE_OUT`, 300ms `background-color` fade to `rgba(0,0,0,.64)` on `.hoverblackoverlay`) | Pure CSS `:hover`/`:focus-visible` + `transition`, using the exact color/timing values extracted from the IX2 JSON | `css/carolinarcuellar.webflow.css` (appended, clearly marked section) |
| `sobre-mi.html` "Hola," heading load animation | IX2 `PAGE_START` animating `font-variation-settings` ("opsz" axis) to 100 over 500ms | CSS `@keyframes` animating the same property/value, scoped to the same element via `.acercade-info:not(.movil) > .heading.about` | `css/carolinarcuellar.webflow.css` |
| Contact form submission | Webflow's hosted form-processing backend (no `action` attribute; routed via `data-wf-page-id`/`data-wf-element-id`) | See §4 below — this one needed a product decision, not just a technical swap | `js/contact-form.js`, `contacto.html` |
| Touch-capability detection (`w-mod-touch`/`w-mod-js` classes) | Small inline script in every `<head>` — **not** part of `webflow.js`, already framework-independent | Kept verbatim, no change needed |  |

Dropdowns, tabs, accordions, and scroll-triggered animations were **not**
present anywhere in the export (confirmed in the Phase 1 audit and re-confirmed
during this build) — there was nothing to replace for those categories.

---

## 4. Contact form — a product decision, documented

The original form (`contacto.html`) had **no `action` attribute** and relied
entirely on Webflow's own hosted form-processing service, identified only by
`data-wf-page-id`/`data-wf-element-id`. That service does not exist outside
Webflow hosting — submitting the form as originally exported would have
silently done nothing on Apache/Hostinger.

This project has:
- No PHP mail server configured (rule 9 says PHP only if strictly required;
  no SMTP/mail credentials were provided to justify introducing one), and
- No pre-existing WhatsApp link anywhere in the export or the live site
  (network access to verify the live site was blocked — see §1). The task
  description mentions WhatsApp as a contact channel, but nothing in the
  actual exported project implements it, so **no WhatsApp link was invented**.

**What was implemented:** the form now builds a `mailto:carolina.rcuellar@gmail.com`
link from the filled-in fields (name, celular, email, message) and hands off
to the visitor's own email client on submit (`js/contact-form.js`). The
native `<form action="mailto:carolina.rcuellar@gmail.com" method="get">`
attribute is the no-JS fallback (rule 4, progressive enhancement) — if
JavaScript fails, the form still opens a blank, correctly-addressed email
rather than doing nothing.

**This needs a decision from the site owner before launch:**
- Keep the mailto approach (zero backend, works everywhere, but opens the
  visitor's email client rather than submitting silently), or
- Add a real backend (a PHP `mail()` script, or a third-party form-relay
  service) if a more traditional "submit and see a thank-you message"
  experience is required, or
- Replace the form with a WhatsApp link, if that's actually the intended
  primary contact channel per the task brief.

Also fixed while in this area: the original `<label for="message-2">` /
`<textarea id="message">` mismatch (a pre-existing accessibility bug,
independent of Webflow) — the textarea's `id` now matches its label.

---

## 5. External dependencies — what was localized vs. kept external

### Localized (downloaded and now served from this project)
- **Fonts** — Lato, Bodoni Moda, Poppins (the exact weights/styles the site
  requests) were fetched from Google Fonts' CSS2 API, filtered to the
  `latin`/`latin-ext` subsets (covers Spanish + accented characters; the
  `devanagari`/`math`/`symbols` subsets Google also serves for these
  families were dropped as unused), and saved as 34 `.woff2` files under
  `fonts/`, referenced by `css/fonts.css`. No page depends on
  `ajax.googleapis.com`, `fonts.googleapis.com`, or `fonts.gstatic.com`
  anymore.
- **Open Graph / Twitter share image** — the original
  `https://uploads-ssl.webflow.com/.../crc-ograph.jpg` could not be
  downloaded (this environment's network policy blocks
  `uploads-ssl.webflow.com` outright, same as the live site). **A local
  substitute was used instead**: `images/og-image.png`, copied from the
  existing `images/Carolina-Portfolio-1-p-1080.png` (the first homepage
  hero photo, already part of the export). All 33 pages' `og:image` /
  `twitter:image` tags now point to this local file as an absolute URL
  (`https://carolinarcuellar.com/images/og-image.png`). **Action item:**
  if the site owner has a purpose-made share graphic, swap this file for
  it — this was a reasonable stand-in, not a design decision.
- **Favicon / apple-touch-icon** — these were already local in the source
  export (`images/favicon.png`, `images/webclip.png`); no change needed
  beyond confirming every page's `<link>` tags resolve correctly.

### Kept external (intentionally)
- **Instagram profile links** (`www.instagram.com/...`) — real outbound
  social links, kept as-is per rule 6.
- **Pixieset link** (`carolinarcuellar.pixieset.com`) — the photographer's
  separate client-gallery-delivery platform, linked from `portfolio.html`,
  kept as-is.
- No analytics, tracking pixels, maps, or video embeds exist anywhere in
  the export — there was nothing in this category to either keep or remove.

### Could not be localized (network-blocked in this environment)
- **One gallery photo in `galeria/catalogo.html`** (image 23 of that
  gallery) was never included in the local export at all — its `<img src>`
  points directly at `https://uploads-ssl.webflow.com/.../60f6263018e3d575f9e50b73_catalogo%2022.jpg`.
  This is **not** something this migration broke — it was already like this
  in the source export, and unlike the `artistica-10.png` case below, it
  wasn't even flagged in the original `MISSING.txt`. This environment
  cannot reach `uploads-ssl.webflow.com` to download it, so **the reference
  was left pointing at Webflow's CDN** rather than being deleted or left
  broken — Webflow's asset CDN is a separate, persistent service from site
  hosting and this URL will very likely keep working for real site visitors
  even after this migration ships. **Action item: log into the Webflow
  project's Assets panel, download this image, save it as
  `images/catalogo-22.jpg` (or similar), and update the one `<img src>` in
  `galeria/catalogo.html` (search for `uploads-ssl.webflow.com`) to point
  at it locally.** This is the only remaining Webflow-hosted asset
  reference anywhere in the site.

---

## 6. Other fixes made along the way

These were flagged in the Phase 1 audit and fixed as part of this build,
since fixing them was in scope for "Webflow decoupling" and "cleanup":

- **Unicode NFC/NFD filename mismatch** (38 broken `srcset` references
  across `boda.html`, `julie-rene.html`, `dani-agustin.html`,
  `dani-agustin-b.html`) — the HTML referenced accented filenames
  (`é`) in decomposed Unicode form while the actual files on disk use
  composed form. Fixed by normalizing the HTML references to match the
  files on disk (NFC). This was silently degrading responsive images at
  specific breakpoints; not visually obvious without file-level auditing.
- **`images/artistica-10.png`** — flagged in the original export's own
  `MISSING.txt` as a file that failed to download from Webflow during
  export. The visible grid image already used a substitute (`HF2.jpg`),
  but the lightbox's JSON metadata still pointed at the never-downloaded
  file, so clicking that specific photo 404'd inside the lightbox even
  though the grid thumbnail looked fine. Fixed by pointing the JSON
  metadata at the same `HF2.jpg` substitute already used in the grid.
- **Stray dead Webflow CDN reference in `viaje.html`** — a second,
  effectively-unused JSON metadata entry (this lightbox script only reads
  the first `items[]` entry, matching Webflow's own behavior) pointed at
  `uploads-ssl.webflow.com`. Cleaned up to point locally for consistency,
  even though it was never actually rendered.
- **6 duplicate/malformed page titles** — `dani-agustin.html` /
  `dani-agustin-b.html` shared one title; the 4 `maternidad-*` leaf pages
  shared "Maternidad"; the 3 `retrato-*` leaf pages shared "Retrato"; and
  `maternidad-paulina.html` had a malformed title missing the site's
  standard "CAROLINARCUELLAR | " prefix. All 33 pages now have unique
  titles.
- **One meta description reused verbatim on all 33 pages** — every page
  now has a unique, page-appropriate description (still accurate to the
  same underlying content/brand facts — nothing was invented).
- **Canonical tags** — added to all 33 pages, pointing at
  `https://carolinarcuellar.com/...` (using the exact `.html` URL structure
  the site already uses internally — see §8 on why clean URLs weren't
  introduced).
- **`lang="es"`** — added to every page (previously absent everywhere,
  despite 100% Spanish content).
- **790 empty `alt=""` attributes** — every image now has non-empty,
  descriptive alt text. Nav logo, social icons, and the back-to-gallery
  arrow got specific hand-written text; the ~700 gallery photos (which
  can't be individually described without seeing/analyzing each one) got a
  consistent, honest pattern: `"{gallery/session description}, imagen N"`
  (e.g. `"Fotografía de boda de Julie y René, imagen 3"`), which is a
  defensible baseline for a portfolio this size but **not a substitute for
  a human writing specific descriptions later if that level of polish is
  wanted**.
- **Label/textarea id mismatch** on the contact form (see §4).
- **`robots.txt`, `sitemap.xml`, `404.html`** — none existed in the
  original export; all three were authored (sitemap covers all 33 pages).

---

## 7. Testing performed

All testing was done locally (Python `http.server` + headless Chromium via
Playwright), since the live site was unreachable from this environment
(§1). No visual regression diff against the actual live site was possible.

- **All 33 pages + `404.html`** loaded with zero console errors, zero
  failed requests, and zero 4xx/5xx responses, **except** the one known,
  documented `catalogo.html` image (§5).
- **Breakpoints checked:** desktop (1280–1440px), tablet (800px), mobile
  (390px) — nav-button visibility/collapse behavior confirmed correct at
  each.
- **Mobile nav:** toggle open/close confirmed via the `data-nav-menu-open`
  attribute and `w--open` class, matching the existing CSS's expectations.
- **Homepage hero slider:** confirmed 8 slides present, confirmed autoplay
  advances the slide (`translateX(0%)` → `translateX(-100%)`) after the
  configured 4000ms delay.
- **Gallery-hub slider (`boda.html`):** confirmed slider present, arrow
  navigation moves the mask via `transform`.
- **Hover overlay (`boda.html`):** confirmed `.hoverblackoverlay` background
  color transitions from `rgba(0,0,0,0)` to `rgba(0,0,0,0.64)` on hover,
  matching the original IX2 values exactly.
- **Lightbox (`artistica.html`):** confirmed opening, next/prev navigation
  (image src changes), and closing via Escape key.
- **Contact form:** confirmed field values are correctly assembled into a
  `mailto:` URL on submit.
- **Load animation (`sobre-mi.html`):** confirmed the "Hola," heading
  element renders correctly with the new CSS animation in place.
- **A structural HTML sanity pass** (balanced `<html>`/`<head>`/`<body>`
  tags, no parser exceptions) was run across all 33 files.
- **A full link/asset audit** (every `src`, `srcset`, and lightbox JSON
  `url` field checked against the actual files on disk) was run after every
  batch of changes, not just once at the end.

**Not tested here (needs manual/real-device verification):**
- Real touch/swipe gestures on an actual mobile device (the swipe handlers
  in `js/slider.js` were written and are present, but only simulated touch
  events were exercised, not a real touchscreen).
- Actual email client handoff behavior for the `mailto:` contact form
  across different OS/email-client combinations.
- Screen reader / assistive-technology pass over the rebuilt mobile nav
  and lightbox (both got baseline ARIA attributes — `aria-expanded`,
  `aria-label`, `role="button"` — but weren't tested with a real screen
  reader).
- Cross-browser testing beyond Chromium (Firefox, Safari — especially
  iOS Safari given the design's mobile-first feel — were not available in
  this environment).
- The live-site visual diff described in §1.

---

## 8. Deployment requirements

1. Copy the entire contents of this `independent-static-site/` directory
   into the hosting account's `public_html/` (or equivalent document root).
   No build step, no `npm install`, no server-side dependencies beyond
   standard Apache + static file serving.
2. Confirm `mod_rewrite`, `mod_expires` are available (both are wrapped in
   `<IfModule>` in `.htaccess`, so the site works even if they're not, but
   the HTTPS/non-www redirects need `mod_rewrite`).
3. `.htaccess` forces `https://carolinarcuellar.com` (non-www) as the
   canonical host — if the real preference is `www.carolinarcuellar.com`,
   swap the two rewrite rules (clearly marked in the file).
4. **Fix the one remaining external image** in `galeria/catalogo.html`
   before or shortly after launch (§5).
5. Decide on the contact-form approach (§4) before treating the contact
   page as "done."
6. No environment variables, database, or server-side language runtime is
   required. PHP was deliberately **not** introduced (rule 9).

---

## 9. Known limitations

- No live-site visual comparison was possible (network policy blocked
  `carolinarcuellar.com` in this environment — see §1). Do one manual pass
  against the live site before final sign-off.
- One image reference in `galeria/catalogo.html` still points at Webflow's
  asset CDN because it was never part of the local export and couldn't be
  fetched here (§5). It will likely keep working for real visitors, but
  should be localized properly.
- The `og-image.png` social-share image is a reasonable local substitute,
  not the original Webflow-hosted graphic (§5) — replace it if a
  purpose-made version exists.
- Gallery photo `alt` text is pattern-generated, not individually
  hand-written (§6) — a fine baseline, worth revisiting for the most
  prominent pages if time allows.
- The `font-variation-settings` "opsz" load animation on `sobre-mi.html`
  depends on the loaded font actually being a *variable* font with an
  `opsz` axis. The self-hosted Bodoni Moda files here are static weight
  instances (matching what the original Webflow `WebFont.load()` call
  would also have requested), so this animation may currently be a
  harmless no-op in both the original and this rebuild — worth a quick
  visual check, low priority given how subtle the effect is.
- Real-device touch/swipe, screen-reader, and non-Chromium browser testing
  were not performed in this environment (§7).
- Clean URLs (extension-less, e.g. `/sobre-mi` instead of `/sobre-mi.html`)
  were intentionally **not** enabled — every internal link in the site
  still uses explicit `.html`, matching the original export, per the task's
  own rule 8 ("do not change existing URLs unless technically necessary").
  Commented-out `.htaccess` rules are included in case this is wanted
  later.

---

## 10. Pages inventory (all 33 + 404)

Root: `index.html`, `sobre-mi.html`, `portfolio.html`, `cle.html`, `contacto.html`, `404.html`
Gallery hubs: `galeria/boda.html`, `galeria/pareja.html`, `galeria/maternidad.html`, `galeria/retrato.html`
Gallery leaves (22): `galeria/artistica.html`, `catalogo.html`, `deportiva.html`, `producto.html`, `viaje.html`,
`ana-paco.html`, `ceci-memo.html`, `dani-agustin.html`, `dani-agustin-b.html`, `fer-memo.html`, `fer-miguel.html`,
`hector-fer.html`, `julie-rene.html`, `mario-roxana.html`, `pau-gabo.html`, `ruth-paco.html`,
`maternidad-idalia.html`, `maternidad-natalia.html`, `maternidad-paulina.html`, `maternidad-priscila.html`, `maternidad-rebeca.html`,
`retrato-dulce.html`, `retrato-mayra.html`, `retrato-tahiti.html`

All 33 were touched by the SEO/alt-text/Webflow-removal passes; all 33 were
included in the final automated test sweep (§7).

---

## 11. Post-launch image-distortion / image-loading bug fixes

A later QA pass found and fixed four real, pre-existing bugs causing
image distortion and non-loading carousel slides — none introduced by
this migration, all present in the original exported CSS/JS. See
`FINAL_QA_REPORT.md` §12 for full root-cause analysis and fixes. Summary:
missing `height: auto`/`width: auto` on several image classes (logo,
social icons, gallery images, a homepage subtitle image), a Chromium
background-image paint bug in the slider requiring an architectural
rewrite of `js/slider.js`, and a `flex-shrink` bug in the homepage's
rotate-90° full-bleed hero technique that only manifested at
portrait/mobile viewport ratios.

---

## 12. Mobile nav, lightbox, and carousel-transition fixes

A further QA pass fixed three more pre-existing bugs: the mobile nav
menu wrapping into a 2-row horizontal layout instead of stacking
vertically (a Webflow boilerplate `!important` rule was winning over the
custom flex layout once the menu opened), the lightbox's focused image
never appearing on top of the dark overlay (`.w-lightbox-view` ships with
`opacity: 0` and nothing was ever setting it back to `1`), and a brief
scan-line artifact during the homepage hero's slide transition (switched
to `translate3d`/`backface-visibility: hidden` for proper GPU layer
promotion). See `FINAL_QA_REPORT.md` §13 for full detail.

---

## 13. Carousel glitch root-cause correction, and autoplay-timing fix

The §12 slide-transition fix turned out to address the wrong mechanism —
the glitch was still present. Captured the transition on video (Playwright
recording + CPU throttling, no code changes) and found three slides'
worth of image content visible simultaneously mid-transition, not two.
The real cause: `js/slider.js`'s shortest-path offset calculation could
flip an uninvolved, off-screen slide's target position between two
extremes on every `current` change, causing it to sweep across the
viewport at several times the normal transition speed. Fixed by only
animating the two slides actually changing places; every other slide now
snaps instantly with no transition. Also fixed a related but separate
autoplay-timing bug (irregular/clustered advance intervals) caused by the
hover-pause feature discarding elapsed countdown progress on every
resume, plus a missing guard against leaking a duplicate timer. See
`FINAL_QA_REPORT.md` §14 for the full investigation, evidence, and fix.
