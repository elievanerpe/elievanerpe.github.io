// @vitest-environment jsdom
import { setSeed, random } from '../src/game/hasard.js';
import { initPartie, jouerTour, dilemmeActif, repondreDilemme } from '../src/game/moteur/partie.js';
import { alertesConcurrence, envoyerMiseEnDemeure, assigner, ignorerAlerte, choisirAvocat, tickProces,
         attaquerConcurrent, motifsAttaque, probaGagner, evenementsJudiciaires } from '../src/game/moteur/proces.js';
import { TYPES_PROCES, typeProces } from '../src/game/donnees/proces.js';

function partie(seed = 1) {
  setSeed(seed);
  const s = initPartie('ecommerce', 'Test', 'standard', 'normal');
  s.tresorerie = 500000;
  return s;
}
const copieur = (s) => Object.entries(s.concurrents).find(([, c]) => c.type === 'copieur');
function rendreCopie(s) {
  const [, c] = copieur(s);
  c.prix = s.decisions.prix; c.prix_facteur = s.decisions.prix / 50; c.qualite = s.qualite;
}
const tour = (s) => { while (dilemmeActif(s)) repondreDilemme(s, 0); jouerTour(s); };

test('une mise en demeure qui marche fait vraiment reculer le copieur pendant un an', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = partie(seed);
    rendreCopie(s);
    const a = alertesConcurrence(s).find(x => x.type === 'copie');
    if (!envoyerMiseEnDemeure(s, a.id).succes) continue;
    const [, c] = copieur(s);
    for (let t = 0; t < 3; t++) {
      tour(s);
      expect(Math.abs(c.prix - s.decisions.prix) / s.decisions.prix).toBeGreaterThan(0.05);
      expect((s.alertes || []).filter(x => x.type === 'copie')).toHaveLength(0);
    }
    return;
  }
  throw new Error('aucune mise en demeure réussie en 40 essais');
});

test('gagner un procès contre le copieur l’empêche de recopier pendant un an', () => {
  const s = partie(2);
  rendreCopie(s);
  const a = alertesConcurrence(s).find(x => x.type === 'copie');
  const p = assigner(s, a.id);
  choisirAvocat(s, p.id, 'avocat_star');
  p.duree = 1;
  const log = [];
  // force la victoire
  p.preuves = 10;
  tickProces(s, log);
  expect(p.verdict.gagne).toBe(true);
  const [, c] = copieur(s);
  expect(c.mise_en_demeure).toBeGreaterThanOrEqual(4);
});

test('une alerte ignorée ne revient pas avant 4 trimestres', () => {
  const s = partie(3);
  const casseur = Object.values(s.concurrents).find(c => c.type === 'casseur');
  casseur.prix_facteur = 0.5;
  const nb = () => alertesConcurrence(s).filter(x => x.type === 'prix_predateurs').length;
  const a = alertesConcurrence(s).find(x => x.type === 'prix_predateurs');
  ignorerAlerte(s, a.id);
  for (let t = 1; t <= 3; t++) { s.tour++; expect(nb()).toBe(0); }
  s.tour++;
  expect(nb()).toBe(1);
});

test('on peut attaquer un concurrent sans alerte, avec moins de chances', () => {
  const s = partie(4);
  const [cid] = Object.entries(s.concurrents).find(([, c]) => c.alive);
  const motifs = motifsAttaque(s, cid);
  expect(motifs.map(m => m.typeId).sort()).toEqual(['contrefacon', 'denigrement', 'prix_predateurs']);
  const p = attaquerConcurrent(s, cid, 'denigrement');
  expect(p.statut).toBe('choix_avocat');
  expect(p.concurrentId).toBe(cid);
  expect(p.preuves).toBeLessThan(typeProces('denigrement').preuves);
  expect(attaquerConcurrent(s, cid, 'denigrement')).toBeNull(); // pas deux fois le même procès
});

test('quatre nouvelles affaires, chacune avec son droit et une source Légifrance', () => {
  for (const id of ['client_impaye', 'fournisseur_retard', 'marque_proche', 'rupture_brutale']) {
    const t = typeProces(id);
    expect(t, id).toBeTruthy();
    expect(t.droit.length).toBeGreaterThan(80);
    expect(t.source).toMatch(/^https:\/\/www\.legifrance\.gouv\.fr\//);
  }
});

test('un client impayé : la mise en demeure qui marche fait rentrer la facture', () => {
  const s = partie(5);
  s.alertes = [{ id: 'impaye-x', type: 'impaye', tour: s.tour, ctx: { montant: 12000 } }];
  let gagne = false;
  for (let i = 0; i < 30 && !gagne; i++) {
    s.alertes = [{ id: 'impaye-' + i, type: 'impaye', tour: s.tour, ctx: { montant: 12000 } }];
    const avant = s.tresorerie;
    const r = envoyerMiseEnDemeure(s, 'impaye-' + i);
    if (r.succes) { expect(s.tresorerie - avant).toBe(12000 - 800); gagne = true; }
  }
  expect(gagne).toBe(true);
  s.alertes = [{ id: 'impaye-z', type: 'impaye', tour: s.tour, ctx: { montant: 9000 } }];
  const p = assigner(s, 'impaye-z');
  expect(p.typeId).toBe('client_impaye');
  expect(p.ctx.montant).toBe(9000);
});

test('sur 30 parties, les affaires sont variées et la copie ne domine plus', () => {
  const compte = {};
  for (let seed = 1; seed <= 30; seed++) {
    const s = partie(seed);
    for (let t = 0; t < 16 && !s.fin; t++) {
      tour(s);
      // l'attaque écrite du chapitre 3 de l'histoire n'est pas tirée au hasard : on ne la compte pas
      for (const a of [...(s.alertes || [])]) { if (a.id.endsWith('-histoire')) { ignorerAlerte(s, a.id); continue; } compte['alerte ' + a.type] = (compte['alerte ' + a.type] || 0) + 1; ignorerAlerte(s, a.id); }
    }
    for (const p of s.proces || []) compte['procès ' + p.typeId] = (compte['procès ' + p.typeId] || 0) + 1;
  }
  const total = Object.values(compte).reduce((a, b) => a + b, 0);
  expect(Object.keys(compte).length).toBeGreaterThanOrEqual(6);
  expect((compte['alerte copie'] || 0) / total).toBeLessThan(0.4);
  expect(evenementsJudiciaires).toBeTypeOf('function');
});
