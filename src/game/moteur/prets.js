import { fmt } from "../format.js";
import { CONFIG } from "../donnees/config.js";
import { PERSONNAGES, personnage } from "../donnees/personnages.js";
import { ajusterConfiance, estFache } from "./relations.js";
import { equipe_total_fn } from "./marche.js";

export function dette_totale(s) {
  if (!s || !s.prets) return 0;
  return s.prets.reduce((s,p) => s + (p.capital_restant || 0), 0);
}

export function mensualite_annuite(montant, taux, n) {
  if (!n) return 0;
  if (taux <= 0) return montant / n;
  const r = Math.pow(1 + taux, n);
  return montant * taux * r / (r - 1);
}

export function calculerTauxPret(s, montant, duree) {
  const dette = dette_totale(s);
  const base_ref = s.tresorerie + 10000;
  const prime_ratio = Math.min(CONFIG.PRETS.PRIME_DETTE_MAX,
      (dette / base_ref) * 0.006);
  const prime_marche = s.taux_marche_bonus || 0;
  const prime_duree = Math.max(0, (duree - 4) * CONFIG.PRETS.PRIME_DUREE);
  const prime_impayes = (s.impayes_cumules || 0) * CONFIG.PRETS.PRIME_IMPAYE;
  const prime_diff = (s.diff && s.diff.taux_bonus) || 0;
  return CONFIG.PRETS.TAUX_BASE_TRIM + prime_ratio + prime_marche + prime_duree + prime_impayes + prime_diff;
}

export function motifRefus(s, montant) {
  const dette = dette_totale(s);
  if ((s.impayes_cumules || 0) >= CONFIG.PRETS.REFUS_SI_IMPAYES)
    return "Dossier refusé : trop d'impayés récents.";
  if ((dette + montant) > (s.tresorerie + 10000) * CONFIG.PRETS.REFUS_RATIO)
    return "Dossier refusé : vous êtes déjà très endetté.";
  // 4 trim. déficitaires consécutifs ?
  const h = s.historique;
  if (h.length >= CONFIG.PRETS.REFUS_SI_RESULTAT_NEG &&
      h.slice(-CONFIG.PRETS.REFUS_SI_RESULTAT_NEG).every(x => x.benefice < 0))
    return "Dossier refusé : trop de trimestres déficitaires consécutifs.";
  return null;
}

export function conditionsPret(s, montant, duree) {
  const taux = calculerTauxPret(s, montant, duree);
  const mens = mensualite_annuite(montant, taux, duree);
  const total = mens * duree;
  const interets = total - montant;
  const refus = motifRefus(s, montant);
  return { taux, mensualite: mens, total, interets, refus };
}

export function signerPret(s, montant, duree) {
  const c = conditionsPret(s, montant, duree);
  if (c.refus) return { ok: false, raison: c.refus };
  s.prets.push({
    id: Date.now(),
    capital_initial: montant,
    capital_restant: montant,
    taux: c.taux,
    mensualite: c.mensualite,
    trimestres_restants: duree,
    duree_init: duree,
    impayes: 0
  });
  s.tresorerie += montant;
  s.pret_form = null;
  return { ok: true, message: `Prêt signé : +${fmt(montant)} €` };
}

// ---------- Prêts par banquier ----------

const BANQUIERS = PERSONNAGES.filter(p => p.sorte === "banquier").map(p => p.id);

export function banquiersVisibles(s) {
  const seuil = personnage("lazare").regles.seuil_apparition;
  return BANQUIERS.filter(id => id !== "lazare" || s.tresorerie < seuil);
}

const eur = (n) => `${fmt(n)} €`;

export function offrePret(s, banquierId, montant, duree) {
  const b = personnage(banquierId);
  if (!b || b.sorte !== "banquier") return { ok: false, refus: "Banquier inconnu." };
  const r = b.regles;
  if (!banquiersVisibles(s).includes(banquierId))
    return { ok: false, refus: `${b.nom} ne prête qu'aux entreprises presque à court d'argent.` };
  if (!b.vereux && estFache(s, banquierId))
    return { ok: false, refus: `${b.nom} ne veut plus travailler avec vous.` };
  if (montant < r.montant[0] || montant > r.montant[1])
    return { ok: false, refus: `${b.nom} prête entre ${eur(r.montant[0])} et ${eur(r.montant[1])}.` };

  if (!b.vereux) {
    const dette = dette_totale(s);
    const ratio = r.ratio_refus ?? CONFIG.PRETS.REFUS_RATIO;
    if ((dette + montant) > (s.tresorerie + 10000) * ratio)
      return { ok: false, refus: `${b.nom} refuse : vous êtes déjà trop endetté pour lui.` };
    const motif = motifRefus(s, montant);
    if (motif) return { ok: false, refus: motif };
  }

  if (banquierId === "valdez") {
    const total = montant * r.multiple_total;
    return { ok: true, taux: 0, mensualite: null, total,
      conditions: [`Vous reversez ${Math.round(r.pct_ca * 100)} % de votre chiffre d'affaires chaque trimestre.`,
                   `Jusqu'à avoir rendu ${eur(total)} au total.`] };
  }
  if (banquierId === "lazare") {
    const total = montant * r.multiple;
    return { ok: true, taux: Math.pow(r.multiple, 1 / r.echeance_trim) - 1, mensualite: total, total,
      conditions: [`Vous rendez ${eur(total)} en une seule fois dans ${r.echeance_trim} trimestres.`,
                   "Si vous ne payez pas : menaces, scandale dans la presse, puis procès."] };
  }

  const taux = r.taux_fixe ?? Math.max(0, calculerTauxPret(s, montant, duree) + (r.delta_taux || 0));
  const mensualite = mensualite_annuite(montant, taux, duree);
  const conditions = [];
  if (banquierId === "castelnau")
    conditions.push(`Si votre trésorerie passe sous ${eur(montant * r.clause_seuil_pct)}, la banque exige tout le capital restant.`);
  if (banquierId === "moreau")
    conditions.push(`Vous devez embaucher ${r.embauches_requises} personnes dans les ${r.delai} trimestres, sinon pénalité de ${eur(r.penalite)} et taux normal.`);
  return { ok: true, taux, mensualite, total: mensualite * duree, conditions };
}

export function signerPretAvec(s, banquierId, montant, duree, ajustement = 0) {
  const o = offrePret(s, banquierId, montant, duree);
  if (!o.ok) return { ok: false, refus: o.refus };
  const r = personnage(banquierId).regles;
  const p = {
    id: `${banquierId}-${s.tour}-${s.prets.length}`,
    banquierId,
    capital_initial: montant,
    capital_restant: montant,
    taux: Math.max(0, o.taux + ajustement),
    mensualite: o.mensualite,
    trimestres_restants: duree,
    duree_init: duree,
    impayes: 0,
  };
  if (ajustement && o.mensualite && banquierId !== "lazare")
    p.mensualite = mensualite_annuite(montant, p.taux, duree);
  if (banquierId === "valdez") { p.reste_du = o.total; p.capital_restant = o.total; }
  if (banquierId === "lazare") { p.trimestres_restants = r.echeance_trim; p.du = o.total; }
  if (banquierId === "moreau") { p.equipe_depart = equipe_total_fn(s); p.trims_ecoules = 0; }
  s.prets.push(p);
  s.tresorerie += montant;
  return { ok: true, message: `Prêt signé avec ${personnage(banquierId).nom} : +${eur(montant)}` };
}

function impayeClassique(s, p, log, nom) {
  p.impayes = (p.impayes || 0) + 1;
  s.impayes_cumules = (s.impayes_cumules || 0) + 1;
  s.tresorerie -= CONFIG.PRETS.PENALITE_IMPAYE;
  p.taux += CONFIG.PRETS.PENALITE_TAUX_SUP;
  p.mensualite = mensualite_annuite(p.capital_restant, p.taux, Math.max(1, p.trimestres_restants));
  if (p.banquierId) ajusterConfiance(s, p.banquierId, -20, "impayé");
  log.push({ sign: "moins", txt: `Impayé chez ${nom} : pénalité de ${eur(CONFIG.PRETS.PENALITE_IMPAYE)} et taux majoré.` });
  if (p.impayes >= CONFIG.PRETS.SAISIE_APRES_IMPAYES)
    s.fin_pending = { gagne: false, raison: `Saisie : ${nom} a fait saisir vos comptes après des impayés répétés.` };
}

function echeanceAnnuite(s, p, log, nom) {
  const interet = p.capital_restant * p.taux;
  const due = Math.min(p.mensualite, p.capital_restant + interet);
  if (s.tresorerie >= due) {
    s.tresorerie -= due;
    p.capital_restant = Math.max(0, p.capital_restant - (due - interet));
    p.trimestres_restants--;
    if (p.capital_restant < 1) p.capital_restant = 0;
    if (p.banquierId) ajusterConfiance(s, p.banquierId, 3, "échéance payée");
    log.push({ sign: "moins", txt: `Échéance ${nom} : -${eur(due)} (dont ${eur(interet)} d'intérêts)` });
    if (!p.capital_restant) log.push({ sign: "info", txt: `Prêt de ${eur(p.capital_initial)} chez ${nom} remboursé.` });
  } else {
    impayeClassique(s, p, log, nom);
  }
}

export function tickPrets(s, log, ca) {
  if (!s.prets || !s.prets.length) return;
  if (ca === undefined) ca = s.historique.length ? s.historique[s.historique.length - 1].ca : 0;
  for (const p of s.prets) {
    if (p.capital_restant <= 0 || p.en_litige) continue;
    const b = p.banquierId ? personnage(p.banquierId) : null;
    const nom = b ? b.nom : "la banque";
    const r = b ? b.regles : {};

    if (p.banquierId === "lazare") {
      p.trimestres_restants--;
      if (p.trimestres_restants > 0) continue;
      if (s.tresorerie >= p.du) {
        s.tresorerie -= p.du;
        p.capital_restant = 0;
        ajusterConfiance(s, "lazare", 3, "échéance payée");
        log.push({ sign: "moins", txt: `Tony Lazare récupère son argent : -${eur(p.du)}` });
      } else {
        p.en_litige = true;
        p.capital_restant = p.du;
        s.notoriete = Math.max(0, s.notoriete - r.scandale_notoriete);
        s.scandales = (s.scandales || 0) + 1;
        ajusterConfiance(s, "lazare", -20, "impayé");
        if (!s.proces_a_ouvrir) s.proces_a_ouvrir = [];
        s.proces_a_ouvrir.push("recouvrement_lazare");
        log.push({ sign: "moins", txt: "Échéance de Tony Lazare impayée : menaces, scandale dans la presse, et il vous attaque en justice." });
      }
      continue;
    }

    if (p.banquierId === "valdez") {
      const verse = Math.min(Math.max(0, ca) * r.pct_ca, p.reste_du);
      if (verse <= 0) continue;
      s.tresorerie -= verse;
      p.reste_du -= verse;
      p.capital_restant = p.reste_du < 1 ? 0 : p.reste_du;
      ajusterConfiance(s, "valdez", 3, "échéance payée");
      log.push({ sign: "moins", txt: `Marc Valdez prend ${Math.round(r.pct_ca * 100)} % de vos ventes : -${eur(verse)}` });
      continue;
    }

    if (p.banquierId === "castelnau" && (p.exige || s.tresorerie < p.capital_initial * r.clause_seuil_pct)) {
      p.exige = true;
      const due = p.capital_restant * (1 + p.taux);
      if (s.tresorerie >= due) {
        s.tresorerie -= due;
        p.capital_restant = 0;
        log.push({ sign: "moins", txt: `Clause de Castelnau : trésorerie trop basse, il exige tout le capital : -${eur(due)}` });
      } else {
        log.push({ sign: "moins", txt: "Clause de Castelnau : il exige tout le capital restant, et vous ne pouvez pas payer." });
        impayeClassique(s, p, log, nom);
      }
      continue;
    }

    echeanceAnnuite(s, p, log, nom);

    if (p.banquierId === "moreau" && !p.condition_reglee) {
      p.trims_ecoules++;
      if (p.trims_ecoules >= r.delai) {
        p.condition_reglee = true;
        if (equipe_total_fn(s) < p.equipe_depart + r.embauches_requises) {
          s.tresorerie -= r.penalite;
          p.taux = calculerTauxPret(s, p.capital_restant, Math.max(1, p.trimestres_restants));
          p.mensualite = mensualite_annuite(p.capital_restant, p.taux, Math.max(1, p.trimestres_restants));
          ajusterConfiance(s, "moreau", -20, "embauches non tenues");
          log.push({ sign: "moins", txt: `Lina Moreau : embauches non tenues, pénalité de ${eur(r.penalite)} et le prêt passe au taux normal.` });
        }
      }
    }
  }
  s.prets = s.prets.filter(p => p.capital_restant > 0);
}
