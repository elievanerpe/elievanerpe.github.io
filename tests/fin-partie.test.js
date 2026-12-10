// @vitest-environment jsdom
// Écran de fin : palmarès, succès débloqués et partage du score.
import { setSeed } from '../src/game/hasard.js';

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
});

function finir(score) {
  setSeed(7);
  window.MB.demarrer('ecommerce', 'Nova', 'standard', 'normal');
  const s = window.MB.etat();
  s.tour = 21;
  s.fin = { gagne: true, score, raison: 'Fin des 5 ans.' };
  window.MB.reprendre();
  return s;
}

test('signer un prêt est compté, même une fois le prêt remboursé', async () => {
  const { signerPretAvec } = await import('../src/game/moteur/prets.js');
  setSeed(2);
  window.MB.demarrer('ecommerce', 'Nova', 'standard', 'normal');
  const s = window.MB.etat();
  expect(s.prets_contractes || 0).toBe(0);
  const r = signerPretAvec(s, 'mollet', 20000, 8);
  expect(r.ok).toBe(true);
  expect(s.prets_contractes).toBe(1);
});

test('la première fin affiche le record, les succès débloqués et le palmarès', () => {
  finir(300000);
  const main = document.querySelector('#main');
  expect(main.querySelector('.record').textContent).toMatch(/record/i);
  const nouveaux = [...main.querySelectorAll('.succes-liste .obtenu.nouveau')].map(e => e.textContent);
  expect(nouveaux.join(' ')).toContain('Première partie terminée');
  expect(main.querySelector('.palmares').textContent).toMatch(/1 partie/);
  expect(main.querySelectorAll('.succes-liste li').length).toBeGreaterThanOrEqual(8);
});

test('réafficher la même fin ne compte pas une deuxième partie', () => {
  window.MB.reprendre();
  expect(document.querySelector('#main .palmares').textContent).toMatch(/1 partie/);
});

test('une partie moins bonne ne bat pas le record', () => {
  finir(100000);
  const main = document.querySelector('#main');
  expect(main.querySelector('.record')).toBeNull();
  expect(main.querySelector('.palmares').textContent).toMatch(/2 parties/);
  expect(main.querySelector('.palmares').textContent).toMatch(/300\s000 €/);
});

test('le bouton Partager copie un texte avec le score et le lien du jeu', async () => {
  let copie = '';
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { copie = t; } }, configurable: true });
  expect(document.querySelector('#main .partager').getAttribute('onclick')).toBe('MB.partager()');
  await window.MB.partager();
  expect(copie).toMatch(/100\s000 €/);
  expect(copie).toMatch(/\/jouer$/);
  expect(document.querySelector('#toast').textContent).toMatch(/copié/i);
});
