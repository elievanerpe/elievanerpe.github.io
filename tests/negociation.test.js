// @vitest-environment jsdom
import { setSeed } from '../src/game/hasard.js';
import { initPartie } from '../src/game/moteur/partie.js';
import { ouvrirNegociation, repondreNegociation, probaContre } from '../src/game/moteur/negociation.js';
import { ajusterConfiance, confiance } from '../src/game/moteur/relations.js';
import { sauver, charger } from '../src/game/sauvegarde.js';

beforeEach(() => localStorage.clear());

function partie() {
  setSeed(3);
  const s = initPartie('ecommerce', 'Test', 'standard', 'normal');
  s.tresorerie = 100000;
  return s;
}

test('ouvrir donne une réplique, trois options et une offre', () => {
  const s = partie();
  const n = ouvrirNegociation(s, 'mollet', { montant: 20000, duree: 8 });
  expect(n.replique).toBeTruthy();
  expect(n.options.map(o => o.id)).toEqual(['accepter', 'contre', 'partir']);
  expect(n.offre.taux).toBeGreaterThan(0);
  expect(s.negociation.etape).toBe('ouverte');
});

test('accepter signe l offre affichée', () => {
  const s = partie();
  const n = ouvrirNegociation(s, 'mollet', { montant: 20000, duree: 8 });
  const r = repondreNegociation(s, 'accepter');
  expect(r.signe).toBe(true);
  expect(s.prets[0].taux).toBeCloseTo(n.offre.taux, 10);
  expect(s.negociation).toBeNull();
});

test('partir ne signe rien', () => {
  const s = partie();
  ouvrirNegociation(s, 'dumas', { pourcent: 10 });
  expect(repondreNegociation(s, 'partir').signe).toBe(false);
  expect(s.investisseurs).toHaveLength(0);
  expect(s.negociation).toBeNull();
});

test('avec benali, contre-proposer réussit toujours, avec un demi-ajustement', () => {
  for (let i = 0; i < 5; i++) {
    const s = partie();
    ajusterConfiance(s, 'benali', -25, 'test');
    const n = ouvrirNegociation(s, 'benali', { montant: 20000, duree: 8 });
    const r = repondreNegociation(s, 'contre');
    expect(r.signe).toBe(true);
    expect(s.prets[0].taux).toBeCloseTo(n.offre.taux - 0.0015, 10);
  }
});

test('la probabilité de contre est bornée à 0,05 avec une confiance nulle', () => {
  const s = partie();
  ajusterConfiance(s, 'mollet', -100, 'test');
  expect(probaContre(s, 'mollet')).toBe(0.05);
  ajusterConfiance(s, 'mollet', 200, 'test');
  expect(probaContre(s, 'mollet')).toBe(0.7);
});

test('un échec coûte 5 de confiance et laisse l offre ; castelnau met fin à la discussion', () => {
  const s = partie();
  ajusterConfiance(s, 'mollet', -25, 'test'); // confiance 25 : p = 0.05, un échec ne le fâche pas
  s.tresorerie = 300000;
  let r, essais = 0;
  do { ouvrirNegociation(s, 'mollet', { montant: 20000, duree: 8 }); r = repondreNegociation(s, 'contre'); essais++; }
  while (r.signe && essais < 50);
  expect(r.signe).toBe(false);
  expect(s.negociation.etape).toBe('ouverte');
  expect(confiance(s, 'mollet')).toBe(20);
  expect(repondreNegociation(s, 'accepter').signe).toBe(true);

  ajusterConfiance(s, 'castelnau', -30, 'test');
  essais = 0;
  do { ouvrirNegociation(s, 'castelnau', { montant: 150000, duree: 8 }); r = repondreNegociation(s, 'contre'); essais++; }
  while (r.signe && essais < 50);
  expect(r.signe).toBe(false);
  expect(s.negociation).toBeNull();
});

test('investisseur : une contre-proposition réussie augmente le montant', () => {
  const s = partie();
  ajusterConfiance(s, 'dumas', 50, 'test');
  s.historique.push({ benefice: 10000, pdm: 0.1, ca: 1 });
  let r, n, essais = 0;
  do {
    s.investisseurs = []; s.part_detenue = 100;
    n = ouvrirNegociation(s, 'dumas', { pourcent: 10 });
    r = repondreNegociation(s, 'contre');
    essais++;
  } while (!r.signe && essais < 50);
  expect(s.investisseurs[0].montant).toBeGreaterThan(n.offre.montant);
});

test('Review Focus 1 : une négociation survit à un rechargement', () => {
  const s = partie();
  ouvrirNegociation(s, 'mollet', { montant: 20000, duree: 8 });
  sauver(s);
  const s2 = charger();
  const r = repondreNegociation(s2, 'accepter');
  expect(r.signe).toBe(true);
  expect(s2.prets).toHaveLength(1);
});
