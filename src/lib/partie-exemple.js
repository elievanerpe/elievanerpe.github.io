// Une vraie partie, jouée par le moteur du jeu au moment où le site est construit :
// restauration, mode Équilibré, réglages de départ jamais modifiés, première réponse à chaque dilemme.
// L'accueil en montre le bilan : des chiffres réels, pas une maquette.
import { setSeed } from '../game/hasard.js';
import { initPartie, jouerTour, repondreDilemme } from '../game/moteur/partie.js';
import { CONFIG } from '../game/donnees/config.js';

export const EXEMPLE = { secteur: 'food', graine: 42, trimestres: 8 };

export function partieExemple({ secteur, graine, trimestres } = EXEMPLE) {
  setSeed(graine);
  const s = initPartie(secteur, 'Exemple', 'standard', 'normal');
  s.histoire.actif = false;
  for (let i = 0; i < trimestres && !s.fin; i++) {
    if (s.dilemme_actif) repondreDilemme(s, 0);
    jouerTour(s);
  }
  return {
    secteur: CONFIG.SECTEURS[secteur].nom,
    depart: Math.round(CONFIG.META.CAPITAL_DEPART),
    lignes: s.historique.map(h => ({
      tour: h.tour, ca: Math.round(h.ca), benefice: Math.round(h.benefice), tresorerie: Math.round(h.tresorerie),
    })),
  };
}
