import { fmt } from "../format.js";
import { random } from "../hasard.js";

export const CONFIG = {
  META: {
    TRIMESTRES: 20,          // défaut si pas choisi
    CAPITAL_DEPART: 50000,
    IMPOT_SOCIETE: 0.25,
    PROBA_EVENEMENT: 0.55,
    PROBA_DILEMME: 0.25,
    NEWCOMER_TOUR_MIN: 7,
    NEWCOMER_PROBA: 0.15
  },

  DUREES: [
    { id: "sprint",   nom: "Sprint",   sub: "3 ans · 12 trim.", trimestres: 12, desc: "Pression maximale, chaque choix compte." },
    { id: "standard", nom: "Classique", sub: "5 ans · 20 trim.", trimestres: 20, desc: "Durée recommandée pour une partie complète." },
    { id: "marathon", nom: "Marathon",  sub: "10 ans · 40 trim.", trimestres: 40, desc: "Vraie trajectoire de croissance et d'empire." },
    { id: "sandbox",  nom: "Sandbox",   sub: "∞ trimestres", trimestres: 999, desc: "Pas de limite. Finissez quand vous voulez." }
  ],

  DIFFICULTES: [
    { id: "facile",    nom: "Détente",    ico: "🌱", sub: "Plus de marge",       desc: "Capital +40%, marché porteur, concurrence douce, prêts avantageux.",
      capital_mul: 1.4, demande_mul: 1.18, competitor_mul: 0.75, taux_bonus: -0.004 },
    { id: "normal",    nom: "Équilibré",  ico: "⚖️", sub: "La vraie expérience", desc: "Paramètres standards, calibrés pour un défi juste.",
      capital_mul: 1.0, demande_mul: 1.00, competitor_mul: 1.00, taux_bonus:  0.000 },
    { id: "difficile", nom: "Dur à cuire",ico: "🔥", sub: "Marché impitoyable",  desc: "Capital -25%, demande en retrait, rivaux acharnés, prêts chers.",
      capital_mul: 0.75, demande_mul: 0.85, competitor_mul: 1.28, taux_bonus: 0.005 }
  ],

  SAISONS: [
    { nom: "T1", libel: "Hiver", ico: "❄️", coef_demande: 0.85 },
    { nom: "T2", libel: "Printemps", ico: "🌸", coef_demande: 1.00 },
    { nom: "T3", libel: "Été", ico: "☀️", coef_demande: 1.05 },
    { nom: "T4", libel: "Fêtes", ico: "🎄", coef_demande: 1.35 }
  ],

  SECTEURS: {
    appli: {
      nom: "Application / SaaS",
      ico: "📱",
      desc: "Marge forte, qualité clé, peu sensible au prix.",
      prix_ref: 20, prix_min: 5, prix_max: 100,
      cout_unitaire: 2, elasticite: 0.6,
      demande_base: 5000,
      qualite_impact: 1.6,
      saisonnalite: [0.95, 1.0, 1.0, 1.15], // T4 boost modéré
      segments: [
        { nom: "Early adopters", taille: 0.2, prix_ideal: 25, sensib_prix: 0.3, poids_qualite: 1.5, poids_marque: 0.8 },
        { nom: "Mass market", taille: 0.55, prix_ideal: 18, sensib_prix: 0.8, poids_qualite: 0.8, poids_marque: 1.2 },
        { nom: "Entreprise", taille: 0.25, prix_ideal: 40, sensib_prix: 0.5, poids_qualite: 1.8, poids_marque: 1.0 }
      ]
    },
    ecommerce: {
      nom: "E-commerce",
      ico: "🛒",
      desc: "Équilibré, logistique coûteuse, Q4 explose.",
      prix_ref: 50, prix_min: 15, prix_max: 300,
      cout_unitaire: 22, elasticite: 1.2,
      demande_base: 2400,
      qualite_impact: 1.0,
      saisonnalite: [0.75, 0.95, 0.90, 1.55],
      segments: [
        { nom: "Chasseurs de promo", taille: 0.4, prix_ideal: 35, sensib_prix: 1.5, poids_qualite: 0.5, poids_marque: 0.9 },
        { nom: "Fidèles", taille: 0.35, prix_ideal: 55, sensib_prix: 0.9, poids_qualite: 1.0, poids_marque: 1.3 },
        { nom: "Premium", taille: 0.25, prix_ideal: 85, sensib_prix: 0.6, poids_qualite: 1.6, poids_marque: 1.4 }
      ]
    },
    food: {
      nom: "Food / Restauration",
      ico: "🍔",
      desc: "Volumes élevés, marges fines, été fort.",
      prix_ref: 15, prix_min: 6, prix_max: 50,
      cout_unitaire: 6, elasticite: 1.5,
      demande_base: 7500,
      qualite_impact: 0.9,
      saisonnalite: [0.90, 1.00, 1.20, 1.15],
      segments: [
        { nom: "Jeunes urbains", taille: 0.45, prix_ideal: 13, sensib_prix: 1.4, poids_qualite: 0.7, poids_marque: 1.2 },
        { nom: "Familles", taille: 0.4, prix_ideal: 16, sensib_prix: 1.2, poids_qualite: 1.1, poids_marque: 0.8 },
        { nom: "Foodies", taille: 0.15, prix_ideal: 22, sensib_prix: 0.7, poids_qualite: 1.8, poids_marque: 1.2 }
      ]
    },
    mode: {
      nom: "Mode / Fast-fashion",
      ico: "👗",
      desc: "Cycles courts, tendance capricieuse, fêtes clés.",
      prix_ref: 40, prix_min: 12, prix_max: 200,
      cout_unitaire: 17, elasticite: 1.3,
      demande_base: 2600,
      qualite_impact: 1.1,
      saisonnalite: [0.80, 1.10, 0.95, 1.45],
      segments: [
        { nom: "Teens", taille: 0.35, prix_ideal: 25, sensib_prix: 1.3, poids_qualite: 0.6, poids_marque: 1.7 },
        { nom: "Jeunes actifs", taille: 0.45, prix_ideal: 45, sensib_prix: 1.0, poids_qualite: 1.1, poids_marque: 1.3 },
        { nom: "Haut de gamme", taille: 0.20, prix_ideal: 95, sensib_prix: 0.5, poids_qualite: 1.6, poids_marque: 1.5 }
      ]
    }
  },

  CANAUX_PUB: {
    social: {
      nom: "Réseaux sociaux", ico: "📲",
      efficacite: 1.0, variance: 0.12, notoriete_ratio: 0.35,
      affinite: { appli: 1.1, ecommerce: 1.0, food: 1.1, mode: 1.3 }
    },
    seo: {
      nom: "SEO / Contenu", ico: "🔍",
      efficacite: 0.7, variance: 0.03, notoriete_ratio: 0.55, cumule: true,
      affinite: { appli: 1.3, ecommerce: 1.2, food: 0.8, mode: 0.9 }
    },
    influenceur: {
      nom: "Influenceurs", ico: "⭐",
      efficacite: 1.2, variance: 0.35, notoriete_ratio: 0.45,
      affinite: { appli: 1.0, ecommerce: 1.0, food: 1.1, mode: 1.4 }
    },
    presse: {
      nom: "Presse / RP", ico: "📰",
      efficacite: 0.85, variance: 0.18, notoriete_ratio: 0.65,
      affinite: { appli: 1.1, ecommerce: 0.9, food: 1.0, mode: 1.1 }
    }
  },

  PROFILS: {
    tech: {
      nom: "Tech", ico: "💻", salaire: 6000,
      capacite: 400,
      bonus_qualite: 2.2, bonus_vente: 0, bonus_pub: 0, bonus_cout: 0
    },
    commercial: {
      nom: "Commercial", ico: "🤝", salaire: 4500,
      capacite: 650,
      bonus_qualite: 0, bonus_vente: 0.08, bonus_pub: 0, bonus_cout: 0
    },
    marketing: {
      nom: "Marketing", ico: "📢", salaire: 5000,
      capacite: 400,
      bonus_qualite: 0, bonus_vente: 0, bonus_pub: 0.15, bonus_cout: 0
    },
    operations: {
      nom: "Opérations", ico: "⚙️", salaire: 3500,
      capacite: 800,
      bonus_qualite: 0, bonus_vente: 0, bonus_pub: 0, bonus_cout: -0.025
    }
  },

  PUB_REF: 5000,
  QUALITE_DECAY: 0.92,
  QUALITE_PAR_INVEST: 1.1,
  NOTORIETE_SEUIL: 15000,
  NOTORIETE_DECAY: 0.86,
  NPS_INIT: 0,
  NPS_INERTIE: 0.75,
  COUT_RECRUT: 3000,
  COUT_LICENCIEMENT: 6000,

  PRETS: {
    TAUX_BASE_TRIM: 0.018,         // ~7.2% annuel
    PRIME_DETTE_MAX: 0.020,        // +8% annuel max si très endetté
    PRIME_IMPAYE: 0.012,           // +4.8% annuel par impayé
    PRIME_DUREE: 0.0006,           // +0.24% annuel par trim. de durée au-delà de 4
    DUREES: [4, 8, 12, 16, 20],
    MONTANT_MIN: 10000,
    MONTANT_MAX: 300000,
    STEP: 5000,
    PENALITE_IMPAYE: 3000,
    PENALITE_TAUX_SUP: 0.008,      // le prêt impayé prend +3.2% annuel
    SAISIE_APRES_IMPAYES: 2,
    REFUS_RATIO: 3.0,              // dette/(cash+10k) > 3 → refus
    REFUS_SI_IMPAYES: 2,
    REFUS_SI_RESULTAT_NEG: 4       // si 4 trim. déficitaires consécutifs → refus
  },

  COLLABS: [
    { id:"micro_influ", nom:"Micro-influenceur niche", ico:"⭐", cout:2500, gain_min:1500, gain_max:7500, mesure:"notoriete" },
    { id:"macro_influ", nom:"Macro-influenceur", ico:"🌟", cout:10000, gain_min:-2000, gain_max:28000, mesure:"notoriete" },
    { id:"co_brand", nom:"Co-branding", ico:"🤝", cout:7000, gain_min:2000, gain_max:16000, mesure:"notoriete" },
    { id:"event_local", nom:"Event local", ico:"🎪", cout:4000, gain_min:2000, gain_max:8000, mesure:"notoriete" },
    { id:"placement_prod", nom:"Placement produit série", ico:"🎬", cout:15000, gain_min:-3000, gain_max:36000, mesure:"notoriete" },
    { id:"ambassadeur", nom:"Programme ambassadeur", ico:"🎗️", cout:12000, gain_min:4000, gain_max:22000, mesure:"notoriete", duree:3 },
    { id:"distrib_niche", nom:"Distributeur spécialisé", ico:"🏬", cout:8000, demande_min:1.05, demande_max:1.18, mesure:"demande", duree:3 },
    { id:"podcast", nom:"Podcast sponso", ico:"🎙️", cout:3500, gain_min:1000, gain_max:9000, mesure:"notoriete" },
    { id:"guest_post", nom:"Guest post / tribune", ico:"📝", cout:1500, gain_min:500, gain_max:4000, mesure:"notoriete" },
    { id:"street_mkt", nom:"Street marketing", ico:"🎨", cout:5000, gain_min:500, gain_max:12000, mesure:"notoriete" },
    { id:"partenaire_tech", nom:"Partenariat technique", ico:"🔗", cout:6000, qualite_bonus:5, mesure:"qualite" },
    { id:"roadshow", nom:"Mini-roadshow", ico:"🚐", cout:8500, gain_min:3000, gain_max:14000, mesure:"notoriete" }
  ],

  PROBA_COLLAB: 0.65,              // chance d'avoir des offres de collab chaque tour
  MAX_COLLABS_OFFERTES: 2,

  CAPITAL: {
    PART_INITIALE: 100,
    SEUIL_CONTROLE: 50,
    TOURS_RISQUE_PERTE: 3,         // nb tours consécutifs déficitaires avec part<50 avant perte de contrôle
    POURCENT_MAX_TOUR: 40,         // max % vendable en une opération
    POURCENT_MIN: 5,
    INVESTISSEURS: [
      { type:"ba",       nom:"Business Angel",  max_part:20, prime_valo:1.05, desc:"Payeur correct, prend peu de parts." },
      { type:"vc_early", nom:"VC early-stage",  max_part:35, prime_valo:0.95, desc:"Valorisation standard, demande sièges d'observateur." },
      { type:"vc_growth",nom:"VC growth",       max_part:50, prime_valo:0.85, desc:"Décote 15%, mais peut injecter gros." }
    ]
  },

  RACHATS: {
    PRIME_BASE: 1.3,               // ×1.3 de la valo concurrent
    PRIME_VARIANCE: 0.3,           // ±0.3 selon santé
    CHANCE_REFUS_MAX: 0.75,        // concurrent très sain peut refuser 75%
    INTEGRATION_RATIO_QUALITE: 0.5, // on absorbe 50% de la qualité
    INTEGRATION_RATIO_NOTORIETE: 0.7
  },

  PAYS: {
    europe: {
      nom: "Europe élargie", ico: "🇪🇺",
      cout_ouverture: 70000,
      cout_trim: 5000,
      demande_mul: 0.6,
      adoption_tours: 3,
      affinite_secteur: { appli: 1.1, ecommerce: 1.0, food: 0.95, mode: 1.15 },
      risque: 0.10,
      evenements_locaux: [
        { titre: "Nouvelle régulation UE", ico:"⚖️",
          effet: s => { s.mod.cout *= 1.10; return "Coût +10% (UE)"; } },
        { titre: "Grève logistique EU", ico:"🚚",
          effet: s => { s.mod.capacite *= 0.90; return "Capacité -10%"; } },
        { titre: "Succès en Allemagne/UK", ico:"🎯",
          effet: s => { s.mod.notoriete_bonus = 6000; return "+6 000 notoriété"; } }
      ]
    },
    usa: {
      nom: "États-Unis", ico: "🇺🇸",
      cout_ouverture: 160000,
      cout_trim: 10000,
      demande_mul: 0.95,
      adoption_tours: 4,
      affinite_secteur: { appli: 1.30, ecommerce: 1.20, food: 0.90, mode: 1.20 },
      risque: 0.18,
      evenements_locaux: [
        { titre: "Procès class-action US", ico:"⚔️",
          effet: s => { (s.proces_a_ouvrir ||= []).push("class_action_us"); return "des consommateurs américains vous attaquent ensemble. Choisissez un avocat dans l'onglet Tribunal."; } },
        { titre: "Hype aux US", ico:"🚀",
          effet: s => { s.mod.demande *= 1.20; return "Demande US +20%"; } },
        { titre: "Tweet viral d'un VIP", ico:"🐦",
          effet: s => { s.mod.notoriete_bonus = 15000; return "+15 000 notoriété"; } },
        { titre: "Régulation FTC renforcée", ico:"🏛️",
          effet: s => { s.mod.cout *= 1.15; return "Coût +15%"; } }
      ]
    },
    asie: {
      nom: "Asie-Pacifique", ico: "🌏",
      cout_ouverture: 230000,
      cout_trim: 13000,
      demande_mul: 1.35,
      adoption_tours: 5,
      affinite_secteur: { appli: 0.85, ecommerce: 1.15, food: 1.25, mode: 1.35 },
      risque: 0.20,
      evenements_locaux: [
        { titre: "Produit mal perçu culturellement", ico:"😶",
          effet: s => { s.notoriete = Math.max(0, s.notoriete - 10000); return "-10 000 notoriété"; } },
        { titre: "Hit viral en Asie", ico:"⭐",
          effet: s => { s.mod.notoriete_bonus = 22000; return "+22 000 notoriété"; } },
        { titre: "Contrefaçon massive", ico:"🪞",
          effet: s => { s.mod.demande *= 0.82; return "Ventes -18%"; } },
        { titre: "Partenariat local décroché", ico:"🤝",
          effet: s => { s.mod.demande *= 1.18; return "Demande +18%"; } }
      ]
    }
  },

  CONCURRENTS: {
    discount: {
      nom: "DiscountPro", type: "casseur", ico: "🏷️",
      personnalite: "Agressif sur les prix, qualité limitée.",
      prix_facteur_init: 0.75, qualite_init: 22,
      pub_init: 1800, notoriete_init: 1500, cash: 80000
    },
    premium: {
      nom: "LuxeBrand", type: "premium", ico: "💎",
      personnalite: "Vise le haut de gamme, inertie forte.",
      prix_facteur_init: 1.55, qualite_init: 60,
      pub_init: 3500, notoriete_init: 2200, cash: 90000
    },
    copieur: {
      nom: "MimicCo", type: "copieur", ico: "🪞",
      personnalite: "Vous imite avec un trimestre de retard.",
      prix_facteur_init: 1.0, qualite_init: 32,
      pub_init: 2500, notoriete_init: 1500, cash: 70000
    },
    geant: {
      nom: "TitanCorp", type: "geant", ico: "🏛️",
      personnalite: "Géant installé, moyens massifs mais lent.",
      prix_facteur_init: 1.1, qualite_init: 45,
      pub_init: 4500, notoriete_init: 3500, cash: 200000
    }
  },

  NEWCOMER_NOMS: ["RocketLabs", "SwiftMove", "Nova&Co", "PulseBrand", "FlashPoint", "NextGen"],

  MILESTONES: [
    { id: "p_benef", nom: "Premier bénéfice trimestriel", check: s => s.historique.some(h => h.benefice > 0) },
    { id: "p_100k", nom: "100 000 € de trésorerie", check: s => s.tresorerie >= 100000 },
    { id: "p_250k", nom: "250 000 € de trésorerie", check: s => s.tresorerie >= 250000 },
    { id: "p_500k", nom: "Demi-million en banque", check: s => s.tresorerie >= 500000 },
    { id: "pdm_10", nom: "10 % de part de marché", check: s => s.historique.some(h => h.pdm >= 0.10) },
    { id: "pdm_25", nom: "Leader du marché (25% PDM)", check: s => s.historique.some(h => h.pdm >= 0.25) },
    { id: "equipe_10", nom: "Équipe de 10 personnes", check: s => s.equipe_total() >= 10 },
    { id: "nps_50", nom: "NPS supérieur à 50", check: s => s.nps >= 50 },
    { id: "sans_perte", nom: "Aucun trimestre déficitaire sur 4 tours", check: s => s.historique.length >= 4 && s.historique.slice(-4).every(h => h.benefice >= 0) }
  ],

  EVENEMENTS: [
    { id:"ia_boom", titre:"Boom de l'IA", ico:"🤖",
      texte:"Tech en effervescence, les apps innovantes attirent.",
      effet: s => { if (s.secteur === "appli") { s.mod.demande *= 1.4; return "Demande +40% (appli)"; } return "Peu d'effet."; } },
    { id:"ia_boom2", titre:"Nouveau framework IA à la mode", ico:"🧠",
      texte:"Tout le monde veut l'IA dans son produit.",
      effet: s => { if (s.secteur === "appli") { s.mod.notoriete_bonus = 6000; return "+6 000 de notoriété (appli)"; } s.mod.cout *= 1.05; return "Fournisseurs en profitent (+5% coûts)."; } },
    { id:"droits_douane", titre:"Nouveaux droits de douane", ico:"🚢",
      texte:"Hausse des droits de douane sur les imports.",
      effet: s => { s.mod.cout *= 1.15; return "Coût produit +15%"; } },
    { id:"recession", titre:"Récession annoncée", ico:"📉",
      texte:"Les analystes s'inquiètent, pouvoir d'achat sous pression.",
      effet: s => { s.mod.demande *= 0.75; return "Demande marché -25%"; } },
    { id:"reprise", titre:"Reprise économique", ico:"📈",
      texte:"L'économie redémarre fort.",
      effet: s => { s.mod.demande *= 1.20; return "Demande +20%"; } },
    { id:"viralite", titre:"Vous devenez viral", ico:"🔥",
      texte:"Un contenu vous concernant explose.",
      effet: s => { s.mod.notoriete_bonus = 18000; return "+18 000 de notoriété"; }, condition: s => s.notoriete > 3000 },
    { id:"scandale_secteur", titre:"Scandale sectoriel", ico:"😱",
      texte:"Un acteur fait scandale, par association l'image souffre.",
      effet: s => { s.mod.notoriete_malus = 5000; s.mod.nps_malus = 3; return "-5 000 de notoriété, NPS -3"; } },
    { id:"greve", titre:"Grève / absentéisme", ico:"✊",
      texte:"Mouvement social qui touche l'activité.",
      effet: s => { s.mod.capacite *= 0.72; return "Capacité -28%"; } },
    { id:"hype_concurrent", titre:"Un concurrent cartonne", ico:"🚀",
      texte:"Un rival signe un gros coup médiatique.",
      effet: s => {
        const ids = Object.keys(s.concurrents);
        const id = ids[Math.floor(random() * ids.length)];
        s.concurrents[id].notoriete += 8000;
        return `${s.concurrents[id].nom} gagne +8 000 de notoriété`;
      }
    },
    { id:"concurrent_scandale", titre:"Un concurrent fait scandale", ico:"💥",
      texte:"Un rival perd des parts suite à un scandale.",
      effet: s => {
        const ids = Object.keys(s.concurrents);
        const id = ids[Math.floor(random() * ids.length)];
        s.concurrents[id].notoriete = Math.max(0, s.concurrents[id].notoriete - 12000);
        return `${s.concurrents[id].nom} perd 12 000 de notoriété`;
      }
    },
    { id:"aubaine_pub", titre:"Opportunité publicitaire", ico:"🎯",
      texte:"Une régie casse ses prix.",
      effet: s => { s.mod.pub_bonus = 1.4; return "Pub +40% d'efficacité"; } },
    { id:"fournisseur_defaut", titre:"Fournisseur défaillant", ico:"📦",
      texte:"Un fournisseur fait défaut, vos coûts grimpent.",
      effet: s => { s.mod.cout *= 1.2; return "Coût produit +20%"; }, condition: s => s.secteur !== "appli" },
    { id:"mode_sante", titre:"Tendance bien-être", ico:"🥗",
      texte:"Les consommateurs cherchent du sain / durable.",
      effet: s => { if (s.secteur === "food") { s.mod.demande *= 1.3; return "Food +30%"; } return "Peu d'effet."; } },
    { id:"hausse_taux", titre:"Hausse des taux directeurs", ico:"🏦",
      texte:"La BCE remonte ses taux. Les prêts coûtent plus cher.",
      effet: s => { s.mod.demande *= 0.9; s.taux_marche_bonus = (s.taux_marche_bonus||0) + 0.005; s.taux_marche_duree = 4; return "Demande -10%, prime de taux +2% annuel pendant 4 trim."; } },
    { id:"baisse_taux", titre:"Baisse des taux", ico:"🪙",
      texte:"Politique monétaire accommodante.",
      effet: s => { s.mod.demande *= 1.06; s.taux_marche_bonus = Math.max(0, (s.taux_marche_bonus||0) - 0.003); return "Demande +6%, prime de taux réduite"; } },
    { id:"appstore_rank", titre:"Nouvel algo App Store", ico:"🏆",
      texte:"Mise à jour de l'algorithme de classement.",
      effet: s => { s.mod.notoriete_bonus = 6000; return "+6 000 de visibilité"; }, condition: s => s.secteur === "appli" },
    { id:"tendance_mode", titre:"Nouvelle tendance mode", ico:"•",
      texte:"Une tendance émerge, à vous de surfer.",
      effet: s => { s.mod.demande *= (s.secteur === "mode" ? 1.35 : 1); return s.secteur === "mode" ? "Demande mode +35%" : "Pas d'effet direct."; } },
    { id:"demode", titre:"Produit perçu comme démodé", ico:"😶",
      texte:"Les critiques trouvent votre ligne dépassée.",
      effet: s => { if (s.secteur === "mode") { s.mod.notoriete_malus = 7000; return "Mode -7 000 de notoriété"; } return "Peu d'effet."; } },
    { id:"livraison", titre:"Problèmes logistiques", ico:"🚚",
      texte:"Retards et casse de livraison.",
      effet: s => { s.mod.nps_malus = 5; s.mod.cout *= 1.08; return "NPS -5, coûts +8%"; }, condition: s => s.secteur === "ecommerce" || s.secteur === "mode" },
    { id:"concurrent_pl", titre:"Concurrent en difficulté", ico:"📉",
      texte:"Un rival stratégique vacille.",
      effet: s => {
        const ids = Object.keys(s.concurrents);
        const id = ids[Math.floor(random() * ids.length)];
        s.concurrents[id].pub = Math.max(500, s.concurrents[id].pub * 0.6);
        return `${s.concurrents[id].nom} coupe son budget pub`;
      }
    },
    { id:"cyberattaque", titre:"Cyberattaque", ico:"🛡️",
      texte:"Panne majeure, confiance entamée.",
      effet: s => { s.mod.nps_malus = 10; s.tresorerie -= 8000; return "NPS -10, -8 000 € de pertes"; }, condition: s => s.tresorerie > 15000 && s.secteur !== "food" },
    { id:"viralité_positive", titre:"Effet bouche à oreille", ico:"🗣️",
      texte:"Des clients ravis parlent de vous.",
      effet: s => { s.mod.notoriete_bonus = 8000; s.mod.nps_bonus = 4; return "+8 000 notoriété, NPS +4"; }, condition: s => s.nps > 20 },
    { id:"presse_bad", titre:"Article à charge", ico:"📰",
      texte:"La presse vous attaque sur un sujet sensible.",
      effet: s => { s.mod.notoriete_malus = 7000; s.mod.nps_malus = 6; return "-7 000 notoriété, NPS -6"; } },
    { id:"prix_marche", titre:"Guerre des prix sectorielle", ico:"⚔️",
      texte:"Les concurrents se tirent la bourre.",
      effet: s => {
        for (const c of Object.values(s.concurrents)) c.prix_facteur = Math.max(0.5, c.prix_facteur * 0.95);
        return "Tous les concurrents baissent leurs prix";
      }
    },
    { id:"salons", titre:"Grand salon annuel", ico:"🎪",
      texte:"L'évènement du secteur approche, visibilité à saisir.",
      effet: s => { s.mod.pub_bonus = 1.3; s.mod.notoriete_bonus = 3000; return "Pub +30%, +3 000 notoriété"; } },
    { id:"penurie", titre:"Pénurie de composants", ico:"📦",
      texte:"Les fournisseurs peinent.",
      effet: s => { s.mod.capacite *= 0.8; s.mod.cout *= 1.1; return "Capacité -20%, coût +10%"; }, condition: s => s.secteur !== "appli" },
    { id:"subvention", titre:"Subvention innovation", ico:"🎁",
      texte:"Un dispositif public aide les startups.",
      effet: s => { s.tresorerie += 12000; return "+12 000 € de subvention"; }, condition: s => s.tour <= 10 },
    { id:"concurrent_rachat", titre:"Rumeur de rachat concurrent", ico:"🤝",
      texte:"Un gros fonds rôde dans le secteur.",
      effet: s => { return "Spéculation mais aucun effet direct ce trimestre."; } },
    { id:"mode_eco", titre:"Vague éco-responsable", ico:"🌱",
      texte:"Les clients valorisent le durable.",
      effet: s => { s.mod.nps_bonus = s.qualite > 40 ? 4 : -2; return s.qualite > 40 ? "NPS +4 (produit de qualité)" : "NPS -2 (perçu comme peu durable)"; } },
    { id:"newcomer", titre:"Un nouvel entrant sur le marché", ico:"🆕",
      texte:"Une nouvelle startup se lance.",
      effet: s => { s.mod.newcomer_now = true; return "Un concurrent apparaît"; }, condition: s => s.tour >= CONFIG.META.NEWCOMER_TOUR_MIN && !s.concurrents.newcomer }
  ],

  DILEMMES: [
    {
      id: "deal_influenceur",
      titre: "Un gros influenceur vous approche",
      texte: "Un créateur à 2M d'abonnés propose un partenariat. Son agent demande 15 000 € pour un post.",
      choix: [
        { label: "Accepter (15 000 €)", effet: s => {
          s.tresorerie -= 15000;
          if (random() < 0.6) { s.notoriete += 22000; return "Opération virale : +22 000 notoriété."; }
          else if (random() < 0.5) { s.notoriete += 6000; return "Résultat tiède : +6 000 notoriété seulement."; }
          else { s.notoriete -= 4000; return "⚠️ L'influenceur dérape en live : -4 000 notoriété."; }
        }},
        { label: "Négocier à 7 000 € (50% il accepte)", effet: s => {
          if (random() < 0.5) {
            s.tresorerie -= 7000;
            if (random() < 0.55) { s.notoriete += 14000; return "Accepté. Post réussi : +14 000 notoriété."; }
            else { s.notoriete += 3000; return "Accepté. Impact faible : +3 000 notoriété."; }
          } else { return "L'influenceur refuse et vous snob publiquement : -2 000 notoriété."; }
        }},
        { label: "Refuser", effet: s => "Vous préservez votre trésorerie. Aucun effet." }
      ]
    },
    {
      id: "deal_distrib",
      titre: "Un distributeur national vous propose un référencement",
      texte: "Il offre une visibilité énorme mais exige 25% de remise et un paiement différé.",
      choix: [
        { label: "Accepter", effet: s => {
          s.mod_persistent = s.mod_persistent || {};
          s.mod_persistent.deal_distrib = { duree: 4, demande_bonus: 1.35, marge_malus: 0.75 };
          return "Deal signé : +35% de demande mais 25% de marge en moins, pendant 4 trimestres.";
        }},
        { label: "Négocier (10% remise)", effet: s => {
          if (random() < 0.3) {
            s.mod_persistent = s.mod_persistent || {};
            s.mod_persistent.deal_distrib = { duree: 4, demande_bonus: 1.22, marge_malus: 0.9 };
            return "Accepté : +22% demande, -10% marge sur 4 trimestres.";
          } return "Refus et le distributeur part chez un concurrent ; un rival va mieux (TitanCorp +5000 notoriété).";
        }},
        { label: "Refuser", effet: s => "Rien à signaler." }
      ]
    },
    {
      id: "collab_marque",
      titre: "Collab avec une marque d'un autre secteur",
      texte: "Une marque reconnue propose une co-collection / collab croisée.",
      choix: [
        { label: "Opération ambitieuse (20k)", effet: s => {
          s.tresorerie -= 20000;
          const r = random();
          if (r < 0.45) { s.notoriete += 28000; s.mod_persistent = s.mod_persistent || {}; s.mod_persistent.collab = { duree: 3, demande_bonus: 1.18 }; return "🎉 Succès majeur : +28 000 notoriété, +18% demande 3 trim."; }
          else if (r < 0.75) { s.notoriete += 8000; return "Opération correcte : +8 000 notoriété."; }
          else { s.notoriete -= 6000; return "Flop : -6 000 notoriété, perçue comme opportuniste."; }
        }},
        { label: "Opération modeste (7k)", effet: s => {
          s.tresorerie -= 7000;
          if (random() < 0.7) { s.notoriete += 8000; return "Petite opération réussie : +8 000 notoriété."; }
          else { s.notoriete += 1000; return "Passe inaperçu : +1 000 notoriété."; }
        }},
        { label: "Refuser", effet: s => "Pas de collab, pas de risque." }
      ]
    },
    {
      id: "licenciement_eco",
      titre: "Votre DAF propose un plan d'économies",
      texte: "Elle suggère de licencier 20% de l'équipe pour réduire la masse salariale.",
      choix: [
        { label: "Licencier (économies)", effet: s => {
          const total = s.equipe_total();
          const n = Math.max(1, Math.floor(total * 0.2));
          let reste = n;
          const profils = Object.keys(s.equipe);
          for (let i = 0; i < 5 && reste > 0; i++) {
            const p = profils[i % profils.length];
            if (s.equipe[p] > 0) { s.equipe[p]--; reste--; }
          }
          s.tresorerie -= n * CONFIG.COUT_LICENCIEMENT;
          s.licencies_dilemme = (s.licencies_dilemme || 0) + n;
          s.mod_persistent = s.mod_persistent || {};
          s.mod_persistent.moral = { duree: 2, qualite_malus: 0.9, pub_malus: 0.9 };
          return `${n} licenciements, -${fmt(n * CONFIG.COUT_LICENCIEMENT)} €. Moral en berne (-10% qualité et pub) 2 trimestres.`;
        }},
        { label: "Refuser et serrer la ceinture", effet: s => "L'équipe est reconnaissante : +4 NPS, mais pas d'économies.", pre: s => { s.nps += 4; } }
      ]
    },
    {
      id: "racheter_client",
      titre: "Un gros client menace de partir",
      texte: "Un client clé exige 30% de remise pour rester.",
      choix: [
        { label: "Accepter la remise", effet: s => {
          s.mod_persistent = s.mod_persistent || {};
          s.mod_persistent.client_ancre = { duree: 3, demande_bonus: 1.08, marge_malus: 0.9 };
          return "Client conservé, -10% marge mais +8% demande, 3 trimestres.";
        }},
        { label: "Refuser", effet: s => {
          s.notoriete -= 3000;
          return "Le client part, communique sa frustration : -3 000 notoriété.";
        }}
      ]
    },
    {
      id: "qualite_cout",
      titre: "Vos opérations suggèrent un composant moins cher",
      texte: "Il réduirait vos coûts de 15% mais baisserait un peu la qualité.",
      choix: [
        { label: "Adopter", effet: s => {
          s.mod_persistent = s.mod_persistent || {};
          s.mod_persistent.compo_eco = { duree: 6, cout_malus: 0.85, qualite_malus: 0.9 };
          (s.fautes ||= {}).compo_eco = true;
          return "Coûts -15% mais qualité érodée pendant 6 trimestres.";
        }},
        { label: "Garder l'actuel", effet: s => "Aucun changement." }
      ]
    },
    {
      id: "greenwash",
      titre: "Votre agence pub propose une com 'verte' agressive",
      texte: "Elle sait que ce n'est que marketing, les activistes risquent de réagir.",
      choix: [
        { label: "Lancer la campagne", effet: s => {
          s.tresorerie -= 4000;
          (s.fautes ||= {}).greenwash = true;
          if (random() < 0.55) { s.notoriete += 12000; return "Bien reçu : +12 000 notoriété."; }
          else { s.notoriete -= 9000; s.nps -= 6; return "Bad buzz greenwashing : -9 000 notoriété, NPS -6."; }
        }},
        { label: "Refuser", effet: s => "Vous restez intègre." }
      ]
    },
    {
      id: "ia_outil",
      titre: "Intégrer une IA en interne ?",
      texte: "Un SaaS d'automatisation coûte 8 000 € mais pourrait améliorer la productivité.",
      choix: [
        { label: "Souscrire", effet: s => {
          s.tresorerie -= 8000;
          s.mod_persistent = s.mod_persistent || {};
          s.mod_persistent.ia_tool = { duree: 8, cap_bonus: 1.15 };
          return "+15% de capacité productive pendant 8 trimestres.";
        }},
        { label: "Attendre une meilleure solution", effet: s => "Rien à signaler." }
      ]
    },
    {
      id: "chasse_tete",
      titre: "Un chasseur de têtes débauche votre top talent",
      texte: "Il propose un contre-offre. Garder la personne coûte 6 000 € d'augmentation.",
      choix: [
        { label: "Match l'offre", effet: s => {
          s.tresorerie -= 6000;
          s.nps += 3;
          return "Talent conservé, moral en hausse.";
        }},
        { label: "Laisser partir", effet: s => {
          const profils = Object.keys(s.equipe);
          for (const p of profils) if (s.equipe[p] > 0) { s.equipe[p]--; break; }
          s.mod_persistent = s.mod_persistent || {};
          s.mod_persistent.moral = { duree: 2, qualite_malus: 0.92 };
          (s.fautes ||= {}).depart_talent = true;
          return "Vous perdez une personne clé. Qualité impactée 2 trimestres.";
        }}
      ]
    },
    {
      id: "pivot_segment",
      titre: "Opportunité de pivot",
      texte: "Vos retours clients suggèrent un pivot vers le segment entreprise.",
      choix: [
        { label: "Pivoter (investir 12 000)", effet: s => {
          s.tresorerie -= 12000;
          if (random() < 0.5) { s.qualite += 15; return "Pivot réussi : +15 qualité produit."; }
          else { return "Pivot douloureux : juste 12 000 € dépensés, pas d'effet visible."; }
        }},
        { label: "Rester sur le core", effet: s => "Statu quo." }
      ]
    }
  ],

  // modèles de newsletter générés automatiquement
  PRESSE: {
    sources: ["Les Échos Startup", "LaFrenchTech Daily", "TechCrunch FR", "Capital News", "ZDNet Flash"],
    templates: {
      excellent: ["{boite} explose les compteurs : {metric} en nette hausse.", "Le boom de {boite} intrigue les investisseurs.", "La trajectoire de {boite} fait école."],
      bon: ["{boite} continue sur sa lancée positive.", "{boite} confirme ses ambitions.", "Trimestre convaincant pour {boite}."],
      moyen: ["Trimestre en demi-teinte pour {boite}.", "{boite} patine légèrement sur son marché.", "Statu quo pour {boite}."],
      mauvais: ["{boite} dans la tourmente ce trimestre.", "Signaux inquiétants chez {boite}.", "Les analystes commencent à douter de {boite}."],
      catastrophe: ["{boite} au bord du gouffre.", "Scenario noir pour {boite}.", "{boite} en très mauvaise posture."],
      leader: ["{boite} prend la tête du secteur.", "{boite} écrase la concurrence."],
      poursuivant: ["{boite} talonne les leaders.", "{boite} grimpe au classement."],
      marginal: ["{boite} reste un acteur de niche.", "{boite} peine à se faire une place."]
    }
  }
};
