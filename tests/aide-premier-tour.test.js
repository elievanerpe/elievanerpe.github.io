// @vitest-environment jsdom
// Au premier trimestre, la mentore explique les 4 gestes d'un tour ; l'aide se ferme et ne revient pas.
// Sans histoire (mode libre, défi du jour), les mêmes gestes s'affichent dans un encadré à part.
import { setSeed } from '../src/game/hasard.js';
import { CHAPITRES, MENTORE } from '../src/game/donnees/histoire.js';

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
  window.MB.vue('complete'); // les 4 gestes appartiennent au plateau complet
});

const encadre = () => document.querySelector('#main .aide-debut');
const etapesMentore = () => [...document.querySelectorAll('#main .histoire .mentore-etapes li')].map(li => li.textContent);

function verifierEtapes(etapes) {
  expect(etapes).toHaveLength(4);
  expect(etapes[0]).toMatch(/prix/i);
  expect(etapes[1]).toMatch(/pub/i);
  expect(etapes[2]).toMatch(/équipe/i);
  expect(etapes[3]).toMatch(/Valider le trimestre/);
}

test('une nouvelle partie : la mentore donne les 4 gestes, sans encadré en plus', () => {
  setSeed(3);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  expect(encadre()).toBeNull();
  verifierEtapes(etapesMentore());
  // tant que les gestes sont là, la mentore parle court pour ne pas répéter la même chose
  expect(document.querySelector('#main .histoire .mentore-texte').textContent).toBe(MENTORE.bienvenue);
});

test("le bouton J'ai compris range les gestes, et ils restent rangés après un rechargement", () => {
  const bouton = document.querySelector('#main .histoire button[onclick="MB.fermerAide()"]');
  expect(bouton.textContent).toContain("J'ai compris");
  window.MB.fermerAide();
  expect(etapesMentore()).toHaveLength(0);
  window.MB.reprendre();
  expect(etapesMentore()).toHaveLength(0);
  expect(window.MB.etat().aide_vue).toBe(true);
  expect(document.querySelector('#main .histoire .mentore-texte').textContent).toBe(CHAPITRES[0].intro);
});

test("l'aide disparaît d'elle-même après le premier trimestre", () => {
  setSeed(4);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  verifierEtapes(etapesMentore());
  window.MB.valider();
  expect(etapesMentore()).toHaveLength(0);
  expect(encadre()).toBeNull();
});

test('en mode libre, les 4 gestes restent dans un encadré à part', () => {
  setSeed(5);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  window.MB.modeLibre();
  expect(encadre()).not.toBeNull();
  verifierEtapes([...encadre().querySelectorAll('li')].map(li => li.textContent));
  expect(encadre().querySelector('button').getAttribute('onclick')).toBe('MB.fermerAide()');
});

test('au défi du jour, les 4 gestes sont aussi dans l\'encadré', () => {
  window.MB.defiDuJour();
  expect(encadre()).not.toBeNull();
  verifierEtapes([...encadre().querySelectorAll('li')].map(li => li.textContent));
});
