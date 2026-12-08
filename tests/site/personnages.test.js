import { PERSONNAGES } from '../../src/game/donnees/personnages.js';
import { lireHtml } from './dist.js';

const AVEC_FICHE = PERSONNAGES.filter(p => p.sorte !== 'juge');

test('15 personnages ont une fiche, le juge non', () => {
  expect(AVEC_FICHE).toHaveLength(15);
  const liens = [...lireHtml('/personnages/').querySelectorAll('a')].map(a => a.getAttribute('href'));
  for (const p of AVEC_FICHE) expect(liens).toContain(`/personnages/${p.id}/`);
  expect(liens).not.toContain('/personnages/juge/');
});

describe.each(AVEC_FICHE.map(p => [p.id, p]))('fiche %s', (id, p) => {
  test('a un conseil pour le convaincre', () => {
    expect(typeof p.conseil).toBe('string');
    expect(p.conseil.length).toBeGreaterThan(40);
  });

  test('montre portrait, nom, rôle, caractère, description et conseil', () => {
    const doc = lireHtml(`/personnages/${id}/`);
    const img = doc.querySelector(`img[src="/portraits/${id}.svg"]`);
    expect(img).not.toBeNull();
    expect(img.getAttribute('alt').length).toBeGreaterThan(0);
    expect(doc.querySelector('h1').textContent).toContain(p.nom);
    const texte = doc.body.textContent;
    for (const champ of [p.role, p.caractere, p.description, p.conseil]) expect(texte).toContain(champ);
    expect(texte).toContain('Comment le convaincre');
    expect(!!doc.querySelector('.avertissement')).toBe(p.vereux);
    expect(texte).not.toMatch(/—/);
  });
});
