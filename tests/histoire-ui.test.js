// @vitest-environment jsdom
// Le bandeau de l'histoire sur le plateau : chapitre, objectifs, mentore, mode libre.
import { setSeed } from '../src/game/hasard.js';
import { CHAPITRES, MENTORE } from '../src/game/donnees/histoire.js';

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
  setSeed(3);
  window.MB.demarrer('ecommerce', 'Nova', 'standard', 'normal');
});

const bandeau = () => document.querySelector('#main .histoire');

test('le bandeau montre le chapitre, ses objectifs et le message de la mentore', () => {
  const b = bandeau();
  expect(b.textContent).toContain('Chapitre 1/5');
  expect(b.textContent).toContain(CHAPITRES[0].titre);
  expect(b.querySelectorAll('.objectifs li')).toHaveLength(CHAPITRES[0].objectifs.length);
  expect(b.querySelector('.mentore-nom').textContent).toContain(MENTORE.nom);
  expect(b.querySelector('.mentore-texte').textContent).toBe(CHAPITRES[0].intro);
});

test('un objectif atteint est coché', () => {
  window.MB.etat().historique.push({ benefice: 100, pdm: 0.01 });
  window.MB.reprendre();
  const lis = [...bandeau().querySelectorAll('.objectifs li')];
  expect(lis[0].classList.contains('fait')).toBe(true);
  expect(lis[1].classList.contains('fait')).toBe(false);
  window.MB.etat().historique.pop();
});

test('après le premier trimestre du chapitre, la mentore donne un conseil', () => {
  window.MB.valider();
  const s = window.MB.etat();
  if (s.histoire.chapitre === 0) {
    expect(bandeau().querySelector('.mentore-texte').textContent).not.toBe(CHAPITRES[0].intro);
  }
});

test('le mode libre range l\'histoire, et on peut la reprendre', () => {
  expect(bandeau().querySelector('button').getAttribute('onclick')).toBe('MB.modeLibre()');
  window.MB.modeLibre();
  expect(bandeau()).toBeNull();
  expect(document.querySelector('#main .reprendre-histoire')).not.toBeNull();
  window.MB.modeLibre();
  expect(bandeau()).not.toBeNull();
});
