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
  window.MB.fermerAide(); // les 4 gestes du début sont testés dans aide-premier-tour.test.js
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

test('au début d\'un chapitre, le bandeau annonce le chapitre réussi et sa récompense', () => {
  const s = window.MB.etat();
  s.histoire = { actif: true, chapitre: 1, debut: s.tour, reussis: [0], adversaire: null,
    dernier: { chapitre: 0, reussi: true, texte: CHAPITRES[0].recompense.texte } };
  window.MB.reprendre();
  const bravo = bandeau().querySelector('.histoire-bravo');
  expect(bravo.textContent).toContain('Chapitre 1 réussi');
  expect(bravo.textContent).toContain(CHAPITRES[0].recompense.texte);
  s.histoire.dernier = { chapitre: 0, reussi: false };
  window.MB.reprendre();
  expect(bandeau().querySelector('.histoire-bravo')).toBeNull();
  expect(bandeau().querySelector('.histoire-rate')).not.toBeNull();
});

test('la progression chiffrée s\'affiche à côté des objectifs non atteints', () => {
  const s = window.MB.etat();
  s.histoire = { actif: true, chapitre: 1, debut: s.tour - 1, reussis: [0], adversaire: null };
  window.MB.reprendre();
  expect(bandeau().querySelector('.objectifs li .progres').textContent).toMatch(/\/6/);
});

test('le bandeau se replie en une ligne, puis se rouvre', () => {
  const s = window.MB.etat();
  s.histoire = { actif: true, chapitre: 1, debut: s.tour - 1, reussis: [0], adversaire: null };
  window.MB.reprendre();
  const bouton = bandeau().querySelector('.histoire-replier');
  expect(bouton.getAttribute('aria-expanded')).toBe('true');
  window.MB.replierHistoire();
  const b = bandeau();
  expect(b.classList.contains('replie')).toBe(true);
  expect(b.textContent).toContain('Chapitre 2/5');
  expect(b.textContent).toContain(CHAPITRES[1].titre);
  expect(b.textContent).toMatch(/0\/2 objectifs/);
  expect(b.querySelector('.mentore-texte')).toBeNull();
  expect(b.querySelector('.objectifs')).toBeNull();
  expect(b.querySelector('.histoire-replier').getAttribute('aria-expanded')).toBe('false');
  expect(JSON.parse(localStorage.getItem('ma-boite-v3')).histoire.replie).toBe(true);
  window.MB.replierHistoire();
  expect(bandeau().classList.contains('replie')).toBe(false);
  expect(bandeau().querySelector('.mentore-texte')).not.toBeNull();
});

test('au premier trimestre d\'un chapitre, le bandeau replié se rouvre tout seul', () => {
  const s = window.MB.etat();
  s.histoire = { actif: true, chapitre: 1, debut: s.tour, reussis: [0], adversaire: null, replie: true,
    dernier: { chapitre: 0, reussi: true, texte: CHAPITRES[0].recompense.texte } };
  window.MB.reprendre();
  expect(bandeau().classList.contains('replie')).toBe(false);
  expect(bandeau().querySelector('.histoire-bravo')).not.toBeNull();
  // mais si le joueur le replie lui-même ce trimestre-là, il reste replié
  s.histoire.replie = false;
  window.MB.replierHistoire();
  expect(bandeau().classList.contains('replie')).toBe(true);
  s.histoire.replie = false;
});

test('l\'écran de fin résume l\'histoire chapitre par chapitre', () => {
  const s = window.MB.etat();
  s.histoire = { actif: true, chapitre: 3, debut: s.tour, reussis: [0, 2], adversaire: null };
  s.tour = 21;
  s.fin = { gagne: true, score: 100000, raison: 'Fin des 5 ans.' };
  window.MB.reprendre();
  const bloc = document.querySelector('#main .fin-histoire');
  expect(bloc.textContent).toMatch(/2 chapitres réussis sur 5/);
  const lis = [...bloc.querySelectorAll('li')];
  expect(lis).toHaveLength(5);
  expect(lis.map(l => l.className)).toEqual(['fait', 'rate', 'fait', 'en-cours', 'pas-joue']);
});
