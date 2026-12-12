// @vitest-environment jsdom
// Défi du jour à l'écran : carte sur l'accueil, repère pendant la partie, score du jour à la fin.
import { CONFIG } from '../src/game/donnees/config.js';
import { defiDuJour, libelleDate } from '../src/game/defi.js';

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
});

const d = defiDuJour();

test("l'accueil propose le défi du jour avec son secteur", () => {
  const carte = document.querySelector('#main .defi-jour');
  expect(carte).not.toBeNull();
  expect(carte.textContent).toContain(libelleDate(d.date));
  expect(carte.textContent).toContain(CONFIG.SECTEURS[d.secteur].nom);
  expect(carte.querySelector('button').getAttribute('onclick')).toContain('MB.defiDuJour');
});

test('relever le défi lance la partie du jour, sans histoire', () => {
  document.getElementById('boite-name').value = 'Nova';
  window.MB.defiDuJour();
  const s = window.MB.etat();
  expect(s.defi).toBe(d.date);
  expect(s.nom).toBe('Nova');
  expect(s.histoire.actif).toBe(false);
  expect(document.querySelector('#main .histoire')).toBeNull();
  expect(document.querySelector('#main .reprendre-histoire')).toBeNull();
  expect(document.getElementById('hdr-sub').textContent).toContain('Défi du jour');
});

test('la fin du défi montre le meilleur score du jour', () => {
  const s = window.MB.etat();
  s.fin = { gagne: true, score: 250000, raison: 'Fin du défi.' };
  window.MB.reprendre();
  const bloc = document.querySelector('#main .fin-defi');
  expect(bloc).not.toBeNull();
  expect(bloc.textContent).toContain(libelleDate(d.date));
  expect(bloc.textContent).toMatch(/250\s000 €/);
  expect(bloc.textContent).toContain('1 essai');
});

test("revenue à l'accueil, la carte rappelle le meilleur score du jour", () => {
  window.MB.nouvellePartie();
  const carte = document.querySelector('#main .defi-jour');
  expect(carte.textContent).toMatch(/250\s000 €/);
});
