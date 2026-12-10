// Types de procès. Les montants et durées sont des réglages de jeu ;
// les textes « droit » résument des règles vérifiées sur Légifrance, service-public.fr et economie.gouv.fr (décembre 2026).
// Le jeu simplifie : il ne remplace pas un avocat.

export const TYPES_PROCES = [
  {
    id: "pub_trompeuse", titre: "Association de consommateurs contre votre entreprise",
    procedure: "Pratique commerciale trompeuse", juridiction: "Tribunal judiciaire",
    contre_joueur: true, duree: [2, 4], chances_base: 0.45, preuves: -0.6,
    sanction: [10000, 40000], gain: [0, 0], notoriete: 3000,
    droit: "Une publicité qui fait croire à un avantage écologique qui n'existe pas est une pratique commerciale trompeuse. Devant le juge civil, une association de consommateurs agréée peut demander l'arrêt de la publicité et des dommages et intérêts pour l'atteinte faite aux consommateurs. C'est aussi un délit, jugé à part : l'amende peut atteindre 10 % du chiffre d'affaires annuel moyen, ou 80 % des dépenses de publicité quand l'allégation porte sur l'environnement.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049532070",
  },
  {
    id: "produit_defectueux", titre: "Un client blessé vous attaque",
    procedure: "Responsabilité du fait des produits défectueux", juridiction: "Tribunal judiciaire",
    contre_joueur: true, duree: [2, 4], chances_base: 0.45, preuves: -0.5,
    sanction: [8000, 35000], gain: [0, 0], notoriete: 3000,
    droit: "Le producteur répond des dommages causés par un défaut de son produit, même sans contrat avec la victime. La victime doit prouver le dommage, le défaut et le lien entre les deux. Respecter les normes ne suffit pas toujours à s'en sortir.",
    source: "https://www.legifrance.gouv.fr/codes/id/LEGISCTA000032021490",
  },
  {
    id: "prudhommes", titre: "Un ancien salarié conteste son licenciement",
    procedure: "Licenciement sans cause réelle et sérieuse", juridiction: "Conseil de prud'hommes",
    contre_joueur: true, duree: [2, 5], chances_base: 0.5, preuves: -0.3,
    sanction: [5000, 30000], gain: [0, 0], notoriete: 3000,
    droit: "Le salarié peut saisir le conseil de prud'hommes, qui commence par une tentative de conciliation. Si le licenciement n'a pas de cause réelle et sérieuse, l'indemnité suit un barème en mois de salaire selon l'ancienneté, que la Cour de cassation applique.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000036762052",
  },
  {
    id: "concurrence_deloyale_abusive", titre: "Un concurrent vous accuse de concurrence déloyale",
    procedure: "Concurrence déloyale (action sans fondement)", juridiction: "Tribunal de commerce",
    contre_joueur: true, duree: [2, 3], chances_base: 0.85, preuves: 0.6,
    sanction: [10000, 40000], gain: [0, 0], notoriete: 3000, remboursement_frais: 0.5,
    droit: "La concurrence déloyale repose sur la responsabilité civile : celui qui accuse doit d'abord prouver une faute. Si la faute est prouvée, le juge considère qu'elle a forcément causé un préjudice, au moins moral. Gagner des clients loyalement n'est pas une faute. Si vous gagnez, le juge peut condamner le perdant à payer une partie de vos frais d'avocat (article 700 du code de procédure civile).",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000045268436",
  },
  {
    id: "recouvrement_lazare", titre: "Tony Lazare réclame son argent",
    procedure: "Recouvrement d'une dette", juridiction: "Tribunal de commerce",
    contre_joueur: true, duree: [1, 2], chances_base: 0.35, preuves: -0.4,
    sanction: [0, 0], gain: [0, 0], notoriete: 3000,
    droit: "Un prêteur impayé vous met en demeure de payer, puis saisit le juge. La mise en demeure de payer une somme d'argent fait courir des intérêts au taux légal.",
    source: "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006070721/LEGISCTA000032035271/",
  },
  {
    id: "enquete_kessel", titre: "Enquête sur l'origine des fonds de Dimitri Kessel",
    procedure: "Enquête pour blanchiment", juridiction: "Tribunal correctionnel",
    contre_joueur: true, duree: [3, 5], chances_base: 0.5, preuves: -0.3,
    sanction: [20000, 80000], gain: [0, 0], notoriete: 3000,
    droit: "Le blanchiment consiste à faciliter la justification mensongère de l'origine d'argent sale. Quand une opération n'a pas d'autre explication que de cacher l'origine des fonds, la loi présume qu'ils viennent d'une infraction. Cette présomption peut être combattue en prouvant l'origine légale de l'argent.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000051740488",
  },
  {
    id: "class_action_us", titre: "Action collective de consommateurs aux États-Unis",
    procedure: "Class action", juridiction: "Tribunal fédéral américain",
    contre_joueur: true, duree: [3, 5], chances_base: 0.5, preuves: -0.2,
    sanction: [30000, 90000], gain: [0, 0], notoriete: 3000,
    droit: "Aux États-Unis, des consommateurs peuvent attaquer ensemble une entreprise. En France, l'équivalent est l'action de groupe, ouverte à presque tous les domaines depuis la loi du 30 avril 2025. Un consommateur ne peut pas la lancer seul : il faut une association ou un syndicat qui remplit les conditions fixées par la loi.",
    source: "https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000051539065",
  },
  {
    id: "contrefacon", titre: "Vous attaquez un concurrent qui copie votre produit",
    procedure: "Concurrence déloyale et parasitisme", juridiction: "Tribunal de commerce",
    contre_joueur: false, duree: [2, 4], chances_base: 0.4, preuves: 0.3,
    sanction: [0, 0], gain: [10000, 40000], notoriete: 3000,
    droit: "Copier un produit qui n'est protégé par aucun droit de propriété intellectuelle n'est pas, à lui seul, une faute. Il faut montrer un comportement déloyal, par exemple profiter de vos efforts sans rien investir (parasitisme), ou créer une confusion chez les clients.",
    source: "https://www.legifrance.gouv.fr/juri/id/JURITEXT000051311719",
  },
  {
    id: "denigrement", titre: "Vous attaquez un concurrent qui vous dénigre",
    procedure: "Dénigrement", juridiction: "Tribunal de commerce",
    contre_joueur: false, duree: [2, 3], chances_base: 0.45, preuves: 0.3,
    sanction: [0, 0], gain: [8000, 30000], notoriete: 3000,
    droit: "Le dénigrement consiste à jeter publiquement le discrédit sur une entreprise ou ses produits pour lui prendre des clients. C'est une forme de concurrence déloyale, à condition que les propos aient été rendus publics.",
    source: "https://www.legifrance.gouv.fr/juri/id/JURITEXT000053345457",
  },
  {
    id: "prix_predateurs", titre: "Vous attaquez un concurrent qui casse les prix",
    procedure: "Prix abusivement bas", juridiction: "Tribunal de commerce",
    contre_joueur: false, duree: [3, 5], chances_base: 0.35, preuves: 0.3,
    sanction: [0, 0], gain: [10000, 50000], notoriete: 3000,
    droit: "Il est interdit de vendre aux consommateurs à des prix abusivement bas par rapport aux coûts, quand le but ou l'effet est d'éliminer un concurrent. Il faut prouver que le prix est sous les coûts, ce qui est souvent difficile.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000037556675",
  },
  {
    id: "client_impaye", titre: "Vous réclamez une facture impayée à un client",
    procedure: "Injonction de payer", juridiction: "Tribunal de commerce",
    contre_joueur: false, duree: [1, 2], chances_base: 0.7, preuves: 0.5,
    sanction: [0, 0], gain: [4000, 20000], notoriete: 1000,
    droit: "Quand une facture d'un montant précis, fixé par le contrat, reste impayée, on peut demander au juge une injonction de payer : une procédure rapide, sur dossier, avec les pièces qui prouvent la créance (contrat, bon de commande, facture). Entre professionnels, les pénalités de retard courent dès l'échéance, sans rappel, avec une indemnité forfaitaire de 40 € pour frais de recouvrement.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006412552",
  },
  {
    id: "fournisseur_retard", titre: "Vous attaquez un fournisseur qui ne livre pas",
    procedure: "Inexécution du contrat", juridiction: "Tribunal de commerce",
    contre_joueur: false, duree: [2, 3], chances_base: 0.55, preuves: 0.3,
    sanction: [0, 0], gain: [5000, 20000], notoriete: 1000,
    droit: "Quand un fournisseur n'exécute pas le contrat, ou l'exécute mal, la loi vous laisse le choix : suspendre votre paiement, exiger l'exécution, réduire le prix, mettre fin au contrat ou demander des dommages et intérêts, qui peuvent s'ajouter aux autres sanctions. En général, il faut d'abord le mettre en demeure de s'exécuter dans un délai raisonnable.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000036829854",
  },
  {
    id: "marque_proche", titre: "Une société vous accuse d'imiter sa marque",
    procedure: "Contrefaçon de marque", juridiction: "Tribunal judiciaire",
    contre_joueur: true, duree: [2, 4], chances_base: 0.5, preuves: 0,
    sanction: [8000, 30000], gain: [0, 0], notoriete: 2000,
    droit: "Une marque déposée protège son titulaire contre l'usage d'un signe identique ou similaire, pour des produits ou services identiques ou similaires, quand il existe un risque de confusion dans l'esprit du public. Ce risque s'apprécie globalement, du point de vue du client.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000039381601",
  },
  {
    id: "rupture_brutale", titre: "Un ancien distributeur vous reproche une rupture brutale",
    procedure: "Rupture brutale d'une relation commerciale établie", juridiction: "Tribunal de commerce",
    contre_joueur: true, duree: [2, 4], chances_base: 0.45, preuves: -0.2,
    sanction: [10000, 40000], gain: [0, 0], notoriete: 2000,
    droit: "Mettre fin à une relation commerciale établie sans préavis écrit suffisant, compte tenu notamment de sa durée, engage la responsabilité de celui qui rompt. Un préavis de dix-huit mois suffit toujours à écarter ce reproche. Les juges regardent l'ancienneté de la relation, le volume d'affaires et la dépendance de la victime.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000047381704",
  },
];

export const typeProces = (id) => TYPES_PROCES.find(t => t.id === id) || null;

export const INFOS_JUSTICE = {
  mise_en_demeure: {
    droit: "Avant d'aller au tribunal, on envoie en général une mise en demeure : une lettre qui demande clairement d'arrêter ou de payer. Elle sert de preuve que l'autre a été prévenu.",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032042162",
  },
  juridiction: {
    droit: "Les litiges entre commerçants ou entre sociétés commerciales vont devant le tribunal de commerce. Depuis le 1er janvier 2025 et jusqu'à fin 2028, douze d'entre eux, dont Paris, Lyon et Marseille, testent un nouveau nom et des compétences élargies : le tribunal des activités économiques.",
    source: "https://www.justice.gouv.fr/actualites/actualite/lancement-lexperimentation-du-tribunal-activites-economiques",
  },
};
