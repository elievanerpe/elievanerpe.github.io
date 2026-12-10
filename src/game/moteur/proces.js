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
const ALERTE_DELAI = 4;          // une même alerte ne revient pas avant 4 trimestres
const ALERTE_DELAI_COPIE = 8;    // le copieur copie en continu : on ne le signale que tous les deux ans
const RECUL_TRIMS = 4;           // un concurrent mis en demeure ou condamné recule un an
const PREUVES_SANS_ALERTE = -0.5; // attaquer sans indice solide : dossier plus faible
const PROBA_EVENEMENT = 0.15, EVENEMENT_DELAI = 6;
const MOTIFS = ["contrefacon", "denigrement", "prix_predateurs"];
const ALERTE_DU_MOTIF = { contrefacon: "copie", denigrement: "denigrement", prix_predateurs: "prix_predateurs" };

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
    if (gagne) {
      montant = p.ctx && p.ctx.montant ? p.ctx.montant : entre(t.gain);
      s.tresorerie += montant; s.notoriete += t.notoriete;
      const c = p.concurrentId && s.concurrents && s.concurrents[p.concurrentId];
      if (c) c.mise_en_demeure = Math.max(c.mise_en_demeure || 0, RECUL_TRIMS);
    }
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
    : (p.ctx && p.ctx.montant) || milieu(t.gain);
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
  const ajouter = (type, cid) => {
    if (alerteBloquee(s, type, cid)) return;
    noterAlerte(s, type, cid);
    s.alertes.push({ id: `${type}-${cid}-${s.tour}`, type, concurrentId: cid, tour: s.tour });
  };
  for (const [cid, c] of Object.entries(s.concurrents || {})) {
    if (!c.alive || c.mise_en_demeure > 0) continue;
    const prixJ = s.decisions.prix;
    if (c.type === "copieur" && Math.abs(c.prix - prixJ) / prixJ < 0.05 && c.qualite >= 0.9 * s.qualite) ajouter("copie", cid);
    if (c.type === "casseur" && c.prix_facteur < 0.6) ajouter("prix_predateurs", cid);
  }
  return s.alertes;
}

function alerteBloquee(s, type, cid) {
  const derniere = (s.alertes_vues || {})[`${type}-${cid}`];
  return (s.alertes || []).some(a => a.type === type && a.concurrentId === cid)
    || liste(s).some(p => p.concurrentId === cid && p.statut !== "clos" && p.alerte === type)
    || (derniere !== undefined && s.tour - derniere < (type === "copie" ? ALERTE_DELAI_COPIE : ALERTE_DELAI));
}
function noterAlerte(s, type, cid) {
  if (!s.alertes_vues) s.alertes_vues = {};
  s.alertes_vues[`${type}-${cid}`] = s.tour;
}

export function tirerDenigrement(s) {
  const vivants = Object.entries(s.concurrents || {}).filter(([, c]) => c.alive && !(c.mise_en_demeure > 0));
  if (!vivants.length || random() >= PROBA_DENIGREMENT) return null;
  const [cid] = vivants[Math.floor(random() * vivants.length)];
  if (!s.alertes) s.alertes = [];
  if (alerteBloquee(s, "denigrement", cid)) return null;
  noterAlerte(s, "denigrement", cid);
  const a = { id: `denigrement-${cid}-${s.tour}`, type: "denigrement", concurrentId: cid, tour: s.tour };
  s.alertes.push(a);
  return a;
}

const TYPE_ALERTE = { copie: "contrefacon", prix_predateurs: "prix_predateurs", denigrement: "denigrement",
  impaye: "client_impaye", fournisseur: "fournisseur_retard" };
// part de la somme en jeu obtenue quand la mise en demeure suffit
const MISE_EN_DEMEURE_PART = { impaye: 1, fournisseur: 0.5 };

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
  let montant = 0;
  if (succes && a.concurrentId) s.concurrents[a.concurrentId].mise_en_demeure = MISE_EN_DEMEURE_TRIMS;
  if (succes && MISE_EN_DEMEURE_PART[a.type]) {
    montant = Math.round(((a.ctx && a.ctx.montant) || 0) * MISE_EN_DEMEURE_PART[a.type]);
    s.tresorerie += montant;
  }
  return { succes, montant, type: a.type };
}

export function assigner(s, alerteId) {
  const a = retirerAlerte(s, alerteId);
  if (!a) return null;
  const p = declencherProces(s, TYPE_ALERTE[a.type], a.ctx || {});
  if (a.concurrentId) p.concurrentId = a.concurrentId;
  p.alerte = a.type;
  return p;
}

// ---------- Attaquer un concurrent de sa propre initiative ----------

const dejaAttaque = (s, cid, typeId) =>
  liste(s).some(p => p.concurrentId === cid && p.typeId === typeId && p.statut !== "clos");

// Les motifs possibles contre un concurrent, avec les chances estimées (avocat standard non compris).
export function motifsAttaque(s, cid) {
  return MOTIFS.filter(typeId => !dejaAttaque(s, cid, typeId)).map(typeId => {
    const t = typeProces(typeId);
    const alerte = (s.alertes || []).find(a => a.concurrentId === cid && a.type === ALERTE_DU_MOTIF[typeId]);
    const preuves = t.preuves + (alerte ? 0 : PREUVES_SANS_ALERTE);
    const proba = Math.min(0.95, Math.max(0.05, t.chances_base + preuves * 0.25));
    return { typeId, titre: t.procedure, indice: !!alerte, proba };
  });
}

export function attaquerConcurrent(s, cid, typeId) {
  const c = s.concurrents && s.concurrents[cid];
  if (!c || !c.alive || !MOTIFS.includes(typeId) || dejaAttaque(s, cid, typeId)) return null;
  const alerte = (s.alertes || []).find(a => a.concurrentId === cid && a.type === ALERTE_DU_MOTIF[typeId]);
  if (alerte) return assigner(s, alerte.id);
  const p = declencherProces(s, typeId, {});
  p.concurrentId = cid;
  p.alerte = ALERTE_DU_MOTIF[typeId];
  p.preuves += PREUVES_SANS_ALERTE;
  return p;
}

// ---------- Affaires tirées au hasard : clients, fournisseurs, marques, distributeurs ----------

const EVENEMENTS = {
  impaye: (s, ca) => ({ alerte: { type: "impaye", ctx: { montant: Math.min(25000, Math.max(3000, Math.round(ca * 0.15 / 500) * 500)) } } }),
  fournisseur: () => ({ alerte: { type: "fournisseur", ctx: { montant: entre([5000, 20000]) } } }),
  marque: () => ({ proces: "marque_proche" }),
  rupture: () => ({ proces: "rupture_brutale" }),
};

export function evenementsJudiciaires(s, log, ca = 0) {
  if (s.tour < 3 || random() >= PROBA_EVENEMENT) return null;
  if (!s.evenements_vus) s.evenements_vus = {};
  const libres = Object.keys(EVENEMENTS).filter(k => {
    const vu = s.evenements_vus[k];
    return vu === undefined || s.tour - vu >= EVENEMENT_DELAI;
  });
  if (!libres.length) return null;
  const cle = libres[Math.floor(random() * libres.length)];
  s.evenements_vus[cle] = s.tour;
  const e = EVENEMENTS[cle](s, ca);
  if (e.alerte) {
    if (!s.alertes) s.alertes = [];
    s.alertes.push({ id: `${e.alerte.type}-${s.tour}`, tour: s.tour, ...e.alerte });
    log.push({ sign: "info", txt: "Nouvelle affaire à régler dans l'onglet Tribunal." });
  } else {
    declencherProces(s, e.proces, {});
    log.push({ sign: "moins", txt: `Nouveau procès : ${typeProces(e.proces).titre}. Choisissez un avocat dans l'onglet Tribunal.` });
  }
  return cle;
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
