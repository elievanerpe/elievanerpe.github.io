// Procès : déclenchement, avocats, trimestres, verdict, amiable, appel, alertes.
// Tout ce qui est stocké dans l'état est sérialisable.

import { fmt } from "../format.js";
import { random } from "../hasard.js";
import { personnage } from "../donnees/personnages.js";
import { typeProces } from "../donnees/proces.js";

const eur = (n) => `${fmt(n)} €`;
const entre = ([a, b]) => Math.round(a + random() * (b - a));
const milieu = ([a, b]) => (a + b) / 2;

const AMIABLE_PART = 0.6, AMIABLE_PROBA = 0.6;
const APPEL_COUT = 6000, APPEL_DUREE = 2, APPEL_MALUS = 0.05;
const MISE_EN_DEMEURE_COUT = 800, MISE_EN_DEMEURE_PROBA = 0.5, MISE_EN_DEMEURE_TRIMS = 4;
const PROBA_DENIGREMENT = 0.05;

function liste(s) { if (!s.proces) s.proces = []; return s.proces; }
const trouver = (s, id) => liste(s).find(p => p.id === id) || null;

export function declencherProces(s, typeId, ctx = {}) {
  const t = typeProces(typeId);
  const p = {
    id: `${typeId}-${s.tour}-${liste(s).length}`,
    typeId,
    statut: "choix_avocat",
    avocatId: null,
    duree: entre(t.duree),
    ecoule: 0,
    preuves: t.preuves,
    frais_payes: 0,
    appel_fait: false,
    tour_ouverture: s.tour,
    ctx: { ...ctx },
  };
  s.proces.push(p);
  return p;
}

export function choisirAvocat(s, procesId, avocatId) {
  const p = trouver(s, procesId);
  const a = personnage(avocatId);
  if (!p || p.statut !== "choix_avocat" || !a || a.sorte !== "avocat") return { ok: false };
  p.avocatId = avocatId;
  p.statut = "en_cours";
  return { ok: true };
}

export function probaGagner(s, p) {
  const t = typeProces(p.typeId);
  const bonus = p.avocatId ? personnage(p.avocatId).regles.bonus : 0;
  const base = t.chances_base - (p.statut === "appel" ? APPEL_MALUS : 0);
  return Math.min(0.95, Math.max(0.05, base + bonus + p.preuves * 0.25));
}

function rendreVerdict(s, p, log) {
  const t = typeProces(p.typeId);
  const gagne = random() < probaGagner(s, p);
  let montant = 0;
  const appel = p.statut === "appel";

  if (t.contre_joueur) {
    if (gagne) {
      if (t.remboursement_frais) montant = Math.round(p.frais_payes * t.remboursement_frais);
      if (p.typeId === "enquete_kessel") montant = p.ctx.gel || 0;
      if (p.typeId === "recouvrement_lazare") montant = -(p.ctx.capital || 0);
      if (appel && p.verdict && p.verdict.montant < 0) montant -= p.verdict.montant; // on récupère la condamnation
      s.tresorerie += montant;
      s.notoriete += t.notoriete;
    } else if (!appel) {
      montant = -(p.typeId === "recouvrement_lazare" ? (p.ctx.du || 0) : entre(t.sanction));
      s.tresorerie += montant;
      s.notoriete = Math.max(0, s.notoriete - t.notoriete);
      s.scandales = (s.scandales || 0) + 1;
    } else {
      s.notoriete = Math.max(0, s.notoriete - t.notoriete);
    }
    if (p.typeId === "recouvrement_lazare") retirerPretLitige(s, p);
  } else {
    if (gagne) { montant = entre(t.gain); s.tresorerie += montant; s.notoriete += t.notoriete; }
    else s.notoriete = Math.max(0, s.notoriete - t.notoriete);
  }

  p.verdict = { gagne, montant, appel };
  p.statut = "verdict";
  p.tour_verdict = s.tour;
  const issue = gagne ? "gagné" : "perdu";
  const argent = montant > 0 ? ` (+${eur(montant)})` : montant < 0 ? ` (-${eur(-montant)})` : "";
  log.push({ sign: gagne ? "plus" : "moins", txt: `Verdict${appel ? " en appel" : ""} : procès « ${t.titre} » ${issue}${argent}.` });
}

export function tickProces(s, log) {
  for (const p of liste(s)) {
    if (p.statut === "verdict") {
      if (s.tour > p.tour_verdict) p.statut = "clos";
      continue;
    }
    if (p.statut === "clos") continue;
    if (p.statut === "choix_avocat") {
      p.avocatId = "avocat_jeune";
      p.statut = "en_cours";
      log.push({ sign: "info", txt: `Sans choix de votre part, Maître Inès Lefort défend le dossier « ${typeProces(p.typeId).titre} ».` });
    }
    const frais = personnage(p.avocatId).regles.frais_trim;
    s.tresorerie -= frais;
    p.frais_payes += frais;
    p.ecoule++;
    log.push({ sign: "moins", txt: `Frais d'avocat (${personnage(p.avocatId).nom}) : -${eur(frais)}` });
    const fin = p.statut === "appel" ? p.fin_appel : p.duree;
    if (p.ecoule >= fin) rendreVerdict(s, p, log);
  }
}

// Procès demandés par d'autres modules (prêt de Lazare, enquête Kessel, événement aux États-Unis).
export function ouvrirEnAttente(s, log) {
  for (const demande of (s.proces_a_ouvrir || []).splice(0)) {
    const typeId = typeof demande === "string" ? demande : demande.typeId;
    declencherProces(s, typeId, ctxPour(s, typeId, demande.pretId));
    log.push({ sign: "moins", txt: `Nouveau procès : ${typeProces(typeId).titre}. Choisissez un avocat dans l'onglet Tribunal.` });
  }
}

function ctxPour(s, typeId, pretId) {
  if (typeId === "recouvrement_lazare") {
    const pret = (s.prets || []).find(x => x.banquierId === "lazare" && x.en_litige && (!pretId || x.id === pretId));
    return pret ? { du: pret.du, capital: pret.capital_initial, pretId: pret.id } : {};
  }
  if (typeId === "enquete_kessel") {
    const inv = (s.investisseurs || []).find(i => i.investisseurId === "kessel");
    return inv ? { gel: inv.montant * personnage("kessel").regles.gel_pct } : {};
  }
  return {};
}

// Un prêt de Lazare en litige ne disparaît qu'avec son propre procès.
function retirerPretLitige(s, p) {
  const id = p.ctx && p.ctx.pretId;
  s.prets = (s.prets || []).filter(x => !(x.banquierId === "lazare" && x.en_litige && (!id || x.id === id)));
}

export function peutProposerAmiable(s, p) {
  return !!p && (p.statut === "choix_avocat" || p.statut === "en_cours") && p.amiable_tour !== s.tour;
}

export function proposerAmiable(s, procesId) {
  const p = trouver(s, procesId);
  if (!p || p.statut === "clos" || p.statut === "verdict") return { accepte: false, cout: 0 };
  if (p.statut === "appel") return { accepte: false, cout: 0, raison: "L'appel est lancé : il faut attendre la décision de la cour." };
  if (p.amiable_tour === s.tour) return { accepte: false, cout: 0, raison: "L'autre partie a déjà refusé ce trimestre. Réessayez au prochain." };
  const t = typeProces(p.typeId);
  const base = t.contre_joueur
    ? (p.typeId === "recouvrement_lazare" ? (p.ctx.du || 0) : milieu(t.sanction))
    : milieu(t.gain);
  const cout = AMIABLE_PART * base;
  if (t.contre_joueur && s.tresorerie < cout) return { accepte: false, cout, raison: `Trésorerie insuffisante pour payer ${eur(cout)}.` };
  const accepte = random() < AMIABLE_PROBA;
  if (accepte) {
    // contre le joueur : il paie ; procès lancé par le joueur : il reçoit
    s.tresorerie += t.contre_joueur ? -cout : cout;
    if (p.typeId === "recouvrement_lazare") retirerPretLitige(s, p);
    p.statut = "clos";
    p.verdict = { gagne: null, montant: t.contre_joueur ? -cout : cout, amiable: true };
  } else {
    p.amiable_tour = s.tour;
  }
  return { accepte, cout };
}

export function faireAppel(s, procesId) {
  const p = trouver(s, procesId);
  if (!p || p.statut !== "verdict") return { ok: false, raison: "Pas de jugement à contester." };
  if (p.verdict.gagne) return { ok: false, raison: "Vous avez gagné : pas besoin de faire appel." };
  if (p.appel_fait) return { ok: false, raison: "Vous avez déjà fait appel une fois." };
  if (s.tresorerie < APPEL_COUT) return { ok: false, raison: `Trésorerie insuffisante : l'appel coûte ${eur(APPEL_COUT)}.` };
  s.tresorerie -= APPEL_COUT;
  p.appel_fait = true;
  p.statut = "appel";
  p.fin_appel = p.ecoule + APPEL_DUREE;
  return { ok: true };
}

// ---------- Alertes de concurrence ----------

export function alertesConcurrence(s) {
  if (!s.alertes) s.alertes = [];
  const existe = (type, cid) => s.alertes.some(a => a.type === type && a.concurrentId === cid)
    || liste(s).some(p => p.concurrentId === cid && p.statut !== "clos" && p.alerte === type);
  const ajouter = (type, cid) => {
    if (existe(type, cid)) return;
    s.alertes.push({ id: `${type}-${cid}-${s.tour}`, type, concurrentId: cid, tour: s.tour });
  };
  for (const [cid, c] of Object.entries(s.concurrents || {})) {
    if (!c.alive) continue;
    const prixJ = s.decisions.prix;
    if (c.type === "copieur" && Math.abs(c.prix - prixJ) / prixJ < 0.05 && c.qualite >= 0.9 * s.qualite) ajouter("copie", cid);
    if (c.type === "casseur" && c.prix_facteur < 0.6) ajouter("prix_predateurs", cid);
  }
  return s.alertes;
}

export function tirerDenigrement(s) {
  const vivants = Object.entries(s.concurrents || {}).filter(([, c]) => c.alive);
  if (!vivants.length || random() >= PROBA_DENIGREMENT) return null;
  const [cid] = vivants[Math.floor(random() * vivants.length)];
  if (!s.alertes) s.alertes = [];
  if (s.alertes.some(a => a.type === "denigrement" && a.concurrentId === cid)) return null;
  const a = { id: `denigrement-${cid}-${s.tour}`, type: "denigrement", concurrentId: cid, tour: s.tour };
  s.alertes.push(a);
  return a;
}

const TYPE_ALERTE = { copie: "contrefacon", prix_predateurs: "prix_predateurs", denigrement: "denigrement" };

function retirerAlerte(s, alerteId) {
  const a = (s.alertes || []).find(x => x.id === alerteId);
  if (a) s.alertes = s.alertes.filter(x => x.id !== alerteId);
  return a;
}

export function envoyerMiseEnDemeure(s, alerteId) {
  if (!(s.alertes || []).some(x => x.id === alerteId)) return { succes: false };
  if (s.tresorerie < MISE_EN_DEMEURE_COUT) return { succes: false, raison: `Trésorerie insuffisante : la mise en demeure coûte ${eur(MISE_EN_DEMEURE_COUT)}.` };
  const a = retirerAlerte(s, alerteId);
  s.tresorerie -= MISE_EN_DEMEURE_COUT;
  const succes = random() < MISE_EN_DEMEURE_PROBA;
  if (succes) s.concurrents[a.concurrentId].mise_en_demeure = MISE_EN_DEMEURE_TRIMS;
  return { succes };
}

export function assigner(s, alerteId) {
  const a = retirerAlerte(s, alerteId);
  if (!a) return null;
  const p = declencherProces(s, TYPE_ALERTE[a.type], {});
  p.concurrentId = a.concurrentId;
  p.alerte = a.type;
  return p;
}

export function ignorerAlerte(s, alerteId) {
  retirerAlerte(s, alerteId);
}

// ---------- Déclencheurs automatiques (appelés à chaque trimestre) ----------

export function declencheurs(s, ctx, log) {
  if (!s.fautes) s.fautes = {};
  const f = s.fautes;
  const ouvrir = (typeId, cle) => {
    f[cle] = "jugee";
    declencherProces(s, typeId, {});
    log.push({ sign: "moins", txt: `Nouveau procès : ${typeProces(typeId).titre}. Choisissez un avocat dans l'onglet Tribunal.` });
  };
  if (f.greenwash === true && random() < 0.25) ouvrir("pub_trompeuse", "greenwash");
  const compo = s.mod_persistent && s.mod_persistent.compo_eco;
  if (compo && f.compo_eco !== "jugee" && random() < 0.15) ouvrir("produit_defectueux", "compo_eco");
  if (!compo && f.compo_eco === "jugee") delete f.compo_eco; // nouvelle adoption = nouvelle faute possible
  if ((ctx.licencies || 0) >= 2 && random() < 0.3) ouvrir("prudhommes", `licenciements_${s.tour}`);
  if (ctx.gain_pdm > 0.08 && random() < 0.1
      && !liste(s).some(p => p.typeId === "concurrence_deloyale_abusive" && p.statut !== "clos"))
    ouvrir("concurrence_deloyale_abusive", `abusive_${s.tour}`);
}
