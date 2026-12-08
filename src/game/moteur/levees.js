import { fmt } from "../format.js";
import { valorisation } from "./partie.js";
import { CONFIG } from "../donnees/config.js";
import { personnage } from "../donnees/personnages.js";
import { estFache, ajusterConfiance } from "./relations.js";
import { random } from "../hasard.js";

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
  return prixLevee(s, pourcent, conf);
}

function prixLevee(s, pourcent, conf) {
  if (pourcent > conf.max_part) return { err: `${conf.nom} ne monte pas au-delà de ${conf.max_part} %.` };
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

// ---------- Levées par investisseur ----------

const eur = (n) => `${fmt(n)} €`;
const investisseur = (s, id) => (s.investisseurs || []).find(i => i.investisseurId === id);

export function offreLevee(s, investisseurId, pourcent) {
  const p = personnage(investisseurId);
  if (!p || p.sorte !== "investisseur") return { ok: false, refus: "Investisseur inconnu." };
  if (!p.vereux && estFache(s, investisseurId))
    return { ok: false, refus: `${p.nom} ne veut plus travailler avec vous.` };
  if (investisseur(s, investisseurId))
    return { ok: false, refus: `${p.nom} est déjà à votre capital.` };
  const err = peutLever(s, pourcent);
  if (err) return { ok: false, refus: err };
  const c = prixLevee(s, pourcent, { nom: p.nom, ...p.regles });
  if (c.err) return { ok: false, refus: c.err };
  const r = p.regles;
  const conditions = {
    dumas: [`Ses conseils : +${r.qualite_immediate} de qualité tout de suite, puis +${r.qualite_trim} par trimestre.`],
    haddad: [`Objectif : +${r.objectif_pdm_pts} points de part de marché en ${r.delai} trimestres, sinon il prend ${r.parts_penalite} % de plus.`],
    stahl: ["Elle siège au conseil et peut bloquer une forte baisse de prix ou un rachat."],
    diallo: ["Au premier scandale, elle se retire et le dit publiquement."],
    orsini: [`Son réseau augmente votre demande de ${Math.round((r.demande_mul - 1) * 100)} %.`, `Dans ${r.rachat_apres} trimestres, il proposera de racheter votre entreprise.`],
    kessel: ["Aucune question posée.", "Mais l'origine de cet argent pourrait intéresser la justice."],
  }[investisseurId] || [];
  return { ok: true, montant: c.montant, pre_money: c.pre_money, conditions };
}

export function signerLeveeAvec(s, investisseurId, pourcent, ajustement = 0) {
  const o = offreLevee(s, investisseurId, pourcent);
  if (!o.ok) return { ok: false, refus: o.refus };
  const p = personnage(investisseurId);
  const montant = o.montant * (1 + ajustement);
  s.part_detenue -= pourcent;
  s.tresorerie += montant;
  const inv = { type: investisseurId, investisseurId, nom: p.nom, part: pourcent, tour: s.tour, montant, trims: 0 };
  if (investisseurId === "dumas") s.qualite += p.regles.qualite_immediate;
  if (investisseurId === "haddad") inv.pdm_depart = s.historique.length ? s.historique[s.historique.length - 1].pdm : 0;
  if (investisseurId === "diallo") inv.scandales_vus = s.scandales || 0;
  s.investisseurs.push(inv);
  return { ok: true, message: `${p.nom} entre au capital : +${eur(montant)} pour ${pourcent} %` };
}

export function multiplicateurDemande(s) {
  return investisseur(s, "orsini") ? personnage("orsini").regles.demande_mul : 1;
}

export function vetoStahl(s, action) {
  if (!investisseur(s, "stahl")) return false;
  return random() < personnage("stahl").regles.proba_veto;
}

export function controlePrixStahl(s, log) {
  const avant = s.prix_precedent;
  const r = personnage("stahl").regles;
  if (!avant || s.decisions.prix >= avant * (1 - r.baisse_prix_veto)) return;
  if (!vetoStahl(s, "baisse_prix")) return;
  s.decisions.prix = Math.round(avant * (1 - r.baisse_prix_veto));
  log.push({ sign: "info", txt: `Victoria Stahl bloque votre baisse de prix au conseil : le prix reste à ${eur(s.decisions.prix)}.` });
}

export function accepterOffreOrsini(s) {
  if (!s.offre_orsini) return;
  s.fin = { gagne: true, score: s.offre_orsini.score,
    raison: `Vous vendez votre entreprise au groupe Orsini. Votre part vous rapporte ${eur(s.offre_orsini.score)}.` };
}

export function refuserOffreOrsini(s) {
  s.offre_orsini = null;
}

export function tickInvestisseurs(s, log) {
  for (const inv of [...(s.investisseurs || [])]) {
    if (!inv.investisseurId) continue;
    const r = personnage(inv.investisseurId).regles;
    inv.trims = (inv.trims || 0) + 1;

    if (inv.investisseurId === "dumas") s.qualite += r.qualite_trim;

    if (inv.investisseurId === "haddad" && !inv.objectif_regle && inv.trims >= r.delai) {
      inv.objectif_regle = true;
      const pdm = s.historique.length ? s.historique[s.historique.length - 1].pdm : 0;
      if (pdm < inv.pdm_depart + r.objectif_pdm_pts / 100) {
        const prises = Math.min(r.parts_penalite, Math.max(0, s.part_detenue - 1));
        s.part_detenue -= prises;
        inv.part += prises;
        ajusterConfiance(s, "haddad", -10, "objectif manqué");
        log.push({ sign: "moins", txt: `Yanis Haddad : objectif de part de marché manqué, il prend ${prises} % de parts en plus.` });
      } else {
        ajusterConfiance(s, "haddad", 15, "objectif atteint");
        log.push({ sign: "plus", txt: "Yanis Haddad : objectif de part de marché atteint, il est ravi." });
      }
    }

    if (inv.investisseurId === "diallo" && (s.scandales || 0) > inv.scandales_vus) {
      inv.investisseurId = null;
      inv.nom = "Parts revendues par Amara Diallo";
      s.notoriete = Math.max(0, s.notoriete - r.retrait_notoriete);
      ajusterConfiance(s, "diallo", -40, "scandale");
      log.push({ sign: "moins", txt: "Amara Diallo se retire de votre capital après le scandale, et le fait savoir." });
    }

    if (inv.investisseurId === "orsini" && !inv.offre_faite && s.tour - inv.tour >= r.rachat_apres) {
      inv.offre_faite = true;
      const score = Math.round(valorisation(s) * r.prime_rachat * s.part_detenue / 100);
      s.offre_orsini = { score };
      log.push({ sign: "info", txt: `Le groupe Orsini propose de racheter votre entreprise. Votre part : ${eur(score)}.` });
    }

    if (inv.investisseurId === "kessel" && !inv.enquete && random() < r.proba_enquete) {
      inv.enquete = true;
      const gel = inv.montant * r.gel_pct;
      s.tresorerie -= gel;
      s.scandales = (s.scandales || 0) + 1;
      if (!s.proces_a_ouvrir) s.proces_a_ouvrir = [];
      s.proces_a_ouvrir.push("enquete_kessel");
      log.push({ sign: "moins", txt: `Enquête sur les fonds de Dimitri Kessel : ${eur(gel)} gelés, et vous êtes mis en cause.` });
    }
  }
}
