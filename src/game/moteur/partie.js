import { genererCollabs } from "./collabs.js";
import { fmt } from "../format.js";
import { coutsInternational, multiplicateurInternational, tickPays } from "./international.js";
import { bonus_equipe, budget_pub_total, calc_force_concurrent, calc_force_joueur, capacite_totale, equipe_total_fn, saisonCourante, salaires_total } from "./marche.js";
import { genDiagnostic, genPresse } from "./presse.js";
import { dette_totale, tickPrets } from "./prets.js";
import { tickProces, declencheurs, ouvrirEnAttente, alertesConcurrence, tirerDenigrement, evenementsJudiciaires } from "./proces.js";
import { tickInvestisseurs, multiplicateurDemande, controlePrixStahl } from "./levees.js";
import { CONFIG } from "../donnees/config.js";
import { random } from "../hasard.js";

export function initPartie(secteurId, nomBoite, dureeId, difficulteId) {
  const sec = CONFIG.SECTEURS[secteurId];
  const duree = CONFIG.DUREES.find(d => d.id === dureeId) || CONFIG.DUREES[1];
  const diff = CONFIG.DIFFICULTES.find(d => d.id === difficulteId) || CONFIG.DIFFICULTES[1];
  const s = {
    nom: nomBoite || "Ma Boîte",
    duree_id: duree.id,
    duree_max: duree.trimestres,
    difficulte_id: diff.id,
    diff: { capital_mul: diff.capital_mul, demande_mul: diff.demande_mul,
            competitor_mul: diff.competitor_mul, taux_bonus: diff.taux_bonus },
    tour: 1,
    secteur: secteurId,
    tresorerie: Math.round(CONFIG.META.CAPITAL_DEPART * diff.capital_mul),
    equipe: { tech: 0, commercial: 0, marketing: 0, operations: 0 },
    qualite: 15,
    notoriete: 800,
    nps: 0,
    decisions: {
      prix: sec.prix_ref,
      pub: { social: 500, seo: 0, influenceur: 0, presse: 500 },
      embauche: { tech: 0, commercial: 0, marketing: 0, operations: 0 },
      invest_produit: 500
    },
    concurrents: {},
    historique: [],
    bilan_dernier: null,
    presse: [],
    dilemme_actif: null,
    relations: {},
    journal_relations: [],
    scandales: 0,
    proces: [],
    proces_a_ouvrir: [],
    alertes: [],
    fautes: {},
    milestones_atteints: [],
    mod_persistent: {},
    prets: [],
    impayes_cumules: 0,
    taux_marche_bonus: 0,
    taux_marche_duree: 0,
    collabs_offertes: [],
    pret_form: null,     // {montant, duree} quand le formulaire est ouvert
    part_detenue: CONFIG.CAPITAL.PART_INITIALE,
    investisseurs: [],
    rachats: [],         // concurrents rachetés
    tours_deficit_apres_dilution: 0,
    levee_form: null,    // {pourcent, type}
    pays_ouverts: {},    // id -> { adoption, tour_ouverture, ca_cumul }
    fin: null
  };
  // équipe de départ selon secteur
  if (secteurId === "appli") s.equipe = { tech: 2, commercial: 0, marketing: 0, operations: 0 };
  else if (secteurId === "ecommerce") s.equipe = { tech: 1, commercial: 1, marketing: 0, operations: 1 };
  else if (secteurId === "food") s.equipe = { tech: 0, commercial: 1, marketing: 0, operations: 3 };
  else if (secteurId === "mode") s.equipe = { tech: 0, commercial: 1, marketing: 1, operations: 1 };

  // concurrents, ajustés selon difficulté
  const cm = diff.competitor_mul;
  for (const [id, c] of Object.entries(CONFIG.CONCURRENTS)) {
    s.concurrents[id] = {
      nom: c.nom, type: c.type, ico: c.ico,
      prix_facteur: c.prix_facteur_init,
      qualite: c.qualite_init * (1 + (cm - 1) * 0.5),
      pub: c.pub_init * cm,
      notoriete: c.notoriete_init * cm,
      cash: c.cash,
      pdm: 0, prix: sec.prix_ref * c.prix_facteur_init,
      alive: true
    };
  }
  genererCollabs(s);
  return s;
}

export function jouerTour(s) {
  if (s.dilemme_actif) return { ok: false, raison: "Répondez au dilemme d'abord" };
  const sec = CONFIG.SECTEURS[s.secteur];
  const d = s.decisions;
  const log = [];
  s.mod = { demande: (s.diff && s.diff.demande_mul) || 1,
                cout: 1, pub_bonus: 1, capacite: 1,
                notoriete_bonus: 0, notoriete_malus: 0,
                nps_bonus: 0, nps_malus: 0, newcomer_now: false };
  s.mod.demande *= multiplicateurDemande(s);
  controlePrixStahl(s, log);

  // --- effets persistants
  const persist = s.mod_persistent || {};
  for (const [k, p] of Object.entries(persist)) {
    if (p.demande_bonus) s.mod.demande *= p.demande_bonus;
    if (p.marge_malus) s.mod.cout *= (2 - p.marge_malus); // malus de marge = coût relatif +
    if (p.cout_malus) s.mod.cout *= p.cout_malus;
    if (p.qualite_malus) s.qualite *= p.qualite_malus;
    if (p.pub_malus) s.mod.pub_bonus *= p.pub_malus;
    if (p.cap_bonus) s.mod.capacite *= p.cap_bonus;
  }

  // --- événement
  let evenement = null;
  if (random() < CONFIG.META.PROBA_EVENEMENT) {
    const dispo = CONFIG.EVENEMENTS.filter(e => !e.condition || e.condition(s));
    if (dispo.length) {
      const e = dispo[Math.floor(random() * dispo.length)];
      const effet_txt = e.effet(s);
      evenement = { titre: e.titre, texte: e.texte, effet: effet_txt, ico: e.ico };
    }
  }

  // --- saison
  const saison = saisonCourante(s.tour);
  const coefSaison = sec.saisonnalite[(s.tour - 1) % 4] * saison.coef_demande / 1.0; // double counting? simplify
  s.mod.demande *= sec.saisonnalite[(s.tour - 1) % 4];

  // --- recrutements/licenciements
  let cout_rh = 0;
  let licencies = s.licencies_dilemme || 0;
  s.licencies_dilemme = 0;
  for (const [p, n] of Object.entries(d.embauche)) {
    if (n > 0) {
      cout_rh += n * CONFIG.COUT_RECRUT;
      s.equipe[p] += n;
      log.push({ sign: "moins", txt: `Embauche ${CONFIG.PROFILS[p].nom} ×${n} : -${fmt(n*CONFIG.COUT_RECRUT)} €` });
    } else if (n < 0) {
      const k = Math.min(-n, s.equipe[p]);
      cout_rh += k * CONFIG.COUT_LICENCIEMENT;
      s.equipe[p] -= k;
      licencies += k;
      if (k > 0) log.push({ sign: "moins", txt: `Licenciement ${CONFIG.PROFILS[p].nom} ×${k} : -${fmt(k*CONFIG.COUT_LICENCIEMENT)} € indemnités` });
    }
  }

  // --- bonus d'équipe
  const boneq = bonus_equipe(s);

  // --- qualité
  const qApport = Math.sqrt(d.invest_produit / 100) * sec.qualite_impact * CONFIG.QUALITE_PAR_INVEST * (1 + boneq.qualite / 30);
  s.qualite = s.qualite * CONFIG.QUALITE_DECAY + qApport;

  // --- force joueur & concurrents par segment
  const forceJ = calc_force_joueur(s, sec, d, boneq);
  s.notoriete = s.notoriete * CONFIG.NOTORIETE_DECAY
                     + forceJ.pub.notoriete_gain
                     + s.mod.notoriete_bonus - s.mod.notoriete_malus;
  if (s.notoriete < 0) s.notoriete = 0;

  // --- concurrents jouent (IA)
  for (const c of Object.values(s.concurrents)) {
    if (!c.alive) continue;
    const recule = c.mise_en_demeure > 0;
    if (c.type === "copieur") {
      const ratio = d.prix / sec.prix_ref;
      // après une mise en demeure ou un procès perdu, il cesse de coller à votre prix
      c.prix_facteur = recule ? Math.max(c.prix_facteur, ratio * 1.2) : c.prix_facteur * 0.55 + ratio * 0.45;
      c.pub = Math.max(1500, budget_pub_total(d) * 0.65);
      c.qualite = c.qualite * 0.94 + 2.5;
    } else if (c.type === "casseur") {
      if (recule) c.prix_facteur = Math.max(0.8, c.prix_facteur);
      else if (c.pdm < 0.2) c.prix_facteur = Math.max(0.55, c.prix_facteur - 0.02);
      c.pub = 1800 + random() * 1000;
      c.qualite = c.qualite * 0.95 + 1.5;
    } else if (c.type === "premium") {
      if (c.pdm < 0.15) c.qualite = Math.min(95, c.qualite + 5);
      c.pub = 3500 + random() * 1500;
      c.qualite = c.qualite * 0.96 + 3;
    } else if (c.type === "geant") {
      c.pub = 5000 + random() * 1500;
      c.qualite = c.qualite * 0.97 + 2.5;
      // réagit lentement : si pdm en baisse 2 tours, augmente pub de +20%
      c.inertie = (c.inertie || 0) + (c.pdm < 0.2 ? 1 : -0.5);
      if (c.inertie > 2) { c.pub *= 1.2; c.inertie = 0; }
    } else if (c.type === "newcomer") {
      c.pub = 2000 + random() * 1500;
      c.qualite = c.qualite * 0.95 + 4;
    }
    if (c.mise_en_demeure > 0) { c.pub *= 0.7; c.mise_en_demeure--; }
    c.notoriete = c.notoriete * 0.88 + c.pub * 0.3;
    const fres = calc_force_concurrent(c, sec, s);
    c._seg = fres.details;
  }

  // --- newcomer apparition
  if (s.mod.newcomer_now && !s.concurrents.newcomer) {
    const nom = CONFIG.NEWCOMER_NOMS[Math.floor(random() * CONFIG.NEWCOMER_NOMS.length)];
    s.concurrents.newcomer = {
      nom: nom, type: "newcomer", ico: "🆕",
      prix_facteur: 0.9, qualite: 35,
      pub: 3000, notoriete: 2000, cash: 60000,
      pdm: 0, prix: sec.prix_ref * 0.9, alive: true, _seg: null
    };
    log.push({ sign: "info", txt: `🆕 Nouvel entrant : ${nom}` });
  }

  // --- calcul PDM par segment, ventes par segment
  const alive_c = Object.values(s.concurrents).filter(c => c.alive);
  let ventes_tot = 0;
  let seg_results = [];
  for (let i = 0; i < sec.segments.length; i++) {
    const seg = sec.segments[i];
    const appeal_j = forceJ.detail_segments[i].appeal;
    const appeals_c = alive_c.map(c => c._seg ? c._seg[i].appeal : 0);
    const total = appeal_j + appeals_c.reduce((a,b)=>a+b, 0);
    const share_j = total > 0 ? appeal_j / total : 0;
    const mul_intl = 1 + multiplicateurInternational(s);
    const taille_seg = sec.demande_base * seg.taille * s.mod.demande * mul_intl *
                        (1 + 0.2 * Math.tanh((total - 1) / 2));
    const ventes_seg = taille_seg * share_j;
    ventes_tot += ventes_seg;
    seg_results.push({ nom: seg.nom, share: share_j, ventes: ventes_seg });
    // attribue aux concurrents aussi
    for (let j = 0; j < alive_c.length; j++) {
      const c = alive_c[j];
      c._shares = c._shares || [];
      c._shares[i] = total > 0 ? appeals_c[j] / total : 0;
    }
  }
  // pdm global joueur et concurrents
  const pdm_j = seg_results.reduce((s,r,i) => s + r.share * sec.segments[i].taille, 0);
  for (const c of alive_c) {
    c.pdm = (c._shares || []).reduce((s, sh, i) => s + sh * sec.segments[i].taille, 0);
  }

  // --- capacité
  const capacite = capacite_totale(s, s.mod.capacite);
  const demande_j = ventes_tot;
  const ventes = Math.min(demande_j, capacite);
  const perdues = Math.max(0, demande_j - capacite);

  // --- finances
  const persist_marge = Object.values(persist).find(p => p.marge_malus)?.marge_malus || 1;
  const ca = ventes * d.prix * persist_marge;
  const cout_var = ventes * sec.cout_unitaire * s.mod.cout * (1 + boneq.cout);
  const salaires = salaires_total(s);
  const budget_pub = budget_pub_total(d);
  const cout_intl = coutsInternational(s);
  const invest = d.invest_produit;
  const charges = cout_var + salaires + budget_pub + cout_rh + cout_intl;
  const resultat = ca - charges;
  const impot = resultat > 0 ? resultat * CONFIG.META.IMPOT_SOCIETE : 0;
  const benefice = resultat - impot;
  s.tresorerie += benefice - invest;

  // --- NPS : évolue vers un target basé sur qualité vs prix et bad buzz
  const target_nps = Math.max(-50, Math.min(80,
      (s.qualite - 30) * 1.4 +
      (sec.prix_ref - d.prix) * (sec.elasticite * 1.2) +
      (s.notoriete / 2000) - 10
  ));
  s.nps = s.nps * CONFIG.NPS_INERTIE + target_nps * (1 - CONFIG.NPS_INERTIE)
             + s.mod.nps_bonus - s.mod.nps_malus;

  // --- diagnostic
  const prevLast = s.historique.length ? s.historique[s.historique.length-1] : null;
  const diag = genDiagnostic(s, {ca, benefice, pdm_j, ventes, perdues, evenement, seg_results, prevLast, sec, d, charges, salaires, cout_var, budget_pub, cout_rh, invest});

  // --- journal
  if (evenement) log.push({ sign: "info", txt: `${evenement.ico} ${evenement.titre} : ${evenement.effet}` });
  log.push({ sign: "info", txt: `${saison.ico} Saison ${saison.nom} (${saison.libel}) : demande ×${(sec.saisonnalite[(s.tour-1)%4]).toFixed(2)}` });
  log.push({ sign: "plus", txt: `Ventes : ${Math.round(ventes)} × ${fmt(d.prix)} € = ${fmt(ca)} €` });
  if (perdues > 50) log.push({ sign: "moins", txt: `⚠ ${Math.round(perdues)} ventes perdues faute de capacité` });
  log.push({ sign: "moins", txt: `Coût produit : -${fmt(cout_var)} €` });
  log.push({ sign: "moins", txt: `Salaires (${equipe_total_fn(s)} pers.) : -${fmt(salaires)} €` });
  if (budget_pub) log.push({ sign: "moins", txt: `Publicité (4 canaux) : -${fmt(budget_pub)} €` });
  if (cout_intl) log.push({ sign: "moins", txt: `Opérations internationales (${Object.keys(s.pays_ouverts).length} marché·s) : -${fmt(cout_intl)} €` });
  if (cout_rh) log.push({ sign: "moins", txt: `RH ponctuel : -${fmt(cout_rh)} €` });
  if (impot) log.push({ sign: "moins", txt: `Impôt sociétés : -${fmt(impot)} €` });
  if (invest) log.push({ sign: "moins", txt: `Investissement produit : -${fmt(invest)} €` });
  log.push({ sign: benefice >= 0 ? "plus" : "moins",
             txt: `Bénéfice net : ${benefice >= 0 ? "+" : ""}${fmt(benefice)} €` });
  log.push({ sign: "info", txt: `Part de marché globale : ${(pdm_j * 100).toFixed(1)} %` });

  // --- international : avance adoption + événements locaux
  if (s.pays_ouverts && Object.keys(s.pays_ouverts).length) {
    tickPays(s, log);
  }

  // --- remboursement des prêts (après le bénéfice d'exploitation)
  tickPrets(s, log, ca);
  tickInvestisseurs(s, log);
  tickProces(s, log);
  const pdm_prec = s.historique.length ? s.historique[s.historique.length - 1].pdm : 0;
  declencheurs(s, { licencies, gain_pdm: s.historique.length ? pdm_j - pdm_prec : 0 }, log);
  ouvrirEnAttente(s, log);
  alertesConcurrence(s);
  tirerDenigrement(s);
  evenementsJudiciaires(s, log, ca);
  s.prix_precedent = d.prix;

  // --- tick taux marché
  if (s.taux_marche_duree > 0) {
    s.taux_marche_duree--;
    if (s.taux_marche_duree <= 0) s.taux_marche_bonus = 0;
  }

  // --- historique
  s.historique.push({
    tour: s.tour,
    ca, benefice, tresorerie: s.tresorerie,
    pdm: pdm_j, ventes: Math.round(ventes),
    nps: s.nps, qualite: s.qualite, notoriete: s.notoriete,
    dette: dette_totale(s)
  });
  s.bilan_dernier = { log, evenement, ca, benefice, ventes: Math.round(ventes), pdm: pdm_j,
                           seg_results, diag, perdues, saison,
                           collabs: s.collabs_resultats || [] };
  s.collabs_resultats = [];

  // --- presse
  s.presse.unshift(genPresse(s));
  if (s.presse.length > 10) s.presse.length = 10;

  // --- milestones
  const reach = [];
  for (const m of CONFIG.MILESTONES) {
    if (!s.milestones_atteints.includes(m.id) && m.check(s)) {
      s.milestones_atteints.push(m.id);
      reach.push(m);
    }
  }
  s.bilan_dernier.milestones_new = reach;

  // --- tick persistents
  for (const [k, p] of Object.entries(persist)) {
    p.duree--;
    if (p.duree <= 0) delete persist[k];
  }

  // --- reset embauches ponctuelles
  for (const p of Object.keys(d.embauche)) d.embauche[p] = 0;

  // --- vérification perte de contrôle (parts < 50% + mauvaise perf)
  if (s.part_detenue < CONFIG.CAPITAL.SEUIL_CONTROLE) {
    if (benefice < 0) s.tours_deficit_apres_dilution++;
    else s.tours_deficit_apres_dilution = 0;
    if (s.tours_deficit_apres_dilution >= CONFIG.CAPITAL.TOURS_RISQUE_PERTE) {
      s.fin_pending = { gagne: false, raison: `Perte de contrôle : les investisseurs (${(100-s.part_detenue).toFixed(0)}% du capital) votent votre éviction après ${CONFIG.CAPITAL.TOURS_RISQUE_PERTE} trimestres déficitaires.` };
    }
  }

  // --- fin de partie
  if (s.fin_pending) { s.fin = s.fin_pending; delete s.fin_pending; }
  else if (s.tresorerie < 0) {
    s.fin = { gagne: false, raison: "Faillite : trésorerie négative, impossible de payer les charges." };
  } else if (s.duree_id !== "sandbox" && s.tour >= s.duree_max) {
    const valo_brut = valorisation(s);
    const score = Math.round(valo_brut * s.part_detenue / 100);
    const annees = (s.duree_max / 4).toFixed(0);
    s.fin = { gagne: true, score,
                   raison: `Fin des ${annees} ans. Valorisation : ${fmt(valo_brut)} € × ${s.part_detenue.toFixed(0)}% = ${fmt(score)} €.` };
  }

  // --- dilemme ?
  if (!s.fin && random() < CONFIG.META.PROBA_DILEMME && s.tour >= 2) {
    const dispo = CONFIG.DILEMMES.filter(d => !s.dilemmes_vus || !s.dilemmes_vus.includes(d.id));
    if (dispo.length) {
      s.dilemme_actif = dispo[Math.floor(random() * dispo.length)].id;
    }
  }

  // --- offres de collab pour le tour suivant
  if (!s.fin) genererCollabs(s);

  s.tour++;
  delete s.mod;
  return { ok: true };
}

export function repondreDilemme(s, iChoix) {
  const d = dilemmeActif(s);
  if (!d) return "";
  const choix = d.choix[iChoix];
  if (choix.pre) choix.pre(s);
  const retour = choix.effet(s);
  s.dilemmes_vus = s.dilemmes_vus || [];
  s.dilemmes_vus.push(d.id);
  // ajoute au bilan
  if (s.bilan_dernier) {
    s.bilan_dernier.dilemme_resultat = { titre: d.titre, choix: choix.label, retour };
  }
  s.dilemme_actif = null;
  // revérifier fin de partie (sur trésorerie)
  if (s.tresorerie < 0) {
    s.fin = { gagne: false, raison: "Faillite suite à décision stratégique." };
  }
  return retour;
}

export function dilemmeActif(s) {
  return s.dilemme_actif ? CONFIG.DILEMMES.find(x => x.id === s.dilemme_actif) || null : null;
}

export function valorisation(s) {
  if (!s.historique.length) return s.tresorerie - dette_totale(s);
  const q4 = s.historique.slice(-4);
  const ben4 = q4.reduce((s,h) => s + h.benefice, 0);
  const ca4 = q4.reduce((s,h) => s + h.ca, 0);
  const brut = Math.max(ben4 * 6, ca4 * 1.2, 0);
  return brut + s.tresorerie - dette_totale(s);
}

export function previewTour(s) {
  if (!s) return null;
  const sec = CONFIG.SECTEURS[s.secteur];
  const d = s.decisions;
  const boneq = bonus_equipe(s);
  // approxime effet pub sans variance
  let budget_eff = 0, notoriete_gain = 0;
  for (const [canal, montant] of Object.entries(d.pub)) {
    if (montant <= 0) continue;
    const cfg = CONFIG.CANAUX_PUB[canal];
    const aff = cfg.affinite[s.secteur] || 1;
    const bonus_mkt = 1 + boneq.pub;
    budget_eff += montant * cfg.efficacite * aff * bonus_mkt;
    notoriete_gain += montant * cfg.notoriete_ratio * aff * bonus_mkt;
  }
  const eff_pub_j = Math.sqrt((budget_eff + 500) / (CONFIG.PUB_REF + 500));
  const qualite_boostee = s.qualite * (1 + boneq.qualite / 50);
  // estimation simple sans événement
  const forces = sec.segments.map(seg => {
    const appeal = Math.pow(seg.prix_ideal / d.prix, seg.sensib_prix)
                  * (1 + seg.poids_qualite * (qualite_boostee / 100))
                  * (1 + seg.poids_marque * (s.notoriete / 25000))
                  * eff_pub_j * (1 + boneq.vente);
    return { seg, appeal };
  });
  // concurrents en l'état actuel
  const concs_appeals = Object.values(s.concurrents).filter(c=>c.alive).map(c => {
    const eff_pub_c = Math.sqrt((c.pub + 500) / (CONFIG.PUB_REF + 500));
    return sec.segments.map(seg => Math.pow(seg.prix_ideal / c.prix, seg.sensib_prix)
                  * (1 + seg.poids_qualite * (c.qualite / 100))
                  * (1 + seg.poids_marque * (c.notoriete / 25000)) * eff_pub_c);
  });
  let ventes = 0;
  for (let i = 0; i < sec.segments.length; i++) {
    const seg = sec.segments[i];
    const sumC = concs_appeals.reduce((s,a) => s + a[i], 0);
    const total = forces[i].appeal + sumC;
    const share = total > 0 ? forces[i].appeal / total : 0;
    const saison_coef = sec.saisonnalite[(s.tour - 1) % 4];
    const taille = sec.demande_base * seg.taille * saison_coef * (1 + 0.2 * Math.tanh((total-1)/2));
    ventes += taille * share;
  }
  const cap = capacite_totale(s);
  const ventes_eff = Math.min(ventes, cap);
  const ca = ventes_eff * d.prix;
  const cout_var = ventes_eff * sec.cout_unitaire * (1 + boneq.cout);
  const salaires = salaires_total(s);
  const budget_pub = budget_pub_total(d);
  let cout_rh = 0;
  for (const [p, n] of Object.entries(d.embauche)) {
    if (n > 0) cout_rh += n * CONFIG.COUT_RECRUT;
    else if (n < 0) cout_rh += Math.min(-n, s.equipe[p]) * CONFIG.COUT_LICENCIEMENT;
  }
  const charges = cout_var + salaires + budget_pub + cout_rh;
  const resultat = ca - charges;
  const impot = resultat > 0 ? resultat * CONFIG.META.IMPOT_SOCIETE : 0;
  const benefice = resultat - impot;
  return { ventes: Math.round(ventes_eff), ca, benefice, charges, invest: d.invest_produit,
            cap, demande: Math.round(ventes), saturation: ventes > cap };
}
