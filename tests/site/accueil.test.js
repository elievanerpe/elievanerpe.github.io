import { lireHtml } from './dist.js';

const doc = lireHtml('/');
const hrefs = (sel) => [...doc.querySelectorAll(sel)].map(a => a.getAttribute('href'));

test("l'accroche et un seul bouton principal vers le jeu", () => {
  expect(doc.querySelector('h1').textContent.trim()).toBe("50 000 € en poche. Jusqu'où irez-vous ?");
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

test("pas de pub sur l'accueil pour l'instant", () => {
  expect(doc.documentElement.outerHTML).not.toMatch(/adsbygoogle/);
});
