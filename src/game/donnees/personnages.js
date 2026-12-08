// Personnages du jeu. Tous les noms, banques et fonds sont inventés.
// Les « regles » sont les réglages de jeu de chaque personnage (taux trimestriels).

export const PERSONNAGES = [
  // ---------- Banquiers (prêts) ----------
  {
    id: "mollet", nom: "Gérard Mollet", sorte: "banquier", vereux: false, fond: "#2e5b4a",
    role: "Banque mutualiste", caractere: "Prudent, à l'ancienne",
    description: "Le taux le plus bas de la place, mais il refuse dès que vous êtes trop endetté.",
    conseil: "Arrivez avec peu de dettes. Il compare ce que vous devez déjà à votre trésorerie et refuse dès que la dette pèse trop lourd. Remboursez à l'heure : sa confiance monte à chaque échéance payée.",
    regles: { montant: [10000, 150000], delta_taux: -0.004, ratio_refus: 1.5 },
    repliques: {
      ouverture: "« Vos comptes sont propres, je peux vous faire un bon taux. Mais si vous empruntez encore ailleurs, ne revenez pas me voir. »",
      succes: "« Bon, d'accord. Pour un client sérieux, je fais un effort. »",
      echec: "« Non. C'est déjà un très bon taux, vous savez. »",
    },
  },
  {
    id: "benali", nom: "Sofia Benali", sorte: "banquier", vereux: false, fond: "#245a73",
    role: "Banque en ligne", caractere: "Rapide, pragmatique",
    description: "Réponse immédiate, mais seulement pour des petits montants.",
    conseil: "Demandez un petit montant, elle dira oui tout de suite. C'est la seule qui accepte toujours de discuter un peu le taux, mais ne lui demandez pas plus que ce qu'elle prête.",
    regles: { montant: [5000, 40000], delta_taux: 0.002, ratio_refus: 3.0, negociation_sure: true },
    repliques: {
      ouverture: "« Dossier reçu, réponse en deux minutes. Je vous propose ça, c'est clair et sans surprise. »",
      succes: "« Allez, je vous fais un geste. On signe ? »",
      echec: "« Je ne peux pas descendre plus bas. »",
    },
  },
  {
    id: "castelnau", nom: "Henri de Castelnau", sorte: "banquier", vereux: false, fond: "#4a3b2a",
    role: "Banque d'affaires", caractere: "Hautain, gros calibre",
    description: "Gros montants seulement. Si votre trésorerie passe sous un seuil, il exige d'être remboursé tout de suite.",
    conseil: "Venez pour un gros montant, avec une trésorerie confortable. Ne négociez pas trop : il met vite fin à la discussion. Et gardez toujours de la marge, sinon il exige son argent d'un coup.",
    regles: { montant: [100000, 300000], delta_taux: 0, ratio_refus: 3.0, clause_seuil_pct: 0.20 },
    repliques: {
      ouverture: "« Nous ne prêtons qu'aux entreprises ambitieuses. Une clause protège la banque : gardez de la trésorerie, sinon nous reprenons tout. »",
      succes: "« Soit. Vous avez du culot, cela me plaît. »",
      echec: "« Vous me faites perdre mon temps. Au revoir. »",
    },
  },
  {
    id: "moreau", nom: "Lina Moreau", sorte: "banquier", vereux: false, fond: "#6b4a1f",
    role: "Fonds régional public", caractere: "Exigeante sur l'emploi",
    description: "Prêt à 0 %, à condition d'embaucher. Sinon, pénalité.",
    conseil: "Ne la sollicitez que si vous comptez vraiment embaucher dans l'année. Son prêt ne coûte rien tant que vous tenez parole, mais chaque promesse non tenue se paie en pénalité.",
    regles: { montant: [10000, 60000], taux_fixe: 0, embauches_requises: 2, delai: 4, penalite: 5000 },
    repliques: {
      ouverture: "« La région soutient les entreprises qui créent des emplois. Zéro intérêt, mais vous embauchez dans l'année. »",
      succes: "« C'est entendu, je l'inscris au dossier. »",
      echec: "« Les conditions sont fixées par la région, je ne peux rien changer. »",
    },
  },
  {
    id: "valdez", nom: "Marc Valdez", sorte: "banquier", vereux: false, fond: "#7a3d2a",
    role: "Prêteur « à la croissance »", caractere: "Joueur",
    description: "Vous remboursez un pourcentage de votre chiffre d'affaires : peu quand ça va mal, beaucoup quand ça va bien.",
    conseil: "Parlez-lui de votre croissance future. Son prêt est léger quand les ventes sont faibles, mais il prend sa part chaque trimestre et finit par coûter cher si tout va bien.",
    regles: { montant: [20000, 150000], pct_ca: 0.125, multiple_total: 1.6 },
    repliques: {
      ouverture: "« Pas de mensualité fixe : vous me reversez une part de vos ventes jusqu'à ce que le compte soit bon. On grandit ensemble. »",
      succes: "« Vous savez négocier, j'aime ça. »",
      echec: "« Mon modèle est déjà généreux. C'est à prendre ou à laisser. »",
    },
  },
  {
    id: "lazare", nom: "Tony Lazare", sorte: "banquier", vereux: true, fond: "#5a2620",
    role: "Prêteur privé", caractere: "Charmant, louche",
    description: "Il prête à tout le monde, même au bord de la faillite. Très cher, et dangereux si vous ne payez pas.",
    conseil: "Le plus sûr est de ne pas avoir besoin de lui. Il ne se montre que quand la caisse est presque vide. Si vous signez, gardez de quoi le rembourser en une fois : un retard déclenche scandale et procès.",
    regles: { montant: [10000, 60000], seuil_apparition: 15000, multiple: 1.5, echeance_trim: 4, scandale_notoriete: 8000 },
    repliques: {
      ouverture: "« Les banques vous ont fermé la porte ? Moi, je vous fais confiance. L'argent tout de suite, vous me rendez la moitié en plus dans un an. Et on reste entre nous, hein. »",
      succes: "« Pour toi, je fais un prix d'ami. N'oublie pas qui t'a aidé. »",
      echec: "« Tu me vexes. Le prix, c'est le prix. »",
    },
  },

  // ---------- Investisseurs (levées de fonds) ----------
  {
    id: "dumas", nom: "Claire Dumas", sorte: "investisseur", vereux: false, fond: "#3d5a3a",
    role: "Ancienne fondatrice", caractere: "Mentor bienveillante",
    description: "Elle prend peu de parts et ses conseils améliorent votre produit.",
    conseil: "Montrez-lui un produit qui compte pour vous. Elle prend peu de parts et vous fait progresser, donc c'est la meilleure première investisseuse si vous voulez garder la main.",
    regles: { max_part: 15, prime_valo: 1.0, qualite_immediate: 8, qualite_trim: 1 },
    repliques: {
      ouverture: "« J'ai monté deux boîtes, j'ai fait toutes les erreurs. J'investis un peu et je vous aide à éviter les miennes. »",
      succes: "« Vous défendez bien votre projet. Va pour cette valorisation. »",
      echec: "« Restons raisonnables, c'est déjà une belle offre. »",
    },
  },
  {
    id: "haddad", nom: "Yanis Haddad", sorte: "investisseur", vereux: false, fond: "#2f4f6b",
    role: "Fonds de démarrage", caractere: "Obsédé par la croissance",
    description: "Il fixe un objectif de part de marché. S'il n'est pas atteint, il récupère des parts en plus.",
    conseil: "Promettez une croissance que vous pouvez tenir. Il fixe un objectif de part de marché : atteignez-le dans les délais, sinon il reprend des parts en plus.",
    regles: { max_part: 35, prime_valo: 1.0, objectif_pdm_pts: 5, delai: 8, parts_penalite: 5 },
    repliques: {
      ouverture: "« Je mise sur vous si vous gagnez cinq points de part de marché en deux ans. Sinon, je prends plus de parts. »",
      succes: "« OK, vous avez de l'énergie. On y va. »",
      echec: "« Les chiffres, ce sont les chiffres. »",
    },
  },
  {
    id: "stahl", nom: "Victoria Stahl", sorte: "investisseur", vereux: false, fond: "#3b3f4a",
    role: "Gros fonds d'investissement", caractere: "Froide, puissante",
    description: "Gros chèque, mais elle siège au conseil et peut bloquer une baisse de prix ou un rachat.",
    conseil: "Ne la faites entrer que si vous avez besoin d'un très gros chèque. Avant de signer, demandez-vous si vous supporteriez qu'elle bloque une baisse de prix ou un rachat.",
    regles: { max_part: 50, prime_valo: 0.85, proba_veto: 0.5, baisse_prix_veto: 0.15 },
    repliques: {
      ouverture: "« Nous apportons des moyens importants. En échange, je siège à votre conseil, et certaines décisions passeront par moi. »",
      succes: "« Acceptable. »",
      echec: "« Notre offre est ferme. »",
    },
  },
  {
    id: "diallo", nom: "Amara Diallo", sorte: "investisseur", vereux: false, fond: "#2f6b5a",
    role: "Fonds éthique", caractere: "Exigeante sur les valeurs",
    description: "Bonne valorisation, mais elle se retire en cas de scandale ou de pub trompeuse.",
    conseil: "Soyez irréprochable. Elle valorise bien votre boîte, mais une pub trompeuse ou un scandale la font partir aussitôt, avec une partie de votre image.",
    regles: { max_part: 30, prime_valo: 1.1, retrait_notoriete: 4000 },
    repliques: {
      ouverture: "« Nous investissons dans des entreprises honnêtes avec leurs clients. Au premier scandale, nous partons. »",
      succes: "« Votre démarche me convainc. D'accord. »",
      echec: "« Je préfère en rester là pour l'instant. »",
    },
  },
  {
    id: "orsini", nom: "Groupe Orsini", sorte: "investisseur", vereux: false, fond: "#4f3a5a",
    role: "Grande entreprise", caractere: "Stratège",
    description: "Il ouvre ses réseaux de distribution, puis tente de vous racheter plus tard.",
    conseil: "Profitez de ses réseaux de vente, mais préparez la suite. Après quelques trimestres, il proposera de vous racheter : décidez à l'avance de votre prix.",
    regles: { max_part: 25, prime_valo: 0.95, demande_mul: 1.08, rachat_apres: 8, prime_rachat: 1.2 },
    repliques: {
      ouverture: "« Le groupe Orsini distribue partout en France. Entrez dans notre réseau, et parlons de l'avenir ensemble. »",
      succes: "« Le comité accepte vos conditions. »",
      echec: "« Le comité ne bougera pas. »",
    },
  },
  {
    id: "kessel", nom: "Dimitri Kessel", sorte: "investisseur", vereux: true, fond: "#5a2620",
    role: "Fonds opaque", caractere: "Trop beau pour être vrai",
    description: "Une valorisation incroyable et aucune question. Mais une enquête peut tomber à tout moment.",
    conseil: "Méfiez-vous de l'offre trop belle. Son argent arrive sans question, mais une enquête peut geler une partie des fonds et vous traîner au tribunal.",
    regles: { max_part: 40, prime_valo: 1.6, proba_enquete: 0.12, gel_pct: 0.5 },
    repliques: {
      ouverture: "« Mes associés adorent votre projet. Je double votre valorisation, je ne pose pas de questions. Vous non plus, d'accord ? »",
      succes: "« Mes associés seront ravis. »",
      echec: "« Ne poussez pas votre chance. »",
    },
  },

  // ---------- Justice ----------
  {
    id: "avocat_jeune", nom: "Maître Inès Lefort", sorte: "avocat", vereux: false, fond: "#22303f",
    role: "Jeune avocate", caractere: "Motivée, pas chère",
    description: "Frais faibles, aucune garantie.",
    conseil: "Elle convient aux petits dossiers et aux budgets serrés. Ses frais sont bas, mais elle n'ajoute rien à vos chances : comptez sur vos preuves.",
    regles: { frais_trim: 1500, bonus: 0 },
    repliques: { ouverture: "« Je n'ai pas encore beaucoup de dossiers, mais je vais me battre pour vous. »" },
  },
  {
    id: "avocat_cabinet", nom: "Cabinet Ferrand & Associés", sorte: "avocat", vereux: false, fond: "#2c3b4b",
    role: "Cabinet d'avocats", caractere: "Solide, méthodique",
    description: "Un bon équilibre entre prix et efficacité.",
    conseil: "Le bon choix pour la plupart des procès. Ses frais pèsent à chaque trimestre, mais il améliore nettement vos chances de gagner.",
    regles: { frais_trim: 4000, bonus: 0.15 },
    repliques: { ouverture: "« Nous avons traité des dizaines d'affaires comme la vôtre. »" },
  },
  {
    id: "avocat_star", nom: "Maître Charles Vasseur", sorte: "avocat", vereux: false, fond: "#3a2f22",
    role: "Star du barreau", caractere: "Brillant, hors de prix",
    description: "Les meilleures chances, au prix fort.",
    conseil: "Réservez-le aux procès qui peuvent coûter très cher, comme une class action. Il donne les meilleures chances, mais ses frais trimestriels sont lourds si le procès dure.",
    regles: { frais_trim: 12000, bonus: 0.30 },
    repliques: { ouverture: "« Je ne perds presque jamais. Mon tarif en tient compte. »" },
  },
  {
    id: "juge", nom: "La juge", sorte: "juge", vereux: false, fond: "#3b2f5a",
    role: "Présidente de la formation", caractere: "Impartiale",
    description: "Elle rend le verdict.",
    regles: {},
    repliques: {},
  },
];

export const personnage = (id) => PERSONNAGES.find(p => p.id === id) || null;
export const parSorte = (sorte) => PERSONNAGES.filter(p => p.sorte === sorte);
