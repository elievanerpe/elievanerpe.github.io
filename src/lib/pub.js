// Publicité AdSense : active seulement si l'identifiant réglé dans reglages.mjs est valide.
import { REGLAGES } from '../../reglages.mjs';

// Identifiant de Google dans le registre des vendeurs publicitaires (IAB), le même pour tous les éditeurs.
const ID_GOOGLE_IAB = 'f08c47fec0942fa0';

export function lirePub(valeur) {
  const v = String(valeur || '').trim();
  return /^ca-pub-\d{16}$/.test(v) ? v : '';
}

export const ligneAdsTxt = (client) => `google.com, ${client.replace(/^ca-/, '')}, DIRECT, ${ID_GOOGLE_IAB}`;

export const CLIENT_PUB = lirePub(REGLAGES.adsense);
export const PUB_ACTIVE = CLIENT_PUB !== '';
