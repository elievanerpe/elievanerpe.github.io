// La publicité : absente tant qu'aucun identifiant AdSense n'est réglé,
// présente seulement sur l'accueil et les guides quand il l'est.
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { lireHtml, fichiers, cheminFichier } from './dist.js';
import { lirePub, ligneAdsTxt } from '../../src/lib/pub.js';
import { REGLAGES } from '../../reglages.mjs';

const ID = 'ca-pub-1234567890123456';
const AUTRE = join(process.cwd(), 'dist-pub');
const html = (dossier, page) => readFileSync(join(dossier, page.replace(/^\//, ''), page.endsWith('.txt') ? '' : 'index.html'), 'utf8');

test('le domaine du site vient du fichier de réglages', () => {
  expect(REGLAGES.domaine).toMatch(/^https:\/\//);
  const doc = lireHtml('/');
  expect(doc.querySelector('link[rel=canonical]').href.startsWith(REGLAGES.domaine)).toBe(true);
});

test('un identifiant AdSense mal écrit est ignoré', () => {
  expect(lirePub(ID)).toBe(ID);
  expect(lirePub(' ca-pub-1234567890123456 ')).toBe(ID);
  for (const faux of ['', 'pub-1234567890123456', 'ca-pub-123', 'ca-pub-12345678901234567', 'x']) expect(lirePub(faux)).toBe('');
  expect(ligneAdsTxt(ID)).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
});

describe('sans identifiant AdSense', () => {
  test('aucune page ne charge de publicité', () => {
    for (const f of fichiers().filter(f => f.endsWith('.html'))) {
      expect(readFileSync(cheminFichier(f), 'utf8'), f).not.toContain('adsbygoogle');
    }
  });
  test('ads.txt existe mais ne déclare aucun vendeur', () => {
    const txt = readFileSync(cheminFichier('ads.txt'), 'utf8');
    expect(txt).not.toMatch(/pub-\d/);
  });
  test("la confidentialité dit que le site n'affiche pas encore de publicité", () => {
    expect(lireHtml('/confidentialite').body.textContent).toMatch(/pas encore de publicité/);
  });
});

describe('avec un identifiant AdSense', () => {
  beforeAll(() => {
    execSync(`npx astro build --outDir dist-pub`, { stdio: 'pipe', env: { ...process.env, MB_ADSENSE: ID } });
  }, 240000);

  test("le script AdSense est sur l'accueil et les guides, et nulle part ailleurs", () => {
    const avec = ['/', '/guides', '/guides/fixer-son-prix'];
    const sans = ['/jouer', '/personnages', '/contact', '/confidentialite', '/cookies', '/mentions-legales', '/a-propos'];
    for (const p of avec) expect(html(AUTRE, p), p).toContain(`adsbygoogle.js?client=${ID}`);
    for (const p of sans) expect(html(AUTRE, p), p).not.toContain('adsbygoogle');
  });

  test('ads.txt déclare Google comme vendeur direct', () => {
    expect(readFileSync(join(AUTRE, 'ads.txt'), 'utf8')).toContain('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
  });

  test('confidentialité et cookies décrivent la publicité active et comment changer son choix', () => {
    const conf = html(AUTRE, '/confidentialite');
    expect(conf).not.toMatch(/pas encore de publicité/);
    expect(conf).toContain('policies.google.com/technologies/partner-sites');
    const cookies = html(AUTRE, '/cookies');
    expect(cookies).toMatch(/Paramètres de confidentialité et de cookies|Privacy and cookie settings/);
    expect(cookies).not.toMatch(/Plus tard : la publicité/);
  });

  afterAll(() => { if (existsSync(AUTRE)) execSync(process.platform === 'win32' ? `rmdir /s /q "${AUTRE}"` : `rm -rf "${AUTRE}"`); });
});
