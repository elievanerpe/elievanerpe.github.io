import { setSeed } from '../src/game/hasard.js';
import { initPartie } from '../src/game/moteur/partie.js';
import { offreLevee, signerLeveeAvec, tickInvestisseurs, vetoStahl, accepterOffreOrsini, multiplicateurDemande } from '../src/game/moteur/levees.js';
import { proposerRachat } from '../src/game/moteur/rachats.js';

function partie() {
  setSeed(1);
  return initPartie('ecommerce', 'Test', 'standard', 'normal');
}
const present = (s, id) => s.investisseurs.some(i => i.investisseurId === id);

test('dumas refuse au-delà de sa part maximale', () => {
  const s = partie();
  expect(offreLevee(s, 'dumas', 20).refus).toBeTruthy();
  expect(offreLevee(s, 'dumas', 10).ok).toBe(true);
});

test('dumas : +8 de qualité à la signature, +1 par trimestre', () => {
  const s = partie();
  const q = s.qualite;
  expect(signerLeveeAvec(s, 'dumas', 10).ok).toBe(true);
  expect(s.qualite).toBe(q + 8);
  tickInvestisseurs(s, []);
  expect(s.qualite).toBe(q + 9);
  expect(s.part_detenue).toBe(90);
});

test('haddad reprend 5 parts si la part de marché ne progresse pas en 8 trimestres', () => {
  const s = partie();
  signerLeveeAvec(s, 'haddad', 20);
  expect(s.part_detenue).toBe(80);
  for (let i = 0; i < 8; i++) {
    s.historique.push({ pdm: 0.01, ca: 0, benefice: 0 });
    tickInvestisseurs(s, []);
  }
  expect(s.part_detenue).toBe(75);
  expect(s.investisseurs.find(i => i.investisseurId === 'haddad').part).toBe(25);
  tickInvestisseurs(s, []);
  expect(s.part_detenue).toBe(75);
});

test('stahl : veto parfois, pas toujours', () => {
  const s = partie();
  expect(vetoStahl(s, 'baisse_prix')).toBe(false); // absente du capital
  signerLeveeAvec(s, 'stahl', 30);
  const r = Array.from({ length: 20 }, () => vetoStahl(s, 'rachat'));
  expect(r).toContain(true);
  expect(r).toContain(false);
});

test('stahl : un veto bloque un rachat', () => {
  const s = partie();
  signerLeveeAvec(s, 'stahl', 30);
  s.tresorerie = 1e9;
  const id = Object.keys(s.concurrents)[0];
  const msgs = Array.from({ length: 10 }, () => { s.concurrents[id].alive = true; return proposerRachat(s, id).raison || ''; });
  expect(msgs.some(m => /Victoria Stahl/.test(m))).toBe(true);
});

test('diallo se retire après un scandale', () => {
  const s = partie();
  signerLeveeAvec(s, 'diallo', 20);
  s.notoriete = 10000;
  tickInvestisseurs(s, []);
  expect(present(s, 'diallo')).toBe(true);
  s.scandales++;
  tickInvestisseurs(s, []);
  expect(present(s, 'diallo')).toBe(false);
  expect(s.notoriete).toBe(6000);
});

test('orsini : demande ×1,08 puis offre de rachat après 8 trimestres', () => {
  const s = partie();
  expect(multiplicateurDemande(s)).toBe(1);
  signerLeveeAvec(s, 'orsini', 20);
  expect(multiplicateurDemande(s)).toBeCloseTo(1.08);
  for (let i = 0; i < 7; i++) { s.tour++; tickInvestisseurs(s, []); }
  expect(s.offre_orsini).toBeFalsy();
  s.tour++; tickInvestisseurs(s, []);
  expect(s.offre_orsini.score).toBeGreaterThan(0);
  accepterOffreOrsini(s);
  expect(s.fin.gagne).toBe(true);
  expect(s.fin.score).toBe(s.offre_orsini.score);
});

test('kessel : une enquête gèle la moitié des fonds et ouvre un procès', () => {
  const s = partie();
  expect(offreLevee(s, 'kessel', 20).pre_money).toBeGreaterThan(offreLevee(s, 'haddad', 20).pre_money);
  signerLeveeAvec(s, 'kessel', 20);
  const montant = s.investisseurs[0].montant;
  s.tresorerie = 1e6;
  let i = 0;
  while (!(s.proces_a_ouvrir || []).length && i < 200) { tickInvestisseurs(s, []); i++; }
  expect(s.proces_a_ouvrir).toContain('enquete_kessel');
  expect(s.tresorerie).toBeCloseTo(1e6 - montant * 0.5, 5);
  expect(s.scandales).toBe(1);
  tickInvestisseurs(s, []);
  expect(s.proces_a_ouvrir).toHaveLength(1);
});
