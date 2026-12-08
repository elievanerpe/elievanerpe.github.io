// Corrections issues de la relecture finale : un test par défaut trouvé.
import { setSeed } from '../src/game/hasard.js';
import { CONFIG } from '../src/game/donnees/config.js';
import { initPartie, jouerTour, repondreDilemme, previewTour } from '../src/game/moteur/partie.js';
import { signerPretAvec, tickPrets } from '../src/game/moteur/prets.js';
import { declencherProces, choisirAvocat, tickProces, proposerAmiable, faireAppel, ouvrirEnAttente,
         alertesConcurrence, envoyerMiseEnDemeure } from '../src/game/moteur/proces.js';
import { typeProces } from '../src/game/donnees/proces.js';

function partie(seed = 1) {
  setSeed(seed);
  const s = initPartie('ecommerce', 'Test', 'standard', 'normal');
  s.tresorerie = 500000;
  return s;
}
const rechargement = (s) => JSON.parse(JSON.stringify(s));

test('C1 : chaque dilemme reste répondable après un rechargement', () => {
  for (const dil of CONFIG.DILEMMES) {
    for (let i = 0; i < dil.choix.length; i++) {
      const s = partie();
      jouerTour(s);
      s.dilemme_actif = dil.id;
      const s2 = rechargement(s);
      expect(() => repondreDilemme(s2, i)).not.toThrow();
      expect(s2.dilemme_actif).toBeNull();
    }
  }
});

test('I1 : deux impayés chez Lazare donnent deux procès, chacun sur son prêt', () => {
  const s = partie();
  s.tresorerie = 10000;
  expect(signerPretAvec(s, 'lazare', 10000, 4).ok).toBe(true);
  s.tresorerie = 0; // Lazare ne se montre qu'aux caisses presque vides
  expect(signerPretAvec(s, 'lazare', 20000, 4).ok).toBe(true);
  s.tresorerie = 0;
  for (let i = 0; i < 4; i++) tickPrets(s, [], 0);
  ouvrirEnAttente(s, []);
  const [a, b] = s.proces;
  expect(a.ctx.du).toBe(15000);
  expect(b.ctx.du).toBe(30000);
  s.tresorerie = 500000;
  choisirAvocat(s, a.id, 'avocat_jeune');
  a.duree = 1;
  b.duree = 3;
  tickProces(s, []);
  expect(s.prets.filter(p => p.banquierId === 'lazare')).toHaveLength(1);
  expect(s.prets[0].du).toBe(30000);
});

test('I2 : un accord refusé ne peut pas être retenté le même trimestre', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'prudhommes');
    choisirAvocat(s, p.id, 'avocat_jeune');
    const r = proposerAmiable(s, p.id);
    if (r.accepte) continue;
    const r2 = proposerAmiable(s, p.id);
    expect(r2.accepte).toBe(false);
    expect(r2.raison).toBeTruthy();
    s.tour++;
    expect(proposerAmiable(s, p.id).raison).toBeFalsy();
    return;
  }
  throw new Error('aucun refus');
});

test('I3 : pas d accord à l amiable pendant l appel', () => {
  for (let seed = 1; seed < 50; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'pub_trompeuse');
    choisirAvocat(s, p.id, 'avocat_jeune');
    p.duree = 1;
    tickProces(s, []);
    if (p.verdict.gagne) continue;
    faireAppel(s, p.id);
    const avant = s.tresorerie;
    const r = proposerAmiable(s, p.id);
    expect(r.accepte).toBe(false);
    expect(s.tresorerie).toBe(avant);
    return;
  }
});

test('I4 : previewTour ne remet pas à zéro les licenciements du dilemme', () => {
  const s = partie();
  s.licencies_dilemme = 3;
  previewTour(s);
  expect(s.licencies_dilemme).toBe(3);
});

test('I5 : appel, mise en demeure et accord sont refusés sans trésorerie suffisante', () => {
  for (let seed = 1; seed < 50; seed++) {
    const s = partie(seed);
    const p = declencherProces(s, 'pub_trompeuse');
    choisirAvocat(s, p.id, 'avocat_jeune');
    s.tresorerie = 100;
    const am = proposerAmiable(s, p.id);
    expect(am.accepte).toBe(false);
    expect(am.raison).toMatch(/Trésorerie insuffisante/);
    s.tresorerie = 500000;
    p.duree = 1;
    tickProces(s, []);
    if (p.verdict.gagne) continue;
    s.tresorerie = 1000;
    expect(faireAppel(s, p.id).raison).toMatch(/Trésorerie insuffisante/);
    expect(s.tresorerie).toBe(1000);
    const cop = Object.values(s.concurrents).find(c => c.type === 'copieur');
    cop.prix = s.decisions.prix; cop.qualite = s.qualite;
    const a = alertesConcurrence(s).find(x => x.type === 'copie');
    s.tresorerie = 500;
    expect(envoyerMiseEnDemeure(s, a.id).raison).toMatch(/Trésorerie insuffisante/);
    expect(s.tresorerie).toBe(500);
    expect(s.alertes.some(x => x.id === a.id)).toBe(true);
    return;
  }
});

test('textes juridiques corrigés', () => {
  expect(typeProces('concurrence_deloyale_abusive').droit).not.toMatch(/doit prouver une faute, un préjudice et le lien/);
  expect(typeProces('pub_trompeuse').droit).toMatch(/dommages et intérêts/);
  expect(typeProces('class_action_us').droit).not.toMatch(/menée par des associations agréées/);
});

test('laisser partir un talent qui démissionne n ouvre pas de procès pour licenciement', () => {
  const s = partie();
  s.dilemme_actif = 'chasse_tete';
  repondreDilemme(s, 1);
  for (let i = 0; i < 10; i++) { s.tresorerie = 500000; s.dilemme_actif = null; jouerTour(s); }
  expect(s.proces.filter(p => p.typeId === 'prudhommes')).toHaveLength(0);
});
