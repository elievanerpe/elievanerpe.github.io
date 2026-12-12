// Palmarès du joueur : meilleur score, nombre de parties et succès, gardés d'une partie à l'autre
// dans le stockage local du navigateur. Rien n'est envoyé ailleurs.
import { CONFIG } from './donnees/config.js';
import { fmt } from './format.js';
import { libelleDate } from './defi-jour.js';

const CLE = 'ma-boite-palmares';
const VIDE = () => ({ parties: 0, meilleur_score: 0, succes: [] });

const gagne = (s) => !!(s.fin && s.fin.gagne);

export const SUCCES = [
  { id: 'premiere_partie', nom: 'Première partie terminée', desc: 'Aller au bout d\'une partie, quelle qu\'en soit l\'issue.', check: () => true },
  { id: 'jusqu_au_bout', nom: 'Jusqu\'au bout', desc: 'Tenir toute la durée prévue sans faire faillite.', check: s => gagne(s) && s.tour - 1 >= s.duree_max },
  { id: 'sans_banquier', nom: 'Sans banquier', desc: 'Finir une partie sans avoir signé un seul prêt.', check: s => gagne(s) && !s.prets_contractes },
  { id: 'cent_pour_cent', nom: '100 % à vous', desc: 'Finir en gardant toutes les parts de votre boîte.', check: s => gagne(s) && s.part_detenue >= CONFIG.CAPITAL.PART_INITIALE },
  { id: 'tribunal', nom: 'Gagnant au tribunal', desc: 'Gagner au moins un procès.', check: s => (s.proces || []).some(p => p.verdict && p.verdict.gagne) },
  { id: 'racheteur', nom: 'Prédateur', desc: 'Racheter un concurrent.', check: s => (s.rachats || []).length > 0 },
  { id: 'international', nom: 'Passeport', desc: 'Ouvrir au moins un marché à l\'étranger.', check: s => Object.keys(s.pays_ouverts || {}).length > 0 },
  { id: 'dur_a_cuire', nom: 'Dur à cuire', desc: 'Finir une partie gagnée en difficulté Dur à cuire.', check: s => gagne(s) && s.difficulte_id === 'difficile' },
  { id: 'histoire', nom: "Toute l'histoire", desc: "Réussir les 5 chapitres de l'histoire.", check: s => !!(s.histoire && s.histoire.reussis.length >= 5) },
  { id: 'millionnaire', nom: 'Millionnaire', desc: 'Atteindre un score final d\'un million d\'euros.', check: s => gagne(s) && (s.fin.score || 0) >= 1000000 },
];

export function succesObtenus(s) {
  return SUCCES.filter(x => x.check(s)).map(x => x.id);
}

export function lirePalmares() {
  try {
    const p = JSON.parse(localStorage.getItem(CLE));
    if (p && Number.isFinite(p.parties) && Array.isArray(p.succes)) return { ...VIDE(), ...p };
  } catch { /* palmarès illisible : on repart de zéro */ }
  return VIDE();
}

// À appeler une fois la partie finie. Une même partie n'est comptée qu'une fois.
export function enregistrerFin(s) {
  const p = lirePalmares();
  if (s.palmares_note) return { nouveauRecord: false, nouveauxSucces: [], palmares: p };
  const score = gagne(s) ? (s.fin.score || 0) : 0;
  const nouveauRecord = score > p.meilleur_score;
  const nouveauxSucces = succesObtenus(s).filter(id => !p.succes.includes(id));
  const suivant = {
    parties: p.parties + 1,
    meilleur_score: Math.max(p.meilleur_score, score),
    succes: [...p.succes, ...nouveauxSucces],
  };
  localStorage.setItem(CLE, JSON.stringify(suivant));
  s.palmares_note = { nouveauRecord, nouveauxSucces };
  return { nouveauRecord, nouveauxSucces, palmares: suivant };
}

export function texteDePartage(s, lien) {
  const secteur = CONFIG.SECTEURS[s.secteur]?.nom || '';
  const tenus = s.tour - 1;
  if (s.defi) {
    const quoi = gagne(s) ? `je finis avec ${fmt(s.fin.score || 0)} €` : `ma boîte a tenu ${tenus} trimestre${tenus > 1 ? 's' : ''}`;
    return `Sur Ma Boîte, au défi du ${libelleDate(s.defi)} (${secteur}), ${quoi}. Même départ pour tout le monde aujourd'hui : tu fais mieux ? ${lien}`;
  }
  const phrase = gagne(s)
    ? `J'ai monté ma boîte (${secteur}) sur Ma Boîte et je finis avec un score de ${fmt(s.fin.score || 0)} €.`
    : `Ma boîte (${secteur}) a tenu ${tenus} trimestre${tenus > 1 ? 's' : ''} sur Ma Boîte avant la faillite.`;
  return `${phrase} Tu fais mieux ? ${lien}`;
}
