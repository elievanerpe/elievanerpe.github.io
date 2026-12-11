// Moteur de l'histoire : avance les chapitres, verse les récompenses, choisit le conseil du trimestre.
import { CHAPITRES, adversaireRepousse } from '../donnees/histoire.js';
import { CONFIG } from '../donnees/config.js';
import { budget_pub_total } from './marche.js';

const CHAPITRE_SANS_FIN = 4; // trimestres par chapitre quand la partie n'a pas de fin (bac à sable)

export function initHistoire(s, debut = s.tour) {
  s.histoire = { actif: true, chapitre: 0, debut, reussis: [], adversaire: null };
  return s.histoire;
}

export function dureeChapitre(s) {
  if (!s.duree_max || s.duree_max >= 999) return CHAPITRE_SANS_FIN;
  return Math.max(2, Math.round(s.duree_max / CHAPITRES.length));
}

export function chapitreCourant(s) {
  if (!s.histoire) return null;
  return CHAPITRES[s.histoire.chapitre] || null;
}

export function objectifsDuChapitre(s) {
  const c = chapitreCourant(s);
  if (!c) return [];
  return c.objectifs.map(o => {
    const fait = !!o.check(s);
    return { id: o.id, texte: o.texte, fait, progres: !fait && o.progres ? o.progres(s) : undefined };
  });
}

// Trimestres restants dans le chapitre, celui en cours compris.
export function trimestresRestants(s) {
  if (!s.histoire) return 0;
  return Math.max(1, s.histoire.debut + dureeChapitre(s) - s.tour);
}

const procesEnCoursContre = (s, cid) => (s.proces || []).some(p => p.concurrentId === cid && p.statut !== 'clos' && p.statut !== 'verdict');

// Au chapitre 3, si l'attaque n'a plus de réponse en cours, il faut aller au tribunal.
function conseilCopieur(s) {
  const h = s.histoire;
  if (!h || !h.actif || !h.adversaire || chapitreCourant(s)?.id !== 'bagarre' || adversaireRepousse(s)) return null;
  const cid = h.adversaire;
  if ((s.alertes || []).some(a => a.concurrentId === cid) || procesEnCoursContre(s, cid)) return null;
  const nom = s.concurrents[cid] ? s.concurrents[cid].nom : 'Le copieur';
  return `${nom} continue de vous copier. Dans l'onglet Tribunal, section « Attaquer un concurrent », lancez un procès contre lui.`;
}

function ouvrirChapitre(s, index, log) {
  const h = s.histoire;
  h.chapitre = index;
  h.debut = s.tour + 1;
  const c = CHAPITRES[index];
  if (!c) return;
  log.push({ sign: 'info', txt: `Chapitre ${index + 1} : ${c.titre}. Votre mentore a un message pour vous.` });
  if (c.ouverture) {
    h.adversaire = c.ouverture(s) || null;
    if (h.adversaire) log.push({ sign: 'moins', txt: `${s.concurrents[h.adversaire].nom} copie votre produit. Réagissez dans l'onglet Tribunal.` });
  }
}

// Appelé à la fin de chaque trimestre joué.
export function avancerHistoire(s, log) {
  if (!s.histoire) initHistoire(s);
  const h = s.histoire;
  if (!h.actif) return;
  const c = chapitreCourant(s);
  if (!c) return;
  const reussi = c.objectifs.every(o => o.check(s));
  // un procès en cours contre le copieur du chapitre 3 : l'histoire attend le verdict
  const verdictAttendu = !!h.adversaire && procesEnCoursContre(s, h.adversaire);
  const temps_ecoule = s.tour - h.debut + 1 >= dureeChapitre(s) && !verdictAttendu;
  if (!reussi && !temps_ecoule) return;

  if (reussi) {
    h.reussis.push(h.chapitre);
    const r = c.recompense || {};
    if (r.notoriete) s.notoriete += r.notoriete;
    if (r.tresorerie) s.tresorerie += r.tresorerie;
    log.push({ sign: 'plus', txt: `Chapitre ${h.chapitre + 1} réussi. ${r.texte || ''}`.trim() });
    h.dernier = { chapitre: h.chapitre, reussi: true, texte: r.texte };
  } else {
    log.push({ sign: 'info', txt: `Le chapitre ${h.chapitre + 1} se termine sans que tous les objectifs soient atteints. L'histoire continue.` });
    h.dernier = { chapitre: h.chapitre, reussi: false };
  }
  ouvrirChapitre(s, h.chapitre + 1, log);
}

// Le conseil de la mentore pour le trimestre, du plus urgent au plus général.
export function conseil(s) {
  const sec = CONFIG.SECTEURS[s.secteur];
  const copieur = conseilCopieur(s);
  if (copieur) return copieur;
  // une affaire nouvelle (de ce trimestre ou du précédent), ou un procès sans avocat
  const recente = (s.alertes || []).some(a => a.tour === undefined || a.tour >= s.tour - 1);
  if (recente || (s.proces || []).some(p => p.statut === 'choix_avocat')) return "Une affaire vous attend dans l'onglet Tribunal. Ne la laissez pas traîner.";
  if (sec && s.decisions.prix <= sec.cout_unitaire) return `À ${s.decisions.prix} €, vous vendez à perte : chaque produit vous coûte ${sec.cout_unitaire} €. Montez votre prix.`;
  if (budget_pub_total(s.decisions) <= 0) return 'Sans pub, personne ne vous connaît. Même un petit budget aide à trouver des clients.';
  const dernier = s.historique[s.historique.length - 1];
  if (dernier && dernier.benefice < 0 && s.tresorerie + 2 * dernier.benefice < 0) {
    return "À ce rythme, vous serez à sec dans deux trimestres. Baissez vos dépenses ou allez voir un banquier dans l'onglet Argent.";
  }
  const c = chapitreCourant(s);
  if (s.histoire && s.histoire.actif && c) return c.conseil;
  return 'Gardez un œil sur la prévision avant chaque validation.';
}
