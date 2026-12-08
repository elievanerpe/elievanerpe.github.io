// @vitest-environment jsdom
import { setSeed } from '../src/game/hasard.js';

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

test('le formulaire de prêt se met à jour et signe un prêt', () => {
  window.MB.ouvrirFormPret();
  window.MB.majFormPret('montant', 40000);
  window.MB.signerPret();
  expect(window.MB.etat().prets.length).toBe(1);
});
