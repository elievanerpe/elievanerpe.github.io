import { lireHtml } from './dist.js';
import { CONFIG } from '../../src/game/donnees/config.js';

const doc = lireHtml('/');
const hrefs = (sel) => [...doc.querySelectorAll(sel)].map(a => a.getAttribute('href'));

test("l'accroche et un seul bouton principal vers le jeu", () => {
  const h1 = doc.querySelector('h1').textContent.trim();
  expect(h1.replace(/\s/g, ' ')).toBe('Montez votre boîte avec 50 000 €, un trimestre à la fois');
  // espaces insécables dans la somme : « 50 000 € » ne se coupe pas en fin de ligne
  expect(h1).toContain('50\u00a0000\u00a0€');
  const principaux = [...doc.querySelectorAll('main a.bouton')];
  expect(principaux).toHaveLength(1);
  expect(principaux[0].getAttribute('href')).toBe('/jouer');
  expect(principaux[0].textContent.trim()).toBe('Lancer une partie');
  expect(hrefs('main a')).toContain('/guides');
});

test('les trois derniers guides et les personnages', () => {
  const guides = hrefs('.derniers-guides a');
  expect(guides).toHaveLength(3);
  for (const g of guides) expect(g).toMatch(/^\/guides\/[a-z0-9-]+\/$/);
  expect(doc.querySelectorAll('.bande-personnages img').length).toBeGreaterThanOrEqual(6);
  expect(hrefs('main a')).toContain('/personnages');
});

test("la carte du défi du jour remplace l'aperçu aux chiffres inventés", () => {
  expect(doc.documentElement.outerHTML).not.toContain('74 320');
  const carte = doc.querySelector('.defi-accueil');
  expect(carte).not.toBeNull();
  // les secteurs, dans l'ordre du jeu : la page calcule le même défi que /jouer
  const secteurs = JSON.parse(carte.getAttribute('data-secteurs'));
  expect(secteurs.map(([id]) => id)).toEqual(Object.keys(CONFIG.SECTEURS));
  expect(secteurs[0][1]).toBe(CONFIG.SECTEURS[secteurs[0][0]].nom);
  expect(carte.querySelector('a').getAttribute('href')).toBe('/jouer');
  expect(carte.textContent).toMatch(/même départ/i);
});

test("le bilan affiché vient d'une vraie partie jouée par le moteur", async () => {
  const { partieExemple } = await import('../../src/lib/partie-exemple.js');
  const { fmt } = await import('../../src/game/format.js');
  const exemple = partieExemple();
  const lignes = [...doc.querySelectorAll('.bilan tbody tr')];
  expect(lignes).toHaveLength(exemple.lignes.length);
  expect(lignes.length).toBeGreaterThanOrEqual(4);
  const espaces = (t) => t.replace(/\s/g, ' ');
  lignes.forEach((tr, i) => {
    const cases = [...tr.querySelectorAll('td')].map(td => espaces(td.textContent.trim()));
    expect(cases[0]).toBe(`T${exemple.lignes[i].tour}`);
    expect(cases[1]).toBe(espaces(fmt(exemple.lignes[i].ca)));
    expect(cases[3]).toBe(espaces(fmt(exemple.lignes[i].tresorerie)));
  });
});

test("« Comment ça marche » parle de l'histoire et du défi du jour", () => {
  const etapes = [...doc.querySelectorAll('.etapes li')].map(li => li.textContent);
  expect(etapes.some(t => /mentore/i.test(t) && /défi du jour/i.test(t))).toBe(true);
});

test("l'accueil charge AdSense avec l'identifiant de l'éditeur", () => {
  expect(doc.documentElement.outerHTML).toContain('adsbygoogle.js?client=ca-pub-9369155595469260');
});
