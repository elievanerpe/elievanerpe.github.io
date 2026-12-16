// Corrections de la relecture finale du chantier 2 : un test par point.
import { lireHtml } from './dist.js';

const page = (p) => lireHtml(p);
const sources = (doc) => [...doc.querySelectorAll('.sources a')].map(a => a.href);
const texte = (doc) => doc.querySelector('.prose').textContent.replace(/\s+/g, ' ');

test('I1 : la mise en demeure explique les pénalités entre professionnels (L441-10)', () => {
  const doc = page('/guides/mise-en-demeure/');
  expect(sources(doc)).toContain('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000038414392');
  expect(texte(doc)).toMatch(/L441-10/);
  expect(texte(doc)).toMatch(/sans qu.un rappel soit nécessaire/);
  expect(texte(doc)).not.toMatch(/À partir de sa réception, la dette produit des intérêts/);
});

test('I2 : les prix abusivement bas citent L420-5 et visent l objet ou l effet', () => {
  const doc = page('/guides/concurrence-deloyale/');
  expect(sources(doc)).toContain('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000037556675');
  expect(texte(doc)).toMatch(/pour objet ou peuvent avoir pour effet/);
  expect(texte(doc)).toMatch(/L420-5/);
});

test('I3 : pas de date non vérifiée pour le guichet de la DGCCRF', () => {
  expect(texte(page('/guides/action-de-groupe/'))).not.toMatch(/1er janvier 2026/);
});

test('I4 : la confidentialité donne bases légales, durée des journaux et tous les droits', () => {
  const t = page('/confidentialite/').querySelector('main').textContent.replace(/\s+/g, ' ');
  expect(t).toMatch(/[Bb]ase légale/);
  expect(t).toMatch(/intérêt légitime/);
  expect(t).toMatch(/[Dd]urée de conservation des journaux : GitHub n.indique pas de durée précise/);
  expect(t).not.toMatch(/À COMPLÉTER/);
  expect(t).toMatch(/Elie Van Erpe/);
  expect(t).toMatch(/portabilité/);
  expect(t).toMatch(/directives sur le sort de vos données après votre décès/);
});

test('précisions prud hommes : plafond de 20 mois et appel selon le montant', () => {
  const t = texte(page('/guides/prud-hommes/'));
  expect(t).not.toMatch(/20 mois pour 30 ans d.ancienneté et plus/);
  expect(t).toMatch(/[Ss]elon le montant en jeu, elle peut faire l.objet d.un appel/);
});
