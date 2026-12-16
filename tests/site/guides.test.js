import { lireHtml } from './dist.js';

export const GUIDES_ATTENDUS = ['fixer-son-prix', 'pret-ou-levee-de-fonds',
  'action-de-groupe', 'prud-hommes', 'concurrence-deloyale', 'mise-en-demeure',
  'lire-un-bilan', 'choisir-son-secteur', 'part-de-marche', 'se-lancer-a-l-international',
  'plan-de-tresorerie', 'besoin-en-fonds-de-roulement', 'compte-de-resultat', 'cout-d-acquisition-client',
  'choisir-son-statut', 'mentions-obligatoires-facture', 'delais-de-paiement', 'conditions-generales-de-vente',
  'deposer-une-marque', 'recruter-son-premier-salarie',
  'contrefacon', 'rupture-brutale', 'produit-defectueux', 'influenceurs', 'seuil-de-rentabilite', 'cyberattaque'];
const GUIDES_DROIT = ['action-de-groupe', 'prud-hommes', 'concurrence-deloyale', 'mise-en-demeure',
  'choisir-son-statut', 'mentions-obligatoires-facture', 'delais-de-paiement', 'conditions-generales-de-vente',
  'deposer-une-marque', 'recruter-son-premier-salarie',
  'contrefacon', 'rupture-brutale', 'produit-defectueux', 'influenceurs'];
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

  test.runIf(GUIDES_DROIT.includes(id))('un guide de droit cite une source officielle', () => {
    const urls = [...doc.querySelectorAll('.sources a')].map(a => a.href);
    expect(urls.some(u => /^https:\/\/(www\.)?(legifrance\.gouv\.fr|service-public\.fr|entreprendre\.service-public\.(gouv\.)?fr)\//.test(u))).toBe(true);
  });

  test('est listé sur la page des guides', () => {
    const liens = [...lireHtml('/guides/').querySelectorAll('a')].map(a => a.getAttribute('href'));
    expect(liens).toContain(`/guides/${id}/`);
  });
});

test('la page des guides en liste exactement 26', () => {
  const liens = new Set([...lireHtml('/guides/').querySelectorAll('.liste-guides a')].map(a => a.getAttribute('href')));
  expect(liens.size).toBe(26);
});
