import { lireHtml } from './dist.js';

export const GUIDES_ATTENDUS = ['fixer-son-prix', 'pret-ou-levee-de-fonds'];
const MOTS_IA = /\b(boost\w*|révolutionn\w*|propuls\w*|sans effort|seamless|game[- ]changer|incontournable)\b/i;
const EMOJI = /\p{Extended_Pictographic}/u;

describe.each(GUIDES_ATTENDUS)('guide %s', (id) => {
  const doc = lireHtml(`/guides/${id}/`);
  const corps = doc.querySelector('.prose').textContent;

  test('a un titre et un texte long, sans tics d écriture', () => {
    const h1 = doc.querySelector('h1').textContent.trim();
    expect(h1.length).toBeGreaterThan(5);
    expect(doc.title.startsWith(h1)).toBe(true);
    expect(corps.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(700);
    expect(doc.body.textContent).not.toMatch(/—/);
    expect(corps).not.toMatch(MOTS_IA);
    for (const h of doc.querySelectorAll('h1, h2, h3')) expect(h.textContent).not.toMatch(EMOJI);
  });

  test('cite ses sources et renvoie vers le jeu', () => {
    expect(doc.querySelectorAll('.sources a[href^="https://"]').length).toBeGreaterThan(0);
    expect([...doc.querySelectorAll('a')].some(a => a.getAttribute('href') === '/jouer')).toBe(true);
  });

  test('est listé sur la page des guides', () => {
    const liens = [...lireHtml('/guides/').querySelectorAll('a')].map(a => a.getAttribute('href'));
    expect(liens).toContain(`/guides/${id}/`);
  });
});
