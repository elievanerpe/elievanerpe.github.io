// Les deux seuls réglages à remplir pour mettre le site en ligne.
// Voir docs/mise-en-ligne.md pour savoir où trouver chaque valeur.

// 1. L'adresse du site, avec https:// et sans / à la fin. Exemple : 'https://www.ma-boite-jeu.fr'
const DOMAINE = 'https://ma-boite.example';

// 2. L'identifiant éditeur AdSense, de la forme 'ca-pub-' suivi de 16 chiffres.
//    Laissez '' tant que Google n'a pas accepté le site : aucune publicité ne s'affiche.
const ADSENSE = '';

export const REGLAGES = {
  domaine: process.env.MB_DOMAINE || DOMAINE,
  adsense: process.env.MB_ADSENSE || ADSENSE,
};
