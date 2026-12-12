// @vitest-environment jsdom
// Défi du jour : la même partie de départ pour tout le monde, un meilleur score par jour.
import { setSeed, random } from '../src/game/hasard.js';
import { CONFIG } from '../src/game/donnees/config.js';
import { jouerTour } from '../src/game/moteur/partie.js';
import { sauver, charger } from '../src/game/sauvegarde.js';
import { texteDePartage } from '../src/game/palmares.js';
import { defiDuJour, libelleDate, lancerDefi, lireDefi, enregistrerDefi } from '../src/game/defi.js';

const JOUR = new Date(2026, 11, 12, 15, 30);
const LENDEMAIN = new Date(2026, 11, 13, 9, 0);

beforeEach(() => localStorage.clear());

test('le défi dépend seulement de la date du jour', () => {
  const a = defiDuJour(JOUR);
  const b = defiDuJour(new Date(2026, 11, 12, 23, 59));
  expect(a).toEqual(b);
  expect(a.date).toBe('2026-12-12');
  expect(Object.keys(CONFIG.SECTEURS)).toContain(a.secteur);
  expect(a.duree).toBe('sprint');
  expect(a.difficulte).toBe('normal');
  expect(defiDuJour(LENDEMAIN).graine).not.toBe(a.graine);
});

test("le module léger de l'accueil tire le même défi que le jeu, sans le moteur", async () => {
  const leger = await import('../src/game/defi-jour.js');
  const ids = Object.keys(CONFIG.SECTEURS);
  for (const d of [JOUR, LENDEMAIN, new Date(2027, 0, 1)]) {
    expect(leger.tirerDefi(d, ids)).toEqual(defiDuJour(d));
  }
  const { readFileSync } = await import('node:fs');
  const source = readFileSync('src/game/defi-jour.js', 'utf8');
  expect(source).not.toMatch(/^import /m);
});

test('la date du défi se lit en français', () => {
  expect(libelleDate('2026-12-12')).toBe('12 décembre');
  expect(libelleDate('2027-01-01')).toBe('1er janvier');
});

test('deux joueurs qui lancent le défi du même jour ont la même partie', () => {
  const s1 = lancerDefi('Nova', JOUR);
  setSeed(123456);
  const s2 = lancerDefi('Nova', JOUR);
  expect(s2).toEqual(s1);
  // mêmes décisions par défaut des deux côtés : mêmes trois trimestres
  const t1 = lancerDefi('Nova', JOUR); for (let i = 0; i < 3; i++) jouerTour(t1);
  const t2 = lancerDefi('Nova', JOUR); for (let i = 0; i < 3; i++) jouerTour(t2);
  expect(t2.tresorerie).toBe(t1.tresorerie);
  expect(t2.historique).toEqual(t1.historique);
});

test('une partie du défi est marquée et sans histoire', () => {
  const s = lancerDefi('Nova', JOUR);
  const d = defiDuJour(JOUR);
  expect(s.defi).toBe('2026-12-12');
  expect(s.secteur).toBe(d.secteur);
  expect(s.duree_id).toBe('sprint');
  expect(s.histoire.actif).toBe(false);
});

test('recharger une partie ne change pas le hasard à venir', () => {
  setSeed(5);
  const s = lancerDefi('Nova', JOUR);
  sauver(s);
  const attendu = random();
  setSeed(999);
  charger();
  expect(random()).toBe(attendu);
});

test('le meilleur score du jour est gardé, une partie ne compte qu\'une fois', () => {
  const fin = (score) => ({ defi: '2026-12-12', fin: { gagne: true, score } });
  const a = fin(300000);
  expect(enregistrerDefi(a).nouveauRecord).toBe(true);
  enregistrerDefi(a);
  expect(lireDefi(JOUR)).toEqual({ date: '2026-12-12', meilleur: 300000, essais: 1 });
  const b = fin(200000);
  expect(enregistrerDefi(b).nouveauRecord).toBe(false);
  expect(lireDefi(JOUR)).toEqual({ date: '2026-12-12', meilleur: 300000, essais: 2 });
  enregistrerDefi({ defi: '2026-12-12', fin: { gagne: false } });
  expect(lireDefi(JOUR).essais).toBe(3);
});

test('le lendemain, le compteur repart de zéro', () => {
  enregistrerDefi({ defi: '2026-12-12', fin: { gagne: true, score: 300000 } });
  expect(lireDefi(LENDEMAIN)).toEqual({ date: '2026-12-13', meilleur: 0, essais: 0 });
  enregistrerDefi({ defi: '2026-12-13', fin: { gagne: true, score: 1000 } });
  expect(lireDefi(LENDEMAIN)).toEqual({ date: '2026-12-13', meilleur: 1000, essais: 1 });
});

test('le texte de partage parle du défi du jour', () => {
  const s = { secteur: 'appli', tour: 13, defi: '2026-12-12', fin: { gagne: true, score: 450000 } };
  const t = texteDePartage(s, 'https://exemple.fr/jouer');
  expect(t).toContain('défi du 12 décembre');
  expect(t).toMatch(/450\s000 €/);
  expect(t).toContain('https://exemple.fr/jouer');
});
