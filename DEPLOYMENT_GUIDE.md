# Deployment Guide — carolinarcuellar.com

This guide covers deploying the contents of `public_html_ready/` (or the
equivalent `public_html_ready.zip`) to a traditional Apache hosting account
(Hostinger, GoDaddy, cPanel, or similar). No build step, database, or
server-side language runtime is required — this is a plain static site.

---

## 1. Before you start: back up the current hosting

If this domain currently has **any** existing site (Webflow-hosted or
otherwise) pointed at it, or an existing `public_html` with content in it:

1. Log into your hosting control panel (cPanel, hPanel on Hostinger, or the
   GoDaddy dashboard).
2. Open **File Manager**, navigate to `public_html`.
3. Select all existing files/folders and **compress/download** them as a
   `.zip` (most panels have a "Compress" button; download the resulting
   archive to your own computer and keep it somewhere safe).
4. If a database was in use previously (not expected for this static site,
   but check), export it via phpMyAdmin before proceeding — this project
   does not use one, so this step is a safety net for a prior installation,
   not a requirement of this deployment.
5. Only once you have a downloaded backup should you proceed to clear or
   overwrite `public_html`.

This backup is your rollback point — see §8.

---

## 2. Upload the files

You have two options, both land in the same place:

### Option A — File Manager (recommended for most users)
1. In your hosting control panel, open **File Manager** and navigate to
   `public_html`.
2. If there is old content there you've already backed up (§1), delete it
   now (or move it to a sibling folder like `public_html_old` instead of
   deleting, for extra safety).
3. Upload `public_html_ready.zip` into `public_html`.
4. Use the File Manager's **Extract** feature on the zip. Because the zip
   was built with `index.html` and the other site files directly at its
   root (no wrapper folder), extracting it directly into `public_html`
   places everything correctly — you should **not** end up with a nested
   `public_html/public_html_ready/index.html`; it should be
   `public_html/index.html`.
5. Delete the uploaded `.zip` file itself once extraction is confirmed
   (keeping it around is harmless but unnecessary).

### Option B — FTP/SFTP
1. Connect with your FTP client (FileZilla, Cyberduck, etc.) using the
   credentials from your hosting control panel.
2. Navigate to `public_html` on the remote side.
3. Upload the **contents** of the local `public_html_ready/` folder (not
   the folder itself) directly into `public_html` — select everything
   inside `public_html_ready/` and drag it in, so `index.html` ends up at
   `public_html/index.html`, not `public_html/public_html_ready/index.html`.
4. This will take a while — the `images/` folder is large (photography
   portfolio, hundreds of images). Use a client that supports resuming
   interrupted transfers if your connection is unstable.

### Where `index.html` must end up
Regardless of method: **`index.html` must be directly inside `public_html`**,
i.e. `public_html/index.html`. If you instead see
`public_html/some-folder/index.html`, the site will not load at your domain
root — go back and move everything up one level.

---

## 3. Verify the file structure after upload

In File Manager or via FTP, confirm `public_html` now directly contains:

```
public_html/
  index.html
  sobre-mi.html
  portfolio.html
  cle.html
  contacto.html
  404.html
  robots.txt
  sitemap.xml
  .htaccess          (may be hidden — enable "show hidden files" to confirm it uploaded)
  css/
  js/
  images/
  fonts/
  galeria/
```

`.htaccess` starts with a dot and is hidden by default in most file
managers and FTP clients — double-check it actually transferred, since a
missing `.htaccess` means no HTTPS/www redirect, no custom 404, and no
caching headers (the site will still otherwise work, but silently lose
those features).

---

## 4. Configure the domain

If this is a new domain/hosting pairing:

1. In your domain registrar or hosting panel, point the domain's
   nameservers (or A record) at your hosting account, per your host's
   instructions (this varies by registrar — Hostinger/GoDaddy both have
   their own domain-connection wizards).
2. DNS propagation can take anywhere from a few minutes to 24-48 hours.
3. Once DNS resolves, `http://carolinarcuellar.com` should reach the
   hosting account and serve `index.html`.

The `.htaccess` in this project assumes the **canonical domain is
`carolinarcuellar.com` without `www`** and forces both HTTPS and the
non-www form. If the domain should instead be `www.carolinarcuellar.com`,
open `.htaccess` and swap the two rewrite rules under "Force non-www" (the
file has a comment marking exactly where).

---

## 5. Enable and verify SSL/HTTPS

1. Most hosts (Hostinger and GoDaDdy included) offer a free SSL certificate
   (often Let's Encrypt) — look for "SSL/TLS" or "Security" in the hosting
   control panel and enable it for this domain if it isn't already active.
2. SSL issuance can take a few minutes up to a few hours after DNS has
   propagated.
3. Once issued, visit `https://carolinarcuellar.com` directly and confirm:
   - The browser shows a padlock icon with no warnings.
   - Visiting `http://carolinarcuellar.com` (no `s`) automatically redirects
     to `https://` (this is enforced by `.htaccess` — if it does **not**
     redirect, either SSL isn't active yet or `.htaccess`/`mod_rewrite`
     isn't being applied; see §7 troubleshooting).

---

## 6. Clear hosting cache (if applicable)

Some hosts (Hostinger in particular) run their own server-side caching
layer (e.g. LiteSpeed Cache) independent of anything in this project:

1. In the hosting control panel, look for a "Cache Manager" or "LiteSpeed
   Cache" section.
2. Purge/clear the cache after the upload so the new files are served
   immediately rather than a stale cached version (or nothing, if this is
   a fresh deploy).
3. Also do a hard-refresh in your own browser (Ctrl+Shift+R / Cmd+Shift+R)
   when testing, since your browser may cache the old site too.

---

## 7. Test the live site after deployment

Work through this checklist against the **live URL**, not a local copy:

- [ ] `https://carolinarcuellar.com/` loads the homepage with the hero
      slider auto-advancing.
- [ ] Every nav link works: Inicio, Sobre mí, Portfolio, La experiencia,
      Contacto.
- [ ] On a phone or a narrow browser window, the hamburger menu opens and
      closes.
- [ ] `Portfolio` → each of the 9 gallery category links loads.
- [ ] A gallery hub page (e.g. Boda) shows its cover slider/grid and the
      hover effect on desktop.
- [ ] A gallery leaf page (e.g. Artística) opens the lightbox when an
      image is clicked, and next/prev/close work.
- [ ] `Contacto` → filling the form and clicking "Enviar" opens your email
      client with the message pre-filled (this is a mailto-based form —
      see `MIGRATION_NOTES.md` for why, and confirm this is still the
      desired behavior before calling the page "done").
- [ ] Visiting a URL that doesn't exist (e.g.
      `https://carolinarcuellar.com/does-not-exist`) shows the custom
      "Página no encontrada" page, not a generic Apache error page.
- [ ] View page source on a couple of pages and confirm no console errors
      in the browser's DevTools (F12 → Console tab).
- [ ] Check `https://carolinarcuellar.com/robots.txt` and
      `https://carolinarcuellar.com/sitemap.xml` both load.
- [ ] **Known limitation to check manually**: one image on the Catálogo
      gallery page currently loads from Webflow's own asset CDN rather
      than locally (see `FINAL_QA_REPORT.md` and `MIGRATION_NOTES.md`) —
      confirm it displays correctly once live; if not, that's the item to
      localize (instructions in those files).

---

## 8. Rolling back if something goes wrong

If the new site doesn't work correctly after deployment and you need to
restore the previous state quickly:

1. In File Manager, delete the newly-uploaded files from `public_html`.
2. Re-upload the backup `.zip` you made in §1 and extract it back into
   `public_html`.
3. Purge the hosting cache again (§6) so the restored version is served
   immediately.
4. If SSL/DNS changes were made as part of this deployment and are
   suspected to be the problem, they generally don't need to be reverted —
   HTTPS and correct DNS are beneficial regardless of which site files are
   being served.

Because this is a fully static site (no database, no server-side state),
rollback is just a file-level operation — there's nothing else to restore.

---

## 9. Ongoing maintenance notes

- To update content later (new gallery, edited text), edit the relevant
  `.html` file directly and re-upload just that file — no build step is
  needed.
- If new photos are added, follow the existing naming convention in
  `images/` and update the relevant gallery page's markup (each image is a
  `<a class="w-lightbox">` wrapping an `<img>`, with a small inline JSON
  block Webflow originally generated — copy an existing entry as a
  template).
- See `MIGRATION_NOTES.md` for the full list of technical decisions made
  during the Webflow decoupling, and `FINAL_QA_REPORT.md` for the complete
  QA record and any items still flagged for manual attention.
