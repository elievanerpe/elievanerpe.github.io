import { fmt } from "../format.js";
import { CONFIG } from "../donnees/config.js";
import { random } from "../hasard.js";

export function ouvrirPays(s, id) {
  const cfg = CONFIG.PAYS[id];
  if (!cfg || s.pays_ouverts[id]) return { ok: false, raison: "Pays indisponible." };
  if (s.tresorerie < cfg.cout_ouverture) return { ok: false, raison: "Trésorerie insuffisante." };
  s.tresorerie -= cfg.cout_ouverture;
  s.pays_ouverts[id] = { adoption: 1 / cfg.adoption_tours, tour_ouverture: s.tour, ca_cumul: 0 };
  return { ok: true, message: `${cfg.nom} ouvert : -${fmt(cfg.cout_ouverture)} €` };
}

export function multiplicateurInternational(s) {
  // somme (demande_mul × adoption × affinité) pour chaque pays ouvert
  const sec = CONFIG.SECTEURS[s.secteur];
  let bonus = 0;
  for (const [id, po] of Object.entries(s.pays_ouverts || {})) {
    const cfg = CONFIG.PAYS[id];
    const aff = cfg.affinite_secteur[s.secteur] || 1;
    bonus += cfg.demande_mul * Math.min(1, po.adoption) * aff;
  }
  return bonus;
}

export function coutsInternational(s) {
  let tot = 0;
  for (const id of Object.keys(s.pays_ouverts || {})) tot += CONFIG.PAYS[id].cout_trim;
  return tot;
}

export function tickPays(s, log) {
  // avance l'adoption et roule les événements locaux
  for (const [id, po] of Object.entries(s.pays_ouverts)) {
    const cfg = CONFIG.PAYS[id];
    if (po.adoption < 1) po.adoption = Math.min(1, po.adoption + 1 / cfg.adoption_tours);
    if (random() < cfg.risque && cfg.evenements_locaux.length) {
      const ev = cfg.evenements_locaux[Math.floor(random() * cfg.evenements_locaux.length)];
      const t = ev.effet(s);
      log.push({ sign: "info", txt: `${cfg.ico} ${ev.ico || "📍"} ${ev.titre} — ${t}` });
    }
  }
}
