// Négociation en dialogue avec un banquier ou un investisseur.
// L'état s.negociation ne contient que des données sérialisables.

import { personnage } from "../donnees/personnages.js";
import { random } from "../hasard.js";
import { confiance, ajusterConfiance, estFache } from "./relations.js";
import { offrePret, signerPretAvec } from "./prets.js";
import { offreLevee, signerLeveeAvec } from "./levees.js";

const AJUST_TAUX = -0.003;
const AJUST_PRIME = 0.1;

const OPTIONS = [
  { id: "accepter", label: "Accepter" },
  { id: "contre", label: "Contre-proposer" },
  { id: "partir", label: "Partir" },
];

export function probaContre(s, personnageId) {
  const h = s.historique || [];
  const ben4 = h.slice(-4).reduce((a, x) => a + (x.benefice || 0), 0);
  const p = 0.2 + (confiance(s, personnageId) - 50) / 100 + (h.length && ben4 > 0 ? 0.2 : 0);
  return Math.round(Math.min(0.9, Math.max(0.05, p)) * 1000) / 1000;
}

function calculerOffre(s, p, demande) {
  return p.sorte === "banquier"
    ? offrePret(s, p.id, demande.montant, demande.duree)
    : offreLevee(s, p.id, demande.pourcent);
}

function signer(s, n, ajustement) {
  const p = personnage(n.personnageId);
  const d = n.demande;
  return p.sorte === "banquier"
    ? signerPretAvec(s, p.id, d.montant, d.duree, ajustement)
    : signerLeveeAvec(s, p.id, d.pourcent, ajustement);
}

export function ouvrirNegociation(s, personnageId, demande) {
  const p = personnage(personnageId);
  const offre = calculerOffre(s, p, demande);
  if (!offre.ok) {
    s.negociation = null;
    return { replique: offre.refus, options: [], offre };
  }
  s.negociation = { personnageId, demande: { ...demande }, offre, etape: "ouverte" };
  return { replique: p.repliques.ouverture, options: OPTIONS, offre };
}

export function repondreNegociation(s, optionId) {
  const n = s.negociation;
  if (!n) return { message: "Aucune discussion en cours.", signe: false };
  const p = personnage(n.personnageId);

  if (optionId === "partir") {
    s.negociation = null;
    return { message: `Vous quittez le bureau de ${p.nom}.`, signe: false };
  }

  if (optionId === "accepter") {
    const r = signer(s, n, 0);
    s.negociation = null;
    return r.ok ? { message: r.message, signe: true } : { message: r.refus, signe: false };
  }

  // contre-proposition
  const benali = p.id === "benali" || p.regles.negociation_sure;
  const reussi = benali || random() < probaContre(s, p.id);
  if (reussi) {
    let ajustement = p.sorte === "banquier" ? AJUST_TAUX : AJUST_PRIME / p.regles.prime_valo;
    if (benali) ajustement /= 2;
    const r = signer(s, n, ajustement);
    s.negociation = null;
    if (!r.ok) return { message: r.refus, signe: false };
    return { message: `${p.repliques.succes} ${r.message}`, signe: true };
  }

  ajusterConfiance(s, p.id, -5, "contre-proposition refusée");
  if (p.id === "castelnau" || (!p.vereux && estFache(s, p.id))) {
    s.negociation = null;
    return { message: p.repliques.echec, signe: false };
  }
  n.etape = "ouverte";
  return { message: p.repliques.echec, signe: false };
}
