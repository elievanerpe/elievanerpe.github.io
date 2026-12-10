// @vitest-environment jsdom
import { setSeed } from '../src/game/hasard.js';

const cliquer = (el) => new Function('MB', el.getAttribute('onclick'))(window.MB);
const main = () => document.getElementById('main');

beforeAll(async () => {
  document.body.innerHTML = `<span id="hdr-sub"></span><span id="hdr-cash"></span><main id="main"></main><div id="toast"></div><div id="tooltip"></div>`;
  localStorage.clear();
  await import('../src/game/main.js');
  setSeed(7);
  window.MB.demarrer('ecommerce', 'Test', 'standard', 'normal');
  window.MB.etat().tresorerie = 200000;
});

test("l'onglet Tribunal permet d'attaquer un concurrent sans attendre d'alerte", () => {
  window.MB.onglet('tribunal');
  const boutons = [...main().querySelectorAll('.attaque button')];
  expect(boutons.length).toBeGreaterThanOrEqual(3);
  expect(main().textContent).toContain('Attaquer un concurrent');
  expect(main().textContent).toMatch(/chances/);
  cliquer(boutons[0]);
  expect(window.MB.etat().proces.filter(p => p.statut === 'choix_avocat')).toHaveLength(1);
  expect(main().querySelector('.card.proces')).not.toBeNull();
});

test("une facture impayée s'affiche comme une alerte, et la mise en demeure annonce la somme", () => {
  const s = window.MB.etat();
  s.alertes = [{ id: 'impaye-9', type: 'impaye', tour: s.tour, ctx: { montant: 7000 } }];
  window.MB.onglet('tribunal');
  expect(main().textContent).toMatch(/7\s000/);
  const bouton = [...main().querySelectorAll('.alerte button')].find(b => b.textContent.includes('mise en demeure'));
  cliquer(bouton);
  expect(document.getElementById('toast').textContent).toMatch(/7\s000|ignore/);
});

test("le compteur de l'onglet Tribunal compte aussi les alertes", () => {
  const s = window.MB.etat();
  s.alertes = [{ id: 'fournisseur-9', type: 'fournisseur', tour: s.tour, ctx: { montant: 9000 } }];
  window.MB.onglet('dashboard');
  const ouverts = s.proces.filter(p => p.statut !== 'clos').length;
  const badge = main().querySelector('.tab[data-onglet="tribunal"] .badge');
  expect(badge.textContent).toBe(String(ouverts + 1));
});

test("sans procès ni alerte, le compteur n'affiche rien", () => {
  const s = window.MB.etat();
  s.alertes = []; s.proces = [];
  window.MB.onglet('dashboard');
  const badge = main().querySelector('.tab[data-onglet="tribunal"] .badge');
  expect(badge).toBeNull();
});

test('la carte Attaquer range les motifs dans un menu déroulant fermé par concurrent', () => {
  const s = window.MB.etat();
  s.proces = []; s.alertes = [];
  window.MB.onglet('tribunal');
  const menus = [...main().querySelectorAll('.attaque details.attaque-ligne')];
  const vivants = Object.values(s.concurrents).filter(c => c.alive);
  expect(menus.length).toBe(vivants.length);
  for (const m of menus) {
    expect(m.open).toBe(false);
    expect(m.querySelector('summary').textContent.trim().length).toBeGreaterThan(0);
    expect(m.querySelectorAll('button').length).toBe(3);
  }
});
