import { fmt } from "../format.js";
import { CONFIG } from "../donnees/config.js";
import { random } from "../hasard.js";
import { vetoStahl } from "./levees.js";

export function valoConcurrent(c, sec) {
  return Math.max(30000,
    c.cash * 0.6 + c.notoriete * 28 + c.qualite * 1200
    + (c.pdm || 0) * sec.demande_base * sec.prix_ref * 2);
}

export function prixRachatPropose(c, sec) {
  // plus le concurrent est sain, plus il demande cher
  const valo = valoConcurrent(c, sec);
  const sante = (c.pdm || 0) + (c.notoriete / 20000) + (c.qualite / 100);
  const prime = CONFIG.RACHATS.PRIME_BASE + sante * 0.15;
  return Math.round(valo * prime);
}

export function proposerRachat(s, id) {
  const c = s.concurrents[id];
  if (!c || !c.alive) return { ok: false, raison: "Concurrent indisponible." };
  const sec = CONFIG.SECTEURS[s.secteur];
  const prix = prixRachatPropose(c, sec);
  if (s.tresorerie < prix) return { ok: false, raison: "Trésorerie insuffisante." };
  if (vetoStahl(s, "rachat")) return { ok: false, raison: "Victoria Stahl bloque ce rachat au conseil." };
  // chance de refus selon santé
  const sante = (c.pdm || 0) * 4 + (c.notoriete / 30000) + (c.qualite / 100);
  const chance_refus = Math.min(CONFIG.RACHATS.CHANCE_REFUS_MAX, sante * 0.5);
  if (random() < chance_refus) {
    s.rachats_refus = (s.rachats_refus || 0) + 1;
    return { ok: false, raison: `${c.nom} refuse votre offre.` };
  }
  s.tresorerie -= prix;
  c.alive = false;
  // intégration : ajoute au joueur
  s.qualite += c.qualite * CONFIG.RACHATS.INTEGRATION_RATIO_QUALITE;
  s.notoriete += c.notoriete * CONFIG.RACHATS.INTEGRATION_RATIO_NOTORIETE;
  s.rachats.push({
    nom: c.nom, prix, qualite_gain: c.qualite * CONFIG.RACHATS.INTEGRATION_RATIO_QUALITE,
    notoriete_gain: c.notoriete * CONFIG.RACHATS.INTEGRATION_RATIO_NOTORIETE,
    tour: s.tour
  });
  return { ok: true, message: `Rachat de ${c.nom} pour ${fmt(prix)} €` };
}
