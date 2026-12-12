// Tirage du défi du jour, sans aucune dépendance : l'accueil du site l'utilise sans charger le jeu.
// La date donne la graine du hasard et le secteur, donc tout le monde tombe sur le même défi.
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];

const deux = n => String(n).padStart(2, '0');

export const cleDuJour = (date = new Date()) =>
  `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;

// FNV-1a : transforme la date en un nombre stable.
function hacher(texte) {
  let h = 0x811c9dc5;
  for (const c of texte) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h;
}

// ids : les secteurs du jeu, dans l'ordre de CONFIG.SECTEURS.
export function tirerDefi(date, ids) {
  const jour = cleDuJour(date);
  const graine = hacher('ma-boite-' + jour);
  return { date: jour, graine, secteur: ids[graine % ids.length], duree: 'sprint', difficulte: 'normal' };
}

export function libelleDate(jour) {
  const [, m, j] = jour.split('-').map(Number);
  return `${j === 1 ? '1er' : j} ${MOIS[m - 1]}`;
}
