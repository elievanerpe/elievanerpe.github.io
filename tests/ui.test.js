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
