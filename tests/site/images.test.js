import { readFileSync } from 'node:fs';
import { cheminFichier, existe, fichiers, lireHtml, SITE } from './dist.js';

function taillePng(chemin) {
  const b = readFileSync(cheminFichier(chemin));
  expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return { largeur: b.readUInt32BE(16), hauteur: b.readUInt32BE(20) };
}

test("l'image de partage de l'accueil fait 1200 × 630", () => {
  expect(taillePng('/og/accueil.png')).toEqual({ largeur: 1200, hauteur: 630 });
});

test("l'icône pour téléphone fait 180 × 180", () => {
  expect(taillePng('/apple-touch-icon.png')).toEqual({ largeur: 180, hauteur: 180 });
});

test("chaque page annonce une image de partage qui existe", () => {
  const pages = fichiers().filter(f => f.endsWith('.html') && f !== '404.html' && !f.startsWith('jouer'));
  expect(pages.length).toBeGreaterThan(0);
  for (const f of pages) {
    const img = lireHtml(f).querySelector('meta[property="og:image"]').content;
    expect(img.startsWith(`${SITE}/og/`)).toBe(true);
    expect(existe(img.slice(SITE.length)), `${f} → ${img}`).toBe(true);
  }
}, 20000); // lit toutes les pages : plus lent quand les autres tests tournent en même temps
