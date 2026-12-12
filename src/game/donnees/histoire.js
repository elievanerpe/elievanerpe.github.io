// L'histoire de la partie : 5 chapitres racontés par une mentore (personnage fictif).
// Chaque chapitre a des objectifs ; les atteindre donne une récompense et ouvre le suivant.
import { equipe_total_fn } from '../moteur/marche.js';
import { valorisation } from '../moteur/partie.js';
import { CONFIG } from './config.js';
import { fmt } from '../format.js';

export const MENTORE = {
  nom: 'Hélène Marchal',
  role: 'Votre mentore, ancienne fondatrice',
  initiales: 'HM',
  // dite au tout premier trimestre, à côté des 4 gestes, à la place de l'intro du chapitre 1
  bienvenue: "Bienvenue ! Je vous accompagne pendant les 5 chapitres. On commence par les 4 gestes de chaque trimestre, juste en dessous.",
};

const derniers = (s, n) => s.historique.slice(-n);
const pct = x => `${(x * 100).toFixed(1).replace('.', ',')} %`;
const pdmActuelle = s => { const h = s.historique[s.historique.length - 1]; return h ? h.pdm || 0 : 0; };
// trimestres bénéficiaires parmi les quatre derniers
const vertsSurQuatre = s => derniers(s, 4).filter(h => h.benefice > 0).length;
const VALEUR_SORTIE = 6; // la boîte doit valoir six fois le capital de départ
const capitalDepart = (s) => CONFIG.META.CAPITAL_DEPART * ((s.diff && s.diff.capital_mul) || 1);

// Le concurrent visé par l'attaque du chapitre 3 a-t-il été repoussé ?
export function adversaireRepousse(s) {
  const cid = s.histoire && s.histoire.adversaire;
  if (!cid) return false;
  const c = s.concurrents[cid];
  if (!c || !c.alive || c.mise_en_demeure > 0) return true;
  if ((s.rachats || []).some(r => r.id === cid || r.concurrentId === cid)) return true;
  return (s.proces || []).some(p => p.concurrentId === cid && p.verdict && p.verdict.gagne);
}

export const CHAPITRES = [
  {
    id: 'garage',
    titre: 'Le garage',
    intro: "Bienvenue ! J'ai monté trois boîtes, dont une qui a coulé. Premier conseil : avant de rêver grand, trouvez des clients qui paient. Réglez un prix qui couvre vos coûts, un peu de pub, et visez un premier trimestre dans le vert.",
    conseil: "Ce chapitre, une seule obsession : gagner de l'argent sur chaque vente. Regardez la prévision avant de valider.",
    objectifs: [
      { id: 'benef', texte: 'Faire un trimestre bénéficiaire', check: s => s.historique.some(h => h.benefice > 0) },
      { id: 'pdm5', texte: 'Atteindre 5 % de part de marché', check: s => s.historique.some(h => h.pdm >= 0.05),
        progres: s => `${pct(pdmActuelle(s))} aujourd'hui` },
    ],
    recompense: { notoriete: 3000, texte: 'Un blog local parle de vous : +3 000 de notoriété.' },
  },
  {
    id: 'grandir',
    titre: 'Grandir',
    intro: "Il est temps de grandir : vous ne pouvez plus tout faire seul. Il faut recruter, et pour recruter il faut de l'argent : un prêt, des investisseurs, ou une trésorerie solide. Allez voir l'onglet Argent.",
    conseil: "Recrutez là où vous perdez des ventes, et financez-vous avant d'être à sec : une banque prête plus facilement à une boîte qui va bien.",
    objectifs: [
      { id: 'equipe6', texte: 'Avoir une équipe de 6 personnes', check: s => equipe_total_fn(s) >= 6,
        progres: s => `${equipe_total_fn(s)}/6 aujourd'hui` },
      { id: 'financement', texte: 'Trouver de quoi grandir : un prêt, un investisseur ou 100 000 € en caisse',
        check: s => (s.prets_contractes || 0) > 0 || (s.investisseurs || []).length > 0 || s.tresorerie >= 100000,
        progres: s => `${fmt(Math.max(0, s.tresorerie))} € en caisse` },
    ],
    recompense: { tresorerie: 8000, texte: 'Vous remportez un concours de jeunes entreprises : +8 000 €.' },
  },
  {
    id: 'bagarre',
    titre: 'La bagarre',
    intro: "Votre boîte commence à se faire remarquer, et ça attire les copieurs. Un concurrent vient de sortir un produit qui ressemble beaucoup trop au vôtre, au même prix. Ne laissez pas passer : envoyez une mise en demeure ou allez au tribunal. Tout se passe dans l'onglet Tribunal.",
    conseil: "Une mise en demeure coûte peu et marche une fois sur deux. Si elle échoue, attaquez-le en justice : c'est plus long, mais une victoire le fait reculer.",
    objectifs: [
      { id: 'repousser', texte: 'Faire reculer le concurrent qui vous copie', check: adversaireRepousse },
    ],
    // L'attaque qui ouvre le chapitre : un concurrent copie le produit du joueur.
    ouverture(s) {
      const vivants = Object.entries(s.concurrents).filter(([, c]) => c.alive && !(c.mise_en_demeure > 0));
      if (!vivants.length) return null;
      const [cid] = vivants.find(([, c]) => c.type === 'copieur') || vivants[0];
      if (!s.alertes) s.alertes = [];
      s.alertes.push({ id: `copie-${cid}-${s.tour}-histoire`, type: 'copie', concurrentId: cid, tour: s.tour });
      // compte comme une alerte de copie déjà vue : pas de copie au hasard juste après
      s.alertes_vues = { ...(s.alertes_vues || {}), [`copie-${cid}`]: s.tour };
      return cid;
    },
    recompense: { notoriete: 4000, texte: 'La presse raconte votre victoire : +4 000 de notoriété.' },
  },
  {
    id: 'echelle',
    titre: "Changer d'échelle",
    intro: "C'est le moment de viser plus haut. Deux chemins : lever des fonds pour accélérer, ou partir à l'étranger. Les deux comportent des risques. Choisissez, mais choisissez vite.",
    conseil: "Une levée de fonds donne de l'argent mais vous cède des parts. L'international coûte cher les premiers trimestres. Gardez un œil sur la trésorerie.",
    objectifs: [
      { id: 'accelerer', texte: 'Lever des fonds ou ouvrir un pays',
        check: s => (s.investisseurs || []).length > 0 || Object.keys(s.pays_ouverts || {}).length > 0 },
      { id: 'pdm10', texte: 'Atteindre 10 % de part de marché', check: s => derniers(s, 1).some(h => h.pdm >= 0.10),
        progres: s => `${pct(pdmActuelle(s))} aujourd'hui` },
    ],
    recompense: { tresorerie: 15000, texte: 'Un grand client signe un contrat cadre : +15 000 €.' },
  },
  {
    id: 'sortie',
    titre: 'La sortie',
    intro: "Dernière ligne droite. Ce qui compte maintenant, c'est la valeur de votre boîte : des bénéfices réguliers, une marque forte, peu de dettes. Les acheteurs regardent les quatre derniers trimestres.",
    conseil: "Évitez les gros paris : un trimestre dans le rouge fait baisser la valeur de votre boîte. Remboursez ce que vous pouvez.",
    objectifs: [
      { id: 'trois_sur_quatre', texte: 'Être bénéficiaire trois trimestres sur les quatre derniers',
        check: s => s.historique.length >= 4 && vertsSurQuatre(s) >= 3,
        progres: s => `${Math.min(3, vertsSurQuatre(s))}/3 pour l'instant` },
      { id: 'valeur', texte: 'Faire valoir votre boîte six fois votre capital de départ',
        check: s => valorisation(s) >= VALEUR_SORTIE * capitalDepart(s),
        progres: s => `${fmt(valorisation(s))} € sur ${fmt(VALEUR_SORTIE * capitalDepart(s))} €` },
    ],
    recompense: { texte: "Vous avez bouclé l'histoire. Je suis fière de vous." },
  },
];
