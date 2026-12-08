# Chantier 2 : le site — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Astro project into the public site around the game: home, guides, character pages, info and legal pages, and the referencing basics, ready for the AdSense request of chantier 3.

**Architecture:** One shared layout (`src/layouts/Site.astro`) wraps every page except `/jouer`, which keeps its game header plus a link back home. Guides are Markdown files in an Astro content collection. Character pages are generated from `PERSONNAGES`. Share images (PNG) and the sitemap are generated at build time by prerendered endpoints. Site tests read the built `dist/` folder, built once per test run by a Vitest global setup.

**Tech Stack:** Astro 5 (static), Vitest + jsdom, `@astrojs/sitemap`, `satori` + `@resvg/resvg-js` for share images, `@fontsource/bricolage-grotesque` (static `.woff` files, needed by satori which cannot read woff2).

**Spec:** `docs/superpowers/specs/2026-12-08-ma-boite-refonte-design.md`, sections 2, 3, 5, 7 and 10.

## Global Constraints

- Style C only: background `#16202b`, surfaces `#1d2a38`, borders `#2c3b4b`, single accent `#ffb547`, positive `#5fd38d`, negative `#ff7a6b`. No purple, no gradient on text, no blur, no glow, no card shadow.
- Font: Bricolage Grotesque (OFL), self-hosted. Body text 17-18 px, no reading text under 14 px.
- Radii: 8 px controls, 10-12 px cards.
- No emoji in titles. No em dash (`—`) in site copy. None of the anti-vibecode AI words (booster, révolutionner, propulser, sans effort, seamless…), no « ce n'est pas X, c'est Y ».
- French, plain language, useful even without playing.
- Every legal rule written in a guide or legal page is checked first on Légifrance or service-public.fr (or cnil.fr / support.google.com for cookies and ads). A rule that cannot be confirmed is removed, never approximated. Each guide lists its sources.
- Personal details (name, address or status, contact email) are never invented: they stay `À COMPLÉTER` until the owner gives them.
- No ad on `/jouer`. No visible ad placeholder anywhere in this chantier (ads arrive in chantier 3).
- Fully static site, no server, no form that sends data.
- The domain is not chosen yet: `site` in `astro.config.mjs` is `https://ma-boite.example` (reserved `.example` TLD), replaced in chantier 3 before going online.
- Never use real bank or company names; characters stay fictional.

## Review Focus

1. **Placeholder domain shipped:** every absolute URL (canonical, `og:image`, sitemap, robots) comes from `Astro.site`, so chantier 3 changes one line. Test: no built file contains a hard-coded absolute URL other than `Astro.site`-derived ones and the official sources (Task 1, Task 8).
2. **Phone width (375 px):** header, footer and guide text must not overflow horizontally. Checked in the browser pane at 375 px on home, a guide, a character page and a legal page (Task 8).
3. **A legal claim with no source:** a reader takes a guide as fact. Test: each legal guide has at least one source on legifrance.gouv.fr or service-public.fr (Task 4).
4. **Broken internal link:** a link to a guide, character or legal page that does not exist. Test: every internal `href` in `dist/` resolves to a built file (Task 8).
5. **`/jouer` regression:** the game must still load and play after the shared CSS split. Test: the existing UI tests stay green, plus a check that `dist/jouer/index.html` loads the game script and has no ad (Task 1).

---

### Task 1: Shared layout, base CSS, test harness

**Files:**
- Create: `src/styles/base.css` (the `@font-face` and `:root` tokens moved out of `jeu.css`), `src/styles/site.css`, `src/layouts/Site.astro`, `src/components/EnTete.astro`, `src/components/PiedDePage.astro`, `public/favicon.svg`, `tests/site/construire.js` (global setup), `tests/site/dist.js` (helpers), `tests/site/gabarit.test.js`
- Modify: `src/styles/jeu.css` (starts with `@import "./base.css";`), `src/pages/jouer.astro` (title links to `/`, favicon), `src/pages/index.astro` (temporary page on the new layout), `astro.config.mjs` (`site: 'https://ma-boite.example'`), `vitest.config.js` (`globalSetup: ['tests/site/construire.js']`)

**Interfaces:**
- Produces: `Site.astro` props `{ titre: string, description: string, image?: string /* path under /og/, default "/og/accueil.png" */, chemin?: string }`. It renders `<html lang="fr">`, `<title>{titre} · Ma Boîte</title>` (home: titre alone), `meta description`, `link rel=canonical` from `new URL(Astro.url.pathname, Astro.site)`, `og:title`, `og:description`, `og:image` (absolute), `og:type`, `twitter:card=summary_large_image`, favicon links, header nav (Guides `/guides`, Personnages `/personnages`, À propos `/a-propos`, Jouer `/jouer` as the accent button) and footer links (Mentions légales, Confidentialité, Cookies, Contact).
- Produces: `tests/site/dist.js` exports `lireHtml(chemin): Document` (jsdom document of `dist/<chemin>/index.html` or `dist/<chemin>`), `fichiers(): string[]` (all built paths).

- [ ] **Step 1:** Write `tests/site/gabarit.test.js`:
  - `dist/index.html` has `html[lang=fr]`, a non-empty `title`, `meta[name=description]` with content ≤ 160 chars, `link[rel=canonical]` starting with `https://ma-boite.example/`, `meta[property="og:image"]` starting with `https://ma-boite.example/og/`, header links to `/guides`, `/personnages`, `/a-propos`, `/jouer`, footer links to `/mentions-legales`, `/confidentialite`, `/cookies`, `/contact`.
  - `dist/jouer/index.html` still contains the game script tag and `#main`, has a link to `/`, and contains no `adsbygoogle`.
- [ ] **Step 2:** Run `npx vitest run tests/site` → FAIL (no layout links).
- [ ] **Step 3:** Implement the layout, CSS split and favicon (a simple flat SVG: gold rounded square with a dark « M B » or a small box shape, no text smaller than the icon allows). Global setup runs `npx astro build` once and throws if it fails.
- [ ] **Step 4:** Run `npm test` → all green (existing 69 + new).
- [ ] **Step 5:** Commit `feat(site): gabarit commun, en-tête et pied de page`.

### Task 2: Share images and touch icon

**Files:**
- Create: `src/lib/image-partage.js` (`async function imagePartage({ titre, sousTitre }): Promise<Buffer>` — 1200×630 PNG via satori + resvg, style C, font from `@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff` and `-400-`), `src/pages/og/[...slug].png.js` (prerendered `getStaticPaths` over: `accueil`, `guides`, `personnages`, each guide `guides/<id>`, each character `personnages/<id>`, and the info pages), `src/pages/apple-touch-icon.png.js` (180×180 PNG from `favicon.svg` via resvg), `tests/site/images.test.js`
- Modify: `package.json` (devDependencies `satori`, `@resvg/resvg-js`, `@fontsource/bricolage-grotesque`)

**Interfaces:**
- Produces: `/og/<slug>.png` for every page; `Site.astro` callers pass `image="/og/<slug>.png"`.
- Consumes: the guide and character lists from Tasks 3-6 (the `getStaticPaths` reads the collection and `PERSONNAGES`, so later pages get images automatically).

- [ ] **Step 1:** Test: `dist/og/accueil.png` exists, starts with the PNG signature, and its IHDR width/height read as 1200 and 630; `dist/apple-touch-icon.png` is 180×180; every `og:image` in every built HTML page points to a file that exists in `dist/`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Install the three packages, implement. Image content: « Ma Boîte » small in gold at top left, page title large (≤ 2 lines), subtitle in `#c5d0db`, a 6 px gold bar at the bottom.
- [ ] **Step 4:** Run `npm test` → green. Open `dist/og/accueil.png` and look at it.
- [ ] **Step 5:** Commit `feat(site): images de partage et icône`.

### Task 3: Guides: collection, pages, first two guides

**Files:**
- Create: `src/content.config.js` (collection `guides`, glob loader on `src/content/guides/*.md`), `src/pages/guides/index.astro`, `src/pages/guides/[id].astro`, `src/content/guides/fixer-son-prix.md`, `src/content/guides/pret-ou-levee-de-fonds.md`, `tests/site/guides.test.js`

**Interfaces:**
- Produces: guide frontmatter schema `{ titre: string, description: string (≤160), date: date, theme: "gestion" | "droit", sources: { nom: string, url: string }[] }`. Guide URL `/guides/<id>/`. The guide page shows title, date, reading time (words / 200, rounded up), body, a « Sources » list, a link « Essayer dans le jeu » to `/jouer`, and two other guides of the same theme.
- Produces: `guides.test.js` helper constant `GUIDES_ATTENDUS` (list of ids), extended by Tasks 4 and 5.

- [ ] **Step 1:** Test, for each id in `GUIDES_ATTENDUS`:
  - the page exists with an `h1` equal to the frontmatter title;
  - body ≥ 700 words;
  - no `—`, no word from the anti-vibecode list, no emoji in `h1`-`h3`;
  - at least one source;
  - `/guides/` lists it.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Build the collection and pages. Write the two guides from how the game really works (check `src/game/moteur/marche.js` for price elasticity and segments, `prets.js` and `levees.js` for loans and dilution) and from general business knowledge, with concrete numbers and a worked example each. Sources: official pages (e.g. bpifrance.fr, economie.gouv.fr, service-public.fr) only for facts you actually use.
- [ ] **Step 4:** Run → green.
- [ ] **Step 5:** Commit `feat(site): guides, premiers articles`.

### Task 4: The four law guides

**Files:**
- Create: `src/content/guides/action-de-groupe.md`, `prud-hommes.md`, `concurrence-deloyale.md`, `mise-en-demeure.md`
- Modify: `tests/site/guides.test.js` (add the 4 ids; for `theme: droit`, at least one source URL on `legifrance.gouv.fr` or `service-public.fr`)

- [ ] **Step 1:** Add the ids and the source rule. Run → FAIL.
- [ ] **Step 2:** Research each rule on the official sources before writing, and keep the texts consistent with the in-game texts in `src/game/donnees/proces.js` (same rules, more detail):
  - **action de groupe:** loi 2025-391 (art. 16), who can bring it, what it can ask for;
  - **prud'hommes:** conciliation then judgment, the L1235-3 scale;
  - **concurrence déloyale:** article 1240 of the code civil, parasitism, denigration, presumed harm (Cass. com. 12 févr. 2020, n°17-31.614);
  - **mise en demeure:** article 1344 of the code civil, what it contains, legal interest.
  Each guide ends with a short line saying it is general information and not legal advice.
- [ ] **Step 3:** Run → green.
- [ ] **Step 4:** Commit `feat(site): guides de droit`.

### Task 5: The four remaining management guides

**Files:**
- Create: `src/content/guides/lire-un-bilan.md`, `choisir-son-secteur.md`, `part-de-marche.md`, `se-lancer-a-l-international.md`
- Modify: `tests/site/guides.test.js` (10 ids total; also assert exactly 10 guides listed on `/guides/`)

- [ ] **Step 1:** Add the ids. Run → FAIL.
- [ ] **Step 2:** Write the four guides. Tie each to the game where it helps: the sectors in `CONFIG.SECTEURS`, the market share in `marche.js`, international in the game. Each guide has a worked example with numbers.
- [ ] **Step 3:** Run → green.
- [ ] **Step 4:** Commit `feat(site): guides de gestion`.

### Task 6: Character pages

**Files:**
- Modify: `src/game/donnees/personnages.js` (new field `conseil: string` on every character whose `sorte` is `banquier`, `investisseur` or `avocat`: 2-3 sentences on how to convince them, true to their `regles`)
- Create: `src/pages/personnages/index.astro` (three groups: Banquiers, Investisseurs, Avocats; portrait, name, role), `src/pages/personnages/[id].astro`, `tests/site/personnages.test.js`

**Interfaces:**
- Consumes: `PERSONNAGES`, `parSorte(sorte)`, the portraits in `public/portraits/<id>.svg`.
- Produces: `/personnages/<id>/` for the 15 characters (the judge has no page).

- [ ] **Step 1:** Test:
  - every one of the 15 has a page with its portrait `img` (non-empty `alt`), name in `h1`, role, character, description, and a « Comment le convaincre » section holding `conseil`;
  - the véreux characters carry a visible warning;
  - `/personnages/` links to all 15;
  - `conseil` is non-empty for each.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Write `conseil` texts and the pages. Each page links to `/jouer` and to the guide that matches its kind (`pret-ou-levee-de-fonds` for banquiers and investisseurs, `prud-hommes` / `concurrence-deloyale` for avocats).
- [ ] **Step 4:** Run `npm test` → green (game tests included, since `personnages.js` changed).
- [ ] **Step 5:** Commit `feat(site): fiches personnages`.

### Task 7: Home page

**Files:**
- Modify: `src/pages/index.astro`
- Create: `tests/site/accueil.test.js`

- [ ] **Step 1:** Test:
  - `h1` « 50 000 € en poche. Jusqu'où irez-vous ? »;
  - a single primary button to `/jouer` (« Lancer une partie »);
  - a secondary link to `/guides`;
  - the three most recent guides by `date`, with links;
  - a characters strip linking to `/personnages`;
  - no `adsbygoogle`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Build the page on the validated mockup (`.superpowers/brainstorm/415-1796724671/content/vue-ensemble.html`, section 1): left-aligned hero text with the game preview card on the right (static markup in style C, labelled « Aperçu d'une partie »), then the latest guides, then a row of six portraits. The hero stacks on phone.
- [ ] **Step 4:** Run → green.
- [ ] **Step 5:** Commit `feat(site): page d'accueil`.

### Task 8: Info and legal pages, sitemap, robots, final checks

**Files:**
- Create: `src/pages/a-propos.astro`, `contact.astro`, `mentions-legales.astro`, `confidentialite.astro`, `cookies.astro`, `404.astro`, `src/pages/robots.txt.js`, `tests/site/legal.test.js`, `tests/site/liens.test.js`
- Modify: `astro.config.mjs` (`@astrojs/sitemap` integration, excluding `/404`), `package.json`

**Content rules:**
- **Mentions légales:** the LCEN (loi n°2004-575, art. 1-1 in its current version; check it on Légifrance first) fields for an individual publisher, plus the host. The publisher fields and the email stay `À COMPLÉTER`. The host is `À COMPLÉTER (chantier 3)`.
- **Confidentialité:**
  - what the site stores: the game save in `localStorage`, on the device only, never sent;
  - the host's technical logs;
  - from chantier 3, Google AdSense: cookies used by Google and its partners, a link to Google's page on how it uses data, and to Ads Settings;
  - the rights of the person (RGPD), and the right to complain to the CNIL.
  Check the AdSense required disclosures on support.google.com and the CNIL pages first.
- **Cookies:** today, no cookie, and `localStorage` holds only the save the player asked for. Check on cnil.fr whether that storage is exempt from consent before writing it. Ads cookies only after consent through Google's certified banner (chantier 3).
- **Contact:** the email address `À COMPLÉTER`, no form.
- **À propos:** what the game is, who it is for, that the law in the game is simplified and the guides are general information. The author is named only if the owner gives the name.

- [ ] **Step 1:** Tests:
  - each page exists on the layout with `h1` and description;
  - `mentions-legales` contains `À COMPLÉTER` and the word « hébergeur »;
  - `confidentialite` mentions `localStorage` and « CNIL »;
  - `dist/sitemap-index.xml` exists and lists `https://ma-boite.example/guides/fixer-son-prix/`;
  - `dist/robots.txt` points to the sitemap;
  - `liens.test.js`: every internal `href`/`src` in `dist/**/*.html` resolves to a built file, and no built HTML contains an absolute `http` URL except those starting with `Astro.site` or listed sources (official sites, Google).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Research, then write the pages, sitemap and robots.
- [ ] **Step 4:** Run `npm test` and `npm run build` → green.
- [ ] **Step 5:** Run the anti-vibecode scanner (`node <scratchpad>/scan.mjs C:/Users/eliev/ma-boite`): target is sign 27 only (known false positive). Check the visual signs by eye.
- [ ] **Step 6:** In the browser pane (dev server), check home, a guide, a character page, mentions légales and `/jouer` at 375 px and at desktop width: no horizontal overflow, text ≥ 14 px, links work.
- [ ] **Step 7:** Commit `feat(site): pages légales, plan du site et vérifications`.
