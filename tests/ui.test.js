// @vitest-environment jsdom
import { setSeed } from '../src/game/hasard.js';

// jsdom n'exécute pas les onclick inline avec le MB du test : on les rejoue ici.
const cliquer = (el) => new Function('MB', el.getAttribute('onclick'))(window.MB);

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
});

test('démarrer une partie affiche la trésorerie', () => {
  setSeed(3);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  expect(document.getElementById('main').textContent).toContain('Trésorerie');
});

test('valider un trimestre passe au tour 2 et le bilan affiche le bénéfice net', () => {
  window.MB.valider();
  expect(window.MB.etat().tour).toBe(2);
  window.MB.onglet('bilan');
  expect(document.getElementById('main').textContent).toContain('Bénéfice net');
});

test("l'onglet Argent montre 5 banquiers, et Tony Lazare quand la trésorerie est presque vide", () => {
  window.MB.etat().tresorerie = 50000;
  window.MB.onglet('argent');
  const main = document.getElementById('main');
  expect(main.querySelectorAll('.perso[data-sorte="banquier"]').length).toBe(5);
  window.MB.etat().tresorerie = 10000;
  window.MB.onglet('argent');
  expect(main.querySelectorAll('.perso[data-sorte="banquier"]').length).toBe(6);
  expect(main.textContent).toContain('Tony Lazare');
});

test('négocier chez Gérard Mollet ouvre une bulle et trois choix, accepter signe le prêt', () => {
  window.MB.etat().tresorerie = 50000;
  window.MB.onglet('argent');
  const main = document.getElementById('main');
  cliquer(main.querySelector('.perso[data-id="mollet"] .negocier'));
  expect(main.querySelector('.bulle').textContent.length).toBeGreaterThan(10);
  const choix = main.querySelectorAll('.choix');
  expect(choix.length).toBe(3);
  const avant = window.MB.etat().prets.length;
  cliquer(choix[0]);
  expect(window.MB.etat().prets.length).toBe(avant + 1);
  expect(main.querySelector('.bulle')).toBeNull();
});

test('une offre refusée affiche son motif', () => {
  window.MB.majDemande('mollet', 'montant', 200000);
  expect(document.querySelector('.perso[data-id="mollet"] .refus').textContent).toContain('prête entre');
});

test('négocier une levée avec Claire Dumas', () => {
  const main = document.getElementById('main');
  cliquer(main.querySelector('.perso[data-id="dumas"] .negocier'));
  cliquer(main.querySelectorAll('.choix')[0]);
  expect(window.MB.etat().investisseurs.some(i => i.investisseurId === 'dumas')).toBe(true);
});

test('le badge de l onglet Tribunal compte les procès non clos (sans alerte en attente)', async () => {
  const { declencherProces } = await import('../src/game/moteur/proces.js');
  const s = window.MB.etat();
  s.proces = [];
  s.alertes = [];
  declencherProces(s, 'prudhommes');
  declencherProces(s, 'pub_trompeuse');
  window.MB.onglet('tribunal');
  expect(document.querySelector('.tab[data-onglet="tribunal"] .badge').textContent).toBe('2');
});

test('un procès en attente propose 3 avocats avec leurs frais', () => {
  const main = document.getElementById('main');
  const carte = main.querySelector('.proces');
  expect(carte.querySelectorAll('.avocat').length).toBe(3);
  expect(carte.textContent).toMatch(/12\s000\s€/);
  cliquer(carte.querySelector('.avocat[data-id="avocat_cabinet"] button'));
  expect(window.MB.etat().proces[0].avocatId).toBe('avocat_cabinet');
});

test('un verdict affiche l encart « Le droit, en bref »', async () => {
  const { TYPES_PROCES } = await import('../src/game/donnees/proces.js');
  const p = window.MB.etat().proces[0];
  p.statut = 'verdict'; p.verdict = { gagne: false, montant: -18000 }; p.tour_verdict = window.MB.etat().tour;
  window.MB.onglet('tribunal');
  const enc = document.querySelector('.proces .encart-droit');
  expect(enc.textContent).toContain(TYPES_PROCES.find(t => t.id === p.typeId).droit.slice(0, 40));
  expect(document.querySelector('.proces').textContent).toContain('Faire appel');
});

test('une alerte de concurrence propose trois choix', () => {
  const s = window.MB.etat();
  const cid = Object.keys(s.concurrents)[0];
  s.alertes = [{ id: 'denigrement-x', type: 'denigrement', concurrentId: cid, tour: s.tour }];
  window.MB.onglet('tribunal');
  const a = document.querySelector('.alerte');
  expect(a.querySelectorAll('button').length).toBe(3);
  cliquer(a.querySelectorAll('button')[2]);
  expect(window.MB.etat().alertes).toHaveLength(0);
});
