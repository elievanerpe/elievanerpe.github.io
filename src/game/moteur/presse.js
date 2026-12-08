import { fmt } from "../format.js";
import { CONFIG } from "../donnees/config.js";
import { random } from "../hasard.js";

export function genDiagnostic(s, ctx) {
  // commente les variations principales vs tour précédent
  const parts = [];
  if (ctx.prevLast) {
    const dCA = ctx.ca - ctx.prevLast.ca;
    const dBen = ctx.benefice - ctx.prevLast.benefice;
    if (Math.abs(dCA) > ctx.prevLast.ca * 0.1) {
      const sens = dCA > 0 ? "hausse" : "baisse";
      parts.push(`CA en ${sens} de ${fmt(Math.abs(dCA))} € vs tour précédent.`);
    }
    if (Math.abs(dBen) > 3000) {
      const sens = dBen > 0 ? "amélioration" : "détérioration";
      parts.push(`Bénéfice : ${sens} de ${fmt(Math.abs(dBen))} €.`);
    }
  }
  // cause du résultat
  if (ctx.benefice < 0) {
    if (ctx.salaires > ctx.ca * 0.5) parts.push("💡 Masse salariale très lourde (>50% du CA).");
    if (ctx.budget_pub > ctx.ca * 0.3) parts.push("💡 Budget pub disproportionné vs CA.");
    if (ctx.ventes * ctx.sec.cout_unitaire > ctx.ca * 0.6) parts.push("💡 Marge brute très faible (produit vendu quasi à prix coûtant).");
  }
  if (ctx.perdues > 100) parts.push(`⚠️ ${Math.round(ctx.perdues)} ventes perdues : capacité saturée. Embauchez de l'Ops.`);
  // segment le plus fort/faible
  if (ctx.seg_results) {
    const best = ctx.seg_results.slice().sort((a,b) => b.share - a.share)[0];
    const worst = ctx.seg_results.slice().sort((a,b) => a.share - b.share)[0];
    parts.push(`Meilleur segment : ${best.nom} (${(best.share*100).toFixed(0)}% PDM).`);
    if (worst.share < 0.05) parts.push(`⚠️ Faible pénétration sur ${worst.nom} (${(worst.share*100).toFixed(0)}%).`);
  }
  // runway
  const charges_recurrentes = s.prets ? s.prets.reduce((a,p) => a + p.mensualite, 0) : 0;
  const burn = Math.max(0, (ctx.benefice < 0 ? -ctx.benefice : 0) + charges_recurrentes);
  if (burn > 0) {
    const runway = Math.floor(s.tresorerie / burn);
    if (runway < 4) parts.push(`⚠️ Burn rate ${fmt(burn)} €/trim · runway = ${runway} trimestre(s)`);
  }
  // dette
  if (s.prets && s.prets.length) {
    const dette = s.prets.reduce((a,p) => a + p.capital_restant, 0);
    if (dette > s.tresorerie * 2) parts.push(`💳 Dette (${fmt(dette)} €) élevée vs trésorerie — vigilance aux impayés.`);
  }
  if (s.impayes_cumules > 0) parts.push(`⚠️ ${s.impayes_cumules} impayé(s) cumulé(s) — un de plus et la banque saisit.`);
  if (s.part_detenue < 50 && ctx.benefice < 0) parts.push(`🚨 Parts < 50% et trimestre déficitaire : ${s.tours_deficit_apres_dilution||0}/${CONFIG.CAPITAL.TOURS_RISQUE_PERTE} avant perte de contrôle.`);
  // concurrent gagnant
  const leader = Object.values(s.concurrents).filter(c => c.alive).sort((a,b) => b.pdm - a.pdm)[0];
  if (leader && leader.pdm > ctx.pdm_j) {
    parts.push(`${leader.nom} vous devance avec ${(leader.pdm*100).toFixed(1)}% de PDM.`);
  }
  return parts;
}

export function genPresse(s) {
  const dernier = s.historique[s.historique.length - 1];
  if (!dernier) return null;
  let ton;
  const b = dernier.benefice;
  const pdm = dernier.pdm;
  if (b > 20000 && pdm > 0.2) ton = "excellent";
  else if (b > 5000) ton = "bon";
  else if (b > -5000) ton = "moyen";
  else if (b > -15000) ton = "mauvais";
  else ton = "catastrophe";
  const src = CONFIG.PRESSE.sources[Math.floor(random() * CONFIG.PRESSE.sources.length)];
  const templates = CONFIG.PRESSE.templates[ton];
  const metrics = ["son chiffre d'affaires", "sa part de marché", "sa visibilité", "sa qualité produit"];
  const txt = templates[Math.floor(random() * templates.length)]
                .replace("{boite}", s.nom)
                .replace("{metric}", metrics[Math.floor(random() * metrics.length)]);
  return { source: src, texte: txt, tour: s.tour };
}
