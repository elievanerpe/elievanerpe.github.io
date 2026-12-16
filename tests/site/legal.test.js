import { readFileSync } from 'node:fs';
import { cheminFichier, existe, lireHtml, SITE } from './dist.js';

const PAGES = ['a-propos', 'contact', 'mentions-legales', 'confidentialite', 'cookies'];

test.each(PAGES)('la page %s existe sur le gabarit', (p) => {
  const doc = lireHtml(`/${p}/`);
  expect(doc.querySelector('h1').textContent.trim().length).toBeGreaterThan(3);
  expect(doc.querySelector('meta[name=description]').content.length).toBeGreaterThan(20);
  expect(doc.querySelector('footer')).not.toBeNull();
  expect(doc.body.textContent).not.toMatch(/—/);
});

test("les mentions légales donnent l'éditeur, le directeur de la publication et l'hébergeur", () => {
  const doc = lireHtml('/mentions-legales/');
  const t = doc.body.textContent.replace(/\s+/g, ' ');
  expect(t).not.toMatch(/À COMPLÉTER/);
  expect(t).toMatch(/Nom et prénom : Elie Van Erpe/);
  expect(t).toMatch(/Adresse : 3 rue Charles Baudelaire, 75012 Paris/);
  expect(t).toMatch(/Téléphone : 07 69 83 66 87/);
  expect(doc.querySelector('a[href="mailto:elie.vanerpe@gmail.com"]')).not.toBeNull();
  expect(t).toMatch(/[Dd]irecteur de la publication Elie Van Erpe/);
  expect(t).toMatch(/GitHub, Inc\./);
  expect(t).toMatch(/88 Colin P\. Kelly Jr\. St\., San Francisco, CA 94107, États-Unis/);
});

test('la confidentialité parle de la sauvegarde, de Google et de la CNIL', () => {
  const t = lireHtml('/confidentialite/').body.textContent;
  expect(t).toMatch(/localStorage/);
  expect(t).toMatch(/CNIL/);
  expect(t).toMatch(/Google/);
});

test('le contact ne contient aucun formulaire', () => {
  const doc = lireHtml('/contact/');
  expect(doc.querySelector('form')).toBeNull();
  expect(doc.body.textContent).not.toMatch(/À COMPLÉTER/);
  expect(doc.querySelector('a[href="mailto:elie.vanerpe@gmail.com"]')).not.toBeNull();
});

test('une page 404 existe', () => {
  expect(existe('/404.html')).toBe(true);
});

test('le plan du site et robots.txt', () => {
  expect(existe('/sitemap-index.xml')).toBe(true);
  const plan = readFileSync(cheminFichier('/sitemap-0.xml'), 'utf8');
  expect(plan).toContain(`${SITE}/guides/fixer-son-prix/`);
  expect(plan).toContain(`${SITE}/personnages/mollet/`);
  expect(plan).not.toContain('404');
  const robots = readFileSync(cheminFichier('/robots.txt'), 'utf8');
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
});
