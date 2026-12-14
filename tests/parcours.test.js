// @vitest-environment jsdom
// Le trimestre guidé : 6 écrans, une décision à la fois, et la vue complète en option.
import { setSeed } from '../src/game/hasard.js';

const cliquer = (el) => new Function('MB', el.getAttribute('onclick'))(window.MB);
const main = () => document.getElementById('main');
const ecran = () => main().querySelector('.parcours');
const suivant = () => main().querySelector('.parcours-suivant');

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
});

beforeEach(() => {
  setSeed(11);
  window.MB.vue('guide');
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
});

test('une partie commence sur le premier des 6 écrans, en mode guidé', () => {
  expect(ecran()).not.toBeNull();
  expect(main().querySelector('.grid-plateau')).toBeNull();
  expect(ecran().textContent).toContain('Étape 1 sur 6');
  expect(ecran().querySelectorAll('.parcours-points li').length).toBe(6);
  expect(ecran().textContent).toContain('Trésorerie');
});

test('Suivant mène écran par écran jusqu\'au récap, sans rien toucher', () => {
  const titres = [];
  for (let i = 0; i < 5; i++) { cliquer(suivant()); titres.push(ecran().querySelector('h2').textContent); }
  expect(ecran().textContent).toContain('Étape 6 sur 6');
  expect(titres.join(' | ')).toMatch(/Prix.*Pub.*Équipe.*Produit.*Récap/);
  expect(suivant()).toBeNull();
  window.MB.etapeSuivante();
  expect(ecran().textContent).toContain('Étape 6 sur 6');
});

test('Retour revient d\'un écran, et ne va pas avant le premier', () => {
  window.MB.etapeSuivante();
  window.MB.etapeSuivante();
  cliquer(main().querySelector('.parcours-retour'));
  expect(ecran().textContent).toContain('Étape 2 sur 6');
  window.MB.etapePrecedente();
  window.MB.etapePrecedente();
  expect(ecran().textContent).toContain('Étape 1 sur 6');
});

test('« Comme le trimestre dernier » saute au récap', () => {
  cliquer(main().querySelector('.parcours-comme-avant'));
  expect(ecran().textContent).toContain('Étape 6 sur 6');
});

test('l\'écran Prix a le réglage du prix et explique l\'effet en une phrase', () => {
  window.MB.allerEtape(1);
  expect(ecran().querySelector('#i-prix')).not.toBeNull();
  expect(ecran().textContent).toContain('Moins cher');
  const prix = ecran().querySelector('#i-prix');
  prix.value = String(+prix.value + 5);
  prix.dispatchEvent(new Event('input'));
  expect(window.MB.etat().decisions.prix).toBe(+prix.value);
});

test('l\'écran Pub a un budget total, et la répartition par canal est rangée dans Réglages avancés', () => {
  window.MB.allerEtape(2);
  expect(ecran().querySelector('#i-pub-total')).not.toBeNull();
  const avance = ecran().querySelector('details');
  expect(avance.querySelector('summary').textContent).toContain('Réglages avancés');
  expect(avance.querySelectorAll('.pub-slider').length).toBe(4);
});

test('l\'écran Équipe a + et − pour les 4 métiers, et embaucher garde le même écran', () => {
  window.MB.allerEtape(3);
  expect(ecran().querySelectorAll('[data-emb]').length).toBe(8);
  ecran().querySelector('[data-emb="tech"][data-val="1"]').onclick();
  expect(window.MB.etat().decisions.embauche.tech).toBe(1);
  expect(ecran().textContent).toContain('Étape 4 sur 6');
});

test('l\'écran Produit a le budget de qualité', () => {
  window.MB.allerEtape(4);
  expect(ecran().querySelector('#i-inv')).not.toBeNull();
});

test('le récap montre les choix et la prévision, et valide le trimestre', () => {
  window.MB.allerEtape(5);
  expect(ecran().querySelector('.preview-box')).not.toBeNull();
  expect(ecran().textContent).toContain('Prix');
  cliquer(ecran().querySelector('.parcours-valider'));
  expect(window.MB.etat().tour).toBe(2);
  expect(ecran().textContent).toContain('Étape 1 sur 6');
});

test('chaque écran montre la trésorerie prévue en fin de trimestre et un conseil', () => {
  for (let i = 0; i < 6; i++) {
    window.MB.allerEtape(i);
    expect(ecran().querySelector('#tresorerie-prevue')).not.toBeNull();
    expect(ecran().querySelector('.parcours-conseil').textContent.length).toBeGreaterThan(20);
  }
});

test('un dilemme en attente se répond sur le premier écran avant d\'avancer', () => {
  const s = window.MB.etat();
  s.dilemme_actif = 'deal_influenceur';
  window.MB.allerEtape(0);
  expect(ecran().querySelector('.dilemme')).not.toBeNull();
  expect(suivant().disabled).toBe(true);
  expect(main().querySelector('.parcours-comme-avant').disabled).toBe(true);
  window.MB.etapeSuivante();
  expect(ecran().textContent).toContain('Étape 1 sur 6');
  window.MB.repondreDilemme(0);
  expect(suivant().disabled).toBe(false);
});

test('« Besoin d\'argent ? » apparaît seulement quand la trésorerie baisse', () => {
  expect(ecran().querySelector('.parcours-argent')).toBeNull();
  window.MB.etat().tresorerie = 12000;
  window.MB.allerEtape(0);
  const encart = ecran().querySelector('.parcours-argent');
  expect(encart.textContent).toContain("Besoin d'argent ?");
  cliquer(encart.querySelector('button'));
  expect(main().querySelectorAll('.perso[data-sorte="banquier"]').length).toBeGreaterThan(0);
});

test('une affaire en attente est rappelée sur le premier écran, avec le chemin du Tribunal', () => {
  expect(ecran().querySelector('.parcours-tribunal')).toBeNull();
  const s = window.MB.etat();
  s.alertes = [{ id: 'impaye-1', type: 'impaye', tour: s.tour, ctx: { montant: 5000 } }];
  window.MB.allerEtape(0);
  expect(ecran().querySelector('.parcours-tribunal')).not.toBeNull();
  expect(main().querySelector('.tab[data-onglet="tribunal"] .badge').textContent).toBe('1');
});

test('Vue complète rend le plateau, et le choix est gardé sur l\'appareil', () => {
  cliquer(main().querySelector('[data-vue="complete"]'));
  expect(main().querySelector('.grid-plateau')).not.toBeNull();
  expect(localStorage.getItem('ma-boite-vue')).toBe('complete');
  cliquer(main().querySelector('[data-vue="guide"]'));
  expect(ecran()).not.toBeNull();
  expect(localStorage.getItem('ma-boite-vue')).toBe('guide');
});

test('le mode guidé revient au premier écran au trimestre suivant et à chaque nouvelle partie', () => {
  window.MB.allerEtape(3);
  window.MB.valider();
  expect(ecran().textContent).toContain('Étape 1 sur 6');
  window.MB.allerEtape(4);
  window.MB.demarrer('food', 'Autre', 'standard', 'normal');
  expect(ecran().textContent).toContain('Étape 1 sur 6');
});

test('en mode guidé, les écrans remplacent les 4 gestes : la mentore lit l\'intro du chapitre', async () => {
  const { CHAPITRES } = await import('../src/game/donnees/histoire.js');
  expect(main().querySelector('.mentore-etapes')).toBeNull();
  expect(main().querySelector('.aide-debut')).toBeNull();
  expect(main().querySelector('.histoire .mentore-texte').textContent).toBe(CHAPITRES[0].intro);
});
