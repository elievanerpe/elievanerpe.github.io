import { lireHtml, SITE } from './dist.js';

const hrefs = (doc, sel) => [...doc.querySelectorAll(`${sel} a`)].map(a => a.getAttribute('href'));

test("l'accueil utilise le gabarit commun", () => {
  const doc = lireHtml('/');
  expect(doc.documentElement.lang).toBe('fr');
  expect(doc.title.trim()).not.toBe('');
  const desc = doc.querySelector('meta[name=description]').content;
  expect(desc.length).toBeGreaterThan(20);
  expect(desc.length).toBeLessThanOrEqual(160);
  expect(doc.querySelector('link[rel=canonical]').href.startsWith(`${SITE}/`)).toBe(true);
  expect(doc.querySelector('meta[property="og:image"]').content.startsWith(`${SITE}/og/`)).toBe(true);
  expect(hrefs(doc, 'header')).toEqual(expect.arrayContaining(['/guides', '/personnages', '/a-propos', '/jouer']));
  expect(hrefs(doc, 'footer')).toEqual(expect.arrayContaining(['/mentions-legales', '/confidentialite', '/cookies', '/contact']));
});

test('la page Jouer garde le jeu, renvoie à l accueil et n a pas de pub', () => {
  const doc = lireHtml('/jouer');
  expect(doc.querySelector('#main')).not.toBeNull();
  expect(doc.querySelector('script[type=module]')).not.toBeNull();
  expect([...doc.querySelectorAll('a')].some(a => a.getAttribute('href') === '/')).toBe(true);
  expect(doc.documentElement.outerHTML).not.toMatch(/adsbygoogle/);
});
