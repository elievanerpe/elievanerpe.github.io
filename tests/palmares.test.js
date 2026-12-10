// @vitest-environment jsdom
// Palmarès : records et succès gardés d'une partie à l'autre dans le navigateur.
import { SUCCES, succesObtenus, enregistrerFin, lirePalmares, texteDePartage } from '../src/game/palmares.js';

const finie = (extra = {}) => ({
  secteur: 'ecommerce', difficulte_id: 'normal', tour: 21, duree_max: 20, part_detenue: 100,
  prets: [], prets_contractes: 0, investisseurs: [], rachats: [], pays_ouverts: {}, proces: [],
  nom: 'Nova', fin: { gagne: true, score: 400000, raison: '' }, ...extra,
});

beforeEach(() => localStorage.clear());

test('les succès ont un identifiant et un nom uniques', () => {
  expect(new Set(SUCCES.map(x => x.id)).size).toBe(SUCCES.length);
  expect(SUCCES.length).toBeGreaterThanOrEqual(8);
  for (const x of SUCCES) expect(x.nom.length).toBeGreaterThan(3);
});

test('une partie gagnée sans prêt ni investisseur débloque les bons succès', () => {
  const ids = succesObtenus(finie());
  expect(ids).toEqual(expect.arrayContaining(['premiere_partie', 'jusqu_au_bout', 'sans_banquier', 'cent_pour_cent']));
  expect(ids).not.toContain('tribunal');
  expect(ids).not.toContain('millionnaire');
});

test('une faillite ne compte que comme partie terminée', () => {
  expect(succesObtenus(finie({ fin: { gagne: false, raison: 'Faillite' } }))).toEqual(['premiere_partie']);
});

test('procès gagné, rachat, international, difficulté et million', () => {
  const ids = succesObtenus(finie({
    proces: [{ verdict: { gagne: true } }], rachats: [{}], pays_ouverts: { de: {} },
    difficulte_id: 'difficile', fin: { gagne: true, score: 1200000 },
  }));
  expect(ids).toEqual(expect.arrayContaining(['tribunal', 'racheteur', 'international', 'dur_a_cuire', 'millionnaire']));
});

test('enregistrer une fin garde le record, compte les parties et ne compte pas deux fois', () => {
  const s = finie();
  const r1 = enregistrerFin(s);
  expect(r1.nouveauRecord).toBe(true);
  expect(r1.nouveauxSucces).toContain('premiere_partie');
  expect(enregistrerFin(s).nouveauxSucces).toEqual([]);
  expect(lirePalmares().parties).toBe(1);

  const r2 = enregistrerFin(finie({ fin: { gagne: true, score: 100000 } }));
  expect(r2.nouveauRecord).toBe(false);
  expect(r2.nouveauxSucces).not.toContain('premiere_partie');
  const p = lirePalmares();
  expect(p.parties).toBe(2);
  expect(p.meilleur_score).toBe(400000);
  expect(p.succes).toContain('sans_banquier');
});

test('un palmarès abîmé dans le navigateur repart de zéro', () => {
  localStorage.setItem('ma-boite-palmares', '{pas du json');
  expect(lirePalmares()).toEqual({ parties: 0, meilleur_score: 0, succes: [] });
});

test('le texte de partage donne le score, le secteur et le lien du jeu', () => {
  const t = texteDePartage(finie(), 'https://exemple.fr/jouer');
  expect(t).toMatch(/400\s000 €/);
  expect(t).toContain('https://exemple.fr/jouer');
  expect(texteDePartage(finie({ tour: 9, fin: { gagne: false } }), 'https://exemple.fr/jouer')).toMatch(/8 trimestres/);
});
