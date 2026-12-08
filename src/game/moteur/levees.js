import { fmt } from "../format.js";
import { valorisation } from "./partie.js";
import { CONFIG } from "../donnees/config.js";

export function partsInvestisseurs(s) {
  return (s.investisseurs || []).reduce((a,i) => a + i.part, 0);
}

export function peutLever(s, pourcent) {
  if (!s) return false;
  if (pourcent < CONFIG.CAPITAL.POURCENT_MIN) return "Minimum 5%.";
  if (pourcent > CONFIG.CAPITAL.POURCENT_MAX_TOUR) return `Maximum ${CONFIG.CAPITAL.POURCENT_MAX_TOUR}% par opération.`;
  if (s.part_detenue - pourcent < 1) return "Vous ne pouvez pas descendre à 0%.";
  return null;
}

export function conditionsLevee(s, pourcent, type) {
  const conf = CONFIG.CAPITAL.INVESTISSEURS.find(i => i.type === type);
  if (!conf) return null;
  const err = peutLever(s, pourcent);
  if (err) return { err };
  if (pourcent > conf.max_part) return { err: `${conf.nom} ne monte pas au-delà de ${conf.max_part}%.` };
  const valo_now = valorisation(s);
  // décote supplémentaire si la boîte est en difficulté
  const h = s.historique;
  let sante = 1;
  if (h.length >= 2) {
    const ben4 = h.slice(-4).reduce((s,x) => s + x.benefice, 0);
    if (ben4 < 0) sante = 0.75;
  }
  const pre_money = Math.max(50000, valo_now * conf.prime_valo * sante);
  const montant = pre_money * (pourcent / 100) / (1 - pourcent / 100); // valorisation post-money
  return { conf, pre_money, montant, valo_now };
}

export function signerLevee(s, pourcent, type) {
  const c = conditionsLevee(s, pourcent, type);
  if (!c || c.err) return { ok: false, raison: c?.err || "Erreur" };
  s.part_detenue -= pourcent;
  s.tresorerie += c.montant;
  s.investisseurs.push({
    type, nom: c.conf.nom + " #" + (s.investisseurs.length + 1),
    part: pourcent, tour: s.tour, montant: c.montant
  });
  s.levee_form = null;
  return { ok: true, message: `+${fmt(c.montant)} € levés pour ${pourcent}%` };
}
