import { setSeed } from '../src/game/hasard.js';
import { initPartie, jouerTour } from '../src/game/moteur/partie.js';
import { banquiersVisibles, offrePret, signerPretAvec, tickPrets, dette_totale } from '../src/game/moteur/prets.js';
import { ajusterConfiance, confiance } from '../src/game/moteur/relations.js';

function partie() {
  setSeed(1);
  return initPartie('ecommerce', 'Test', 'standard', 'normal');
}

test('mollet refuse un montant hors de sa plage', () => {
  const s = partie();
  expect(offrePret(s, 'mollet', 200000, 8).refus).toBeTruthy();
});

test('mollet refuse au-delà de 1,5 fois, benali accepte', () => {
  const s = partie();
  s.tresorerie = 30000;
  s.prets.push({ id: 1, banquierId: 'benali', capital_initial: 60000, capital_restant: 60000, taux: 0.02, mensualite: 8000, trimestres_restants: 8, duree_init: 8, impayes: 0 });
  expect(offrePret(s, 'mollet', 20000, 8).refus).toBeTruthy();
  expect(offrePret(s, 'benali', 20000, 8).ok).toBe(true);
});

test('le taux de mollet est plus bas que celui de benali', () => {
  const s = partie();
  expect(offrePret(s, 'mollet', 20000, 8).taux).toBeLessThan(offrePret(s, 'benali', 20000, 8).taux);
});

test('castelnau exige le capital quand la trésorerie passe sous le seuil', () => {
  const s = partie();
  s.tresorerie = 200000;
  expect(signerPretAvec(s, 'castelnau', 100000, 8).ok).toBe(true);
  s.tresorerie = 10000;
  tickPrets(s, [], 0);
  const p = s.prets.find(x => x.banquierId === 'castelnau');
  expect(p.exige).toBe(true);
  expect(s.impayes_cumules).toBe(1);
  expect(confiance(s, 'castelnau')).toBe(30);
});

test('castelnau payé si la trésorerie le permet', () => {
  const s = partie();
  s.tresorerie = 200000;
  signerPretAvec(s, 'castelnau', 100000, 8);
  s.tresorerie = 15000 + 200000; // au-dessus du seuil : remboursement normal
  tickPrets(s, [], 0);
  expect(s.impayes_cumules || 0).toBe(0);
  expect(confiance(s, 'castelnau')).toBe(53);
});

test('moreau prête à 0 % et pénalise sans embauche après 4 trimestres', () => {
  const s = partie();
  s.tresorerie = 100000;
  expect(offrePret(s, 'moreau', 40000, 8).taux).toBe(0);
  signerPretAvec(s, 'moreau', 40000, 8);
  const p = s.prets.find(x => x.banquierId === 'moreau');
  for (let i = 0; i < 3; i++) tickPrets(s, [], 0);
  const avant = s.tresorerie;
  tickPrets(s, [], 0);
  expect(avant - s.tresorerie).toBeCloseTo(5000 + 5000, 0); // pénalité + échéance
  expect(p.taux).toBeGreaterThan(0);
});

test('moreau ne pénalise pas si on a embauché', () => {
  const s = partie();
  s.tresorerie = 100000;
  signerPretAvec(s, 'moreau', 40000, 8);
  s.equipe.tech += 2;
  for (let i = 0; i < 4; i++) tickPrets(s, [], 0);
  expect(s.prets.find(x => x.banquierId === 'moreau').taux).toBe(0);
});

test('valdez prend 12,5 % du chiffre d affaires et se clôt à 1,6 fois', () => {
  const s = partie();
  s.tresorerie = 100000;
  signerPretAvec(s, 'valdez', 20000, 8);
  const avant = s.tresorerie;
  tickPrets(s, [], 50000);
  expect(avant - s.tresorerie).toBeCloseTo(6250, 5);
  for (let i = 0; i < 20; i++) tickPrets(s, [], 50000);
  expect(s.prets.find(x => x.banquierId === 'valdez')).toBeUndefined();
});

test('lazare n apparait que si la trésorerie est presque vide', () => {
  const s = partie();
  s.tresorerie = 50000;
  expect(banquiersVisibles(s)).not.toContain('lazare');
  s.tresorerie = 10000;
  expect(banquiersVisibles(s)).toContain('lazare');
  expect(banquiersVisibles(s)).toHaveLength(6);
});

test('lazare impayé : scandale et procès', () => {
  const s = partie();
  s.tresorerie = 10000;
  s.notoriete = 10000;
  expect(signerPretAvec(s, 'lazare', 20000, 4).ok).toBe(true);
  s.tresorerie = 1000;
  for (let i = 0; i < 4; i++) tickPrets(s, [], 0);
  expect(s.notoriete).toBe(2000);
  expect(s.proces_a_ouvrir.map(x => x.typeId || x)).toContain('recouvrement_lazare');
  expect(s.scandales).toBe(1);
  // l'impayé ne se répète pas
  tickPrets(s, [], 0);
  expect(s.scandales).toBe(1);
  expect(dette_totale(s)).toBe(30000);
});

test('lazare payé : 1,5 fois le montant en une fois', () => {
  const s = partie();
  s.tresorerie = 10000;
  signerPretAvec(s, 'lazare', 20000, 4);
  s.tresorerie = 100000;
  for (let i = 0; i < 3; i++) tickPrets(s, [], 0);
  expect(s.tresorerie).toBe(100000);
  tickPrets(s, [], 0);
  expect(s.tresorerie).toBe(70000);
  expect(s.prets).toHaveLength(0);
});

test('Review Focus 2 : échéance de lazare en fin de partie, pas de NaN', () => {
  const s = partie();
  s.tresorerie = 10000;
  signerPretAvec(s, 'lazare', 20000, 4);
  s.prets[0].trimestres_restants = 1;
  s.tresorerie = 2000;
  s.equipe.tech = 30; // charges lourdes : la trésorerie finit négative
  jouerTour(s);
  expect(s.scandales).toBe(1);
  expect(Number.isNaN(s.tresorerie)).toBe(false);
  expect(Number.isNaN(s.notoriete)).toBe(false);
  expect(s.fin && s.fin.gagne).toBe(false);
});

test('Review Focus 4 : tous les banquiers honnêtes fâchés refusent avec un motif', () => {
  const s = partie();
  for (const id of ['mollet', 'benali', 'castelnau', 'moreau', 'valdez']) ajusterConfiance(s, id, -50, 'test');
  for (const [id, m] of [['mollet', 20000], ['benali', 20000], ['castelnau', 150000], ['moreau', 20000], ['valdez', 30000]]) {
    const o = offrePret(s, id, m, 8);
    expect(o.ok).toBe(false);
    expect(o.refus).toMatch(/ne veut plus travailler avec vous/);
  }
});
