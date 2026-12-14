// Liste des images de partage à fabriquer : une par page du site.
import { getCollection } from 'astro:content';
import { PERSONNAGES } from '../game/donnees/personnages.js';

const FIXES = [
  { slug: 'accueil', titre: 'Montez votre boîte avec 50\u00a0000\u00a0€, un trimestre à la fois', sousTitre: 'Le simulateur de startup gratuit, dans le navigateur.' },
  { slug: 'jouer', titre: 'Lancez votre boîte', sousTitre: 'Prix, pub, équipe, banquiers et procès. Gratuit, sans inscription.' },
  { slug: 'guides', titre: 'Les guides', sousTitre: 'Gestion et droit des affaires, expliqués simplement.' },
  { slug: 'personnages', titre: 'Les personnages', sousTitre: 'Banquiers, investisseurs et avocats du jeu.' },
  { slug: 'a-propos', titre: 'À propos', sousTitre: '' },
  { slug: 'contact', titre: 'Contact', sousTitre: '' },
  { slug: 'mentions-legales', titre: 'Mentions légales', sousTitre: '' },
  { slug: 'confidentialite', titre: 'Confidentialité', sousTitre: '' },
  { slug: 'cookies', titre: 'Cookies', sousTitre: '' },
];

export async function pagesPartage() {
  const personnages = PERSONNAGES
    .filter(p => p.sorte !== 'juge')
    .map(p => ({ slug: `personnages/${p.id}`, titre: p.nom, sousTitre: `${p.role}. ${p.description}` }));
  const guides = (await getCollection('guides'))
    .map(g => ({ slug: `guides/${g.id}`, titre: g.data.titre, sousTitre: g.data.description }));
  return [...FIXES, ...guides, ...personnages];
}
