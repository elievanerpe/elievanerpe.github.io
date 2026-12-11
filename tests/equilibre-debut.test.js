// Un nouveau joueur qui garde les réglages de départ ne doit pas couler à coup sûr.
import { setSeed } from '../src/game/hasard.js';
import { initPartie, jouerTour, repondreDilemme } from '../src/game/moteur/partie.js';
import { ignorerAlerte } from '../src/game/moteur/proces.js';

const SECTEURS = ['ecommerce', 'appli', 'food', 'mode'];

function partiePassive(secteur, seed) {
  setSeed(seed);
  const s = initPartie(secteur, 'X', 'standard', 'normal');
  let garde = 0;
  while (!s.fin && garde++ < 30) {
    if (s.dilemme_actif) repondreDilemme(s, 0);
    for (const a of [...(s.alertes || [])]) ignorerAlerte(s, a.id);
    jouerTour(s);
  }
  return s;
}

test('avec les réglages de départ, la boîte tient la première année dans chaque secteur', () => {
  for (const secteur of SECTEURS) {
    let tenu = 0;
    for (let seed = 1; seed <= 10; seed++) if (partiePassive(secteur, seed).historique.length >= 4) tenu++;
    expect(tenu, secteur).toBe(10);
  }
});

test('sans rien changer, on fait faillite moins d\'une fois sur trois', () => {
  let faillites = 0, total = 0;
  for (const secteur of SECTEURS) for (let seed = 1; seed <= 10; seed++) {
    total++;
    if (!partiePassive(secteur, seed).fin.gagne) faillites++;
  }
  expect(faillites / total).toBeLessThan(1 / 3);
});

test('le premier chapitre de l\'histoire se réussit avec les réglages de départ', () => {
  let reussi = 0;
  for (const secteur of SECTEURS) for (let seed = 1; seed <= 5; seed++) if (partiePassive(secteur, seed).histoire.reussis.includes(0)) reussi++;
  expect(reussi).toBeGreaterThanOrEqual(18);
});
