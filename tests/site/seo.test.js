// Données structurées (JSON-LD) et partage de la page Jouer.
import { lireHtml, existe, SITE } from './dist.js';

const jsonLd = (doc) => [...doc.querySelectorAll('script[type="application/ld+json"]')]
  .flatMap(s => { const j = JSON.parse(s.textContent); return j['@graph'] || [j]; });
const NOM = 'Ma Boîte - Le jeu';
const deType = (doc, type) => jsonLd(doc).find(o => o['@type'] === type);

test("l'accueil décrit le site et le jeu pour Google", () => {
  const doc = lireHtml('/');
  expect(deType(doc, 'WebSite')).toMatchObject({ name: NOM, alternateName: 'Ma Boîte', url: `${SITE}/`, inLanguage: 'fr' });
  const jeu = deType(doc, 'VideoGame');
  expect(jeu).toMatchObject({ name: NOM, url: `${SITE}/jouer`, isAccessibleForFree: true });
  expect(jeu.offers).toMatchObject({ price: '0', priceCurrency: 'EUR' });
});

test('un guide est un article avec son fil d\'Ariane', () => {
  const doc = lireHtml('/guides/fixer-son-prix/');
  const art = deType(doc, 'Article');
  expect(art.headline).toBe(doc.querySelector('h1').textContent.trim());
  expect(art.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(art.image).toBe(`${SITE}/og/guides/fixer-son-prix.png`);
  expect(art.inLanguage).toBe('fr');
  const fil = deType(doc, 'BreadcrumbList');
  expect(fil.itemListElement.map(e => e.name)).toEqual(['Accueil', 'Guides', art.headline]);
  expect(fil.itemListElement.map(e => e.position)).toEqual([1, 2, 3]);
});

test('le fil d\'Ariane est aussi visible sur la page', () => {
  const nav = lireHtml('/guides/fixer-son-prix/').querySelector('nav.fil');
  expect([...nav.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['/', '/guides']);
});

test('la page Jouer a une adresse canonique et un aperçu de partage', () => {
  const doc = lireHtml('/jouer');
  expect(doc.querySelector('link[rel=canonical]').href).toBe(`${SITE}/jouer`);
  expect(doc.querySelector('meta[property="og:title"]').content).toBeTruthy();
  expect(doc.querySelector('meta[property="og:image"]').content).toBe(`${SITE}/og/jouer.png`);
  expect(doc.querySelector('meta[name="twitter:card"]').content).toBe('summary_large_image');
  expect(existe('/og/jouer.png')).toBe(true);
});

test("l'accueil porte la balise de vérification Google Search Console", () => {
  const meta = lireHtml('/').querySelector('meta[name="google-site-verification"]');
  expect(meta.getAttribute('content')).toBe('WzDAVUiW-05uJnpD4oL1ua4dbZf8oPxDgMguYczxHag');
});

test("le site s'appelle « Ma Boîte - Le jeu » partout où Google et les partages le lisent", () => {
  for (const page of ['/', '/jouer', '/guides/fixer-son-prix/', '/a-propos']) {
    const doc = lireHtml(page);
    expect(doc.querySelector('meta[property="og:site_name"]').content).toBe(NOM);
    expect(doc.title).toContain(NOM);
  }
  expect(lireHtml('/').querySelector('.site-entete .logo').textContent.trim()).toBe(NOM);
});

test("le site vit à l'adresse maboite-game.fr", () => {
  expect(SITE).toBe('https://maboite-game.fr');
  expect(lireHtml('/').querySelector('link[rel=canonical]').href).toBe('https://maboite-game.fr/');
});
