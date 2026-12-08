// @vitest-environment jsdom
import { setSeed } from '../src/game/hasard.js';
import { initPartie, jouerTour, repondreDilemme } from '../src/game/moteur/partie.js';
import { declencherProces, choisirAvocat, tickProces, probaGagner, proposerAmiable, faireAppel,
         alertesConcurrence, envoyerMiseEnDemeure, assigner, ignorerAlerte } from '../src/game/moteur/proces.js';
import { TYPES_PROCES } from '../src/game/donnees/proces.js';
import { sauver, charger } from '../src/game/sauvegarde.js';

beforeEach(() => localStorage.clear());

function partie(seed = 1) {
  setSeed(seed);
  const s = initPartie('ecommerce', 'Test', 'standard', 'normal');
  s.tresorerie = 500000;
  return s;
}

test('chaque type a un texte de droit et une source officielle', () => {
  for (const t of TYPES_PROCES) {
    expect(t.droit.length).toBeGreaterThan(40);
    expect(t.source).toMatch(/^https:\/\/www\.(legifrance\.gouv\.fr|service-public\.fr|economie\.gouv\.fr|justice\.gouv\.fr)\//);
  }
});

test('un procès passe de choix_avocat à en_cours puis à verdict', () => {
  const s = partie();
  const p = declencherProces(s, 'prudhommes');
  expect(p.statut).toBe('choix_avocat');
  expect(choisirAvocat(s, p.id, 'avocat_cabinet').ok).toBe(true);
  expect(p.statut).toBe('en_cours');
  for (let i = 0; i < p.duree; i++) tickProces(s, []);
  expect(p.statut).toBe('verdict');
  expect(typeof p.verdict.gagne).toBe('boolean');
});

test('la star coûte 12 000 € par trimestre', () => {
  const s = partie();
  const p = declencherProces(s, 'pub_trompeuse');
  choisirAvocat(s, p.id, 'avocat_star');
  p.duree = 5;
  const avant = s.tresorerie;
  tickProces(s, []);
  expect(avant - s.tresorerie).toBe(12000);
});

test('probaGagner suit la formule', () => {
  const s = partie();
  const p = declencherProces(s, 'pub_trompeuse');
  choisirAvocat(s, p.id, 'avocat_cabinet');
  expect(probaGagner(s, p)).toBeCloseTo(0.45 + 0.15 - 0.6 * 0.25, 10);
  p.preuves = -1; p.avocatId = 'avocat_jeune';
  expect(probaGagner(s, p)).toBeCloseTo(0.2, 10);
  p.preuves = 1; p.avocatId = 'avocat_star';
  expect(probaGagner(s, p)).toBe(0.95);
});

test('un procès abusif contre un joueur honnête est gagné au moins 8 fois sur 10', () => {
  let gagnes = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'concurrence_deloyale_abusive');
    choisirAvocat(s, p.id, 'avocat_jeune');
    for (let i = 0; i < p.duree; i++) tickProces(s, []);
    if (p.verdict.gagne) gagnes++;
  }
  expect(gagnes).toBeGreaterThanOrEqual(160);
});

test('gagner un procès abusif rembourse la moitié des frais d avocat', () => {
  for (let seed = 1; seed < 50; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'concurrence_deloyale_abusive');
    choisirAvocat(s, p.id, 'avocat_cabinet');
    p.duree = 2;
    const avant = s.tresorerie;
    tickProces(s, []); tickProces(s, []);
    if (p.verdict.gagne) {
      expect(avant - s.tresorerie).toBe(8000 - 4000);
      expect(p.verdict.montant).toBe(4000);
      return;
    }
  }
  throw new Error('aucune victoire');
});

test('perdre un procès contre le joueur : sanction, notoriété et scandale', () => {
  for (let seed = 1; seed < 50; seed++) {
    const s = partie(seed);
    s.notoriete = 10000;
    const p = declencherProces(s, 'pub_trompeuse');
    choisirAvocat(s, p.id, 'avocat_jeune');
    p.duree = 1;
    tickProces(s, []);
    if (!p.verdict.gagne) {
      expect(-p.verdict.montant).toBeGreaterThanOrEqual(10000);
      expect(s.notoriete).toBe(7000);
      expect(s.scandales).toBe(1);
      return;
    }
  }
  throw new Error('aucune défaite');
});

test('le greenwashing entraîne un seul procès pub_trompeuse', () => {
  const s = partie(5);
  s.dilemme_actif = 'greenwash';
  repondreDilemme(s, 0);
  expect(s.fautes.greenwash).toBe(true);
  for (let i = 0; i < 40 && !s.fin; i++) { s.tresorerie = 500000; s.dilemme_actif = null; jouerTour(s); }
  expect(s.proces.filter(p => p.typeId === 'pub_trompeuse')).toHaveLength(1);
});

test('Review Focus 3 : deux procès ouverts avancent chacun d un trimestre', () => {
  const s = partie();
  const a = declencherProces(s, 'prudhommes');
  const b = declencherProces(s, 'produit_defectueux');
  choisirAvocat(s, a.id, 'avocat_jeune');
  choisirAvocat(s, b.id, 'avocat_jeune');
  a.duree = b.duree = 5;
  tickProces(s, []);
  expect(a.ecoule).toBe(1);
  expect(b.ecoule).toBe(1);
  expect(s.proces.filter(p => p.statut === 'en_cours')).toHaveLength(2);
});

test('Review Focus 2 : des frais qui vident la trésorerie donnent une fin, sans NaN', () => {
  const s = partie();
  const p = declencherProces(s, 'pub_trompeuse');
  choisirAvocat(s, p.id, 'avocat_star');
  p.duree = 5;
  s.tresorerie = 3000;
  s.equipe.tech = 20;
  jouerTour(s);
  expect(Number.isNaN(s.tresorerie)).toBe(false);
  expect(s.fin && s.fin.gagne).toBe(false);
});

test('Review Focus 1 : un procès en choix_avocat survit au rechargement', () => {
  const s = partie();
  const p = declencherProces(s, 'prudhommes');
  sauver(s);
  const s2 = charger();
  expect(choisirAvocat(s2, p.id, 'avocat_cabinet').ok).toBe(true);
  expect(s2.proces[0].statut).toBe('en_cours');
});

test('sans choix, la jeune avocate est désignée au trimestre suivant', () => {
  const s = partie();
  const p = declencherProces(s, 'prudhommes');
  tickProces(s, []);
  expect(p.avocatId).toBe('avocat_jeune');
  expect(p.statut).toBe('en_cours');
});

test('accord amiable : 60 % du milieu de la sanction', () => {
  for (let seed = 1; seed < 30; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'prudhommes');
    choisirAvocat(s, p.id, 'avocat_jeune');
    const avant = s.tresorerie;
    const r = proposerAmiable(s, p.id);
    expect(r.cout).toBe(0.6 * 17500);
    if (r.accepte) {
      expect(avant - s.tresorerie).toBe(10500);
      expect(p.statut).toBe('clos');
      return;
    }
  }
  throw new Error('jamais accepté');
});

test('appel : une seule fois, 6 000 €, 2 trimestres', () => {
  for (let seed = 1; seed < 50; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'pub_trompeuse');
    choisirAvocat(s, p.id, 'avocat_jeune');
    p.duree = 1;
    tickProces(s, []);
    if (p.verdict.gagne) continue;
    const avant = s.tresorerie;
    expect(faireAppel(s, p.id).ok).toBe(true);
    expect(avant - s.tresorerie).toBe(6000);
    expect(p.statut).toBe('appel');
    tickProces(s, []); tickProces(s, []);
    expect(p.statut).toBe('verdict');
    expect(faireAppel(s, p.id).ok).toBe(false);
    return;
  }
});

test('alertes : copie, mise en demeure et assignation', () => {
  const s = partie();
  const cop = Object.values(s.concurrents).find(c => c.type === 'copieur');
  cop.prix = s.decisions.prix * 1.02;
  cop.qualite = s.qualite;
  const alertes = alertesConcurrence(s);
  const a = alertes.find(x => x.type === 'copie');
  expect(a).toBeTruthy();
  expect(alertesConcurrence(s).filter(x => x.type === 'copie')).toHaveLength(1);
  const avant = s.tresorerie;
  const r = envoyerMiseEnDemeure(s, a.id);
  expect(avant - s.tresorerie).toBe(800);
  if (r.succes) expect(cop.mise_en_demeure).toBe(4);
  const s2 = partie();
  const c2 = Object.values(s2.concurrents).find(c => c.type === 'casseur');
  c2.prix_facteur = 0.5;
  const a2 = alertesConcurrence(s2).find(x => x.type === 'prix_predateurs');
  const p = assigner(s2, a2.id);
  expect(p.typeId).toBe('prix_predateurs');
  expect(p.statut).toBe('choix_avocat');
  expect(s2.alertes.find(x => x.id === a2.id)).toBeUndefined();
  const a3 = alertesConcurrence(s2).find(x => x.type === 'copie');
  if (a3) { ignorerAlerte(s2, a3.id); expect(s2.alertes.find(x => x.id === a3.id)).toBeUndefined(); }
});

test('un procès ouvert à la fin de la partie n empêche pas l écran de fin', () => {
  const s = partie();
  const p = declencherProces(s, 'prudhommes');
  choisirAvocat(s, p.id, 'avocat_jeune');
  p.duree = 10;
  s.tour = s.duree_max;
  jouerTour(s);
  expect(s.fin).toBeTruthy();
});
