import { setSeed } from '../src/game/hasard.js';
import { initPartie } from '../src/game/moteur/partie.js';
import { PERSONNAGES } from '../src/game/donnees/personnages.js';
import { confiance, ajusterConfiance, estFache } from '../src/game/moteur/relations.js';

function partie() { setSeed(1); return initPartie('ecommerce', 'Test', 'standard', 'normal'); }

test('confiance initiale : 50, et 70 pour les véreux', () => {
  const s = partie();
  expect(confiance(s, 'mollet')).toBe(50);
  expect(confiance(s, 'lazare')).toBe(70);
  expect(confiance(s, 'kessel')).toBe(70);
});

test('la confiance est bornée et rend le personnage fâché sous 20', () => {
  const s = partie();
  expect(ajusterConfiance(s, 'mollet', -80, 'x')).toBe(0);
  expect(estFache(s, 'mollet')).toBe(true);
  expect(ajusterConfiance(s, 'benali', 500, 'x')).toBe(100);
  expect(s.journal_relations.length).toBe(2);
});

test('16 personnages, ids uniques, aucune vraie enseigne', () => {
  expect(PERSONNAGES.length).toBe(16);
  expect(new Set(PERSONNAGES.map(p => p.id)).size).toBe(16);
  for (const p of PERSONNAGES)
    expect(p.nom + ' ' + p.role).not.toMatch(/BNP|Société Générale|Crédit Agricole|Bpifrance|LCL/i);
});

test('initPartie prépare relations, scandales et fautes', () => {
  const s = partie();
  expect(s.relations).toEqual({});
  expect(s.scandales).toBe(0);
  expect(s.fautes).toEqual({});
});
