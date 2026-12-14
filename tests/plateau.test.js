// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { setSeed } from '../src/game/hasard.js';

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
  setSeed(5);
  window.MB.vue('complete');
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  window.MB.onglet('dashboard');
});

const colonnes = () => [...document.querySelectorAll('#main .grid-plateau > .col')];

test('le plateau tient en 4 colonnes : boîte, décisions, équipe et validation, bilan et journal', () => {
  const cols = colonnes();
  expect(cols.length).toBe(4);
  expect(cols[0].textContent).toContain('Trésorerie');
  expect(cols[0].textContent).toContain('Concurrents');
  expect(cols[1].textContent).toContain('Prix');
  expect(cols[1].textContent).toContain('Budget pub total');
  expect(cols[1].textContent).toContain('Invest. produit');
  expect(cols[2].textContent).toContain('Équipe');
  expect(cols[3].textContent).toContain('Bilan');
  expect(cols[3].textContent).toContain('Journal');
});

test('le bouton Valider le trimestre est un enfant direct de sa colonne, pour rester collé en bas', () => {
  const bouton = colonnes()[2].querySelector(':scope > .valider-trimestre');
  expect(bouton).not.toBeNull();
  expect(bouton.textContent).toContain('Valider le trimestre');
  expect(document.querySelectorAll('#main .valider-trimestre').length).toBe(1);
});

test("sur téléphone, l'onglet Décisions montre les deux colonnes de décisions", () => {
  window.MB.onglet('decisions');
  const cols = colonnes();
  expect(cols[1].classList.contains('show')).toBe(true);
  expect(cols[2].classList.contains('show')).toBe(true);
  expect(cols[3].classList.contains('show')).toBe(false);
});

test("sur ordinateur, le plateau occupe la hauteur de l'écran et chaque colonne défile seule", () => {
  const css = readFileSync('src/styles/jeu.css', 'utf8');
  const bloc = css.slice(css.indexOf('/* ---------- Plateau sur un écran'));
  expect(bloc).toMatch(/@media \(min-width: 1200px\)/);
  expect(bloc).toMatch(/\.grid-plateau\s*\{[^}]*grid-template-columns:\s*repeat\(4/);
  expect(bloc).toMatch(/\.grid-plateau > \.col\s*\{[^}]*overflow-y:\s*auto/);
  expect(bloc).toMatch(/\.valider-trimestre\s*\{[^}]*position:\s*sticky/);
});

test("sur téléphone, seules les colonnes de l'onglet choisi s'affichent", () => {
  const css = readFileSync('src/styles/jeu.css', 'utf8');
  const bloc = css.slice(css.indexOf('/* ---------- Plateau sur un écran'));
  expect(bloc).toMatch(/@media \(max-width: 1000px\)\s*\{\s*\.col:not\(\.show\)\s*\{\s*display:\s*none/);
});

test('chaque jauge sait jusqu’où se remplir, et suit le curseur', () => {
  window.MB.onglet('dashboard');
  const prix = document.getElementById('i-prix');
  const attendu = (r) => `${((r.value - r.min) / (r.max - r.min)) * 100}%`;
  expect(prix.style.getPropertyValue('--rempli')).toBe(attendu(prix));
  prix.value = prix.max;
  prix.dispatchEvent(new Event('input'));
  expect(prix.style.getPropertyValue('--rempli')).toBe('100%');
  for (const r of document.querySelectorAll('#main input[type=range]')) {
    expect(r.style.getPropertyValue('--rempli')).not.toBe('');
  }
});

test("le chiffre d'affaires a sa propre couleur, différente de la trésorerie", () => {
  window.MB.valider();
  window.MB.valider();
  window.MB.onglet('dashboard');
  const main = document.getElementById('main');
  const legende = [...main.querySelectorAll('.chart-legend span')];
  const ca = legende.find((s) => s.textContent === 'CA');
  const tr = legende.find((s) => s.textContent === 'Trésorerie');
  expect(ca.getAttribute('style')).toContain('var(--ca)');
  expect(tr.getAttribute('style')).not.toContain('var(--ca)');
  expect(main.querySelector('.chart path[stroke="var(--ca)"]')).not.toBeNull();
  expect(main.querySelectorAll('.val.ca').length).toBeGreaterThanOrEqual(2);
  expect(readFileSync('src/styles/base.css', 'utf8')).toMatch(/--ca:\s*#/);
});
