// @vitest-environment jsdom
// Au premier trimestre, un encadré explique quoi faire ; il se ferme et ne revient pas.
import { setSeed } from '../src/game/hasard.js';

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
});

const aide = () => document.querySelector('#main .aide-debut');

test('une nouvelle partie affiche l\'aide en 4 étapes, du prix à la validation', () => {
  setSeed(3);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  expect(aide()).not.toBeNull();
  const etapes = [...aide().querySelectorAll('li')].map(li => li.textContent);
  expect(etapes).toHaveLength(4);
  expect(etapes[0]).toMatch(/prix/i);
  expect(etapes[1]).toMatch(/pub/i);
  expect(etapes[2]).toMatch(/équipe/i);
  expect(etapes[3]).toMatch(/Valider le trimestre/);
});

test("le bouton J'ai compris ferme l'aide, et elle reste fermée après un rechargement", () => {
  expect(aide().querySelector('button').getAttribute('onclick')).toBe('MB.fermerAide()');
  window.MB.fermerAide();
  expect(aide()).toBeNull();
  window.MB.reprendre();
  expect(aide()).toBeNull();
  expect(window.MB.etat().aide_vue).toBe(true);
});

test("l'aide disparaît d'elle-même après le premier trimestre", () => {
  setSeed(4);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  expect(aide()).not.toBeNull();
  window.MB.valider();
  expect(aide()).toBeNull();
});
