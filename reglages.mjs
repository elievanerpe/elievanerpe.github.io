// Les réglages à remplir pour mettre le site en ligne.
// Voir docs/mise-en-ligne.md pour savoir où trouver chaque valeur.

// 1. L'adresse du site, avec https:// et sans / à la fin. Exemple : 'https://www.ma-boite-jeu.fr'
const DOMAINE = 'https://maboite-game.fr';

// 2. L'identifiant éditeur AdSense, de la forme 'ca-pub-' suivi de 16 chiffres.
//    Laissez '' tant que Google n'a pas accepté le site : aucune publicité ne s'affiche.
const ADSENSE = 'ca-pub-9369155595469260';

// 3. Le code de vérification Google Search Console (balise HTML, valeur de « content »).
//    Il est propre à l'adresse du site : en changeant de domaine, il faudra en demander un nouveau.
const GOOGLE_VERIFICATION = 'WzDAVUiW-05uJnpD4oL1ua4dbZf8oPxDgMguYczxHag';

export const REGLAGES = {
  domaine: process.env.MB_DOMAINE || DOMAINE,
  adsense: process.env.MB_ADSENSE || ADSENSE,
  google_verification: process.env.MB_GOOGLE_VERIFICATION || GOOGLE_VERIFICATION,
};
