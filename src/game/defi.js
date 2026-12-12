// Défi du jour : la date choisit le secteur et la graine du hasard, donc tout le monde reçoit
// la même partie de départ. Le meilleur score du jour reste dans le navigateur, rien n'est envoyé.
import { CONFIG } from './donnees/config.js';
import { setSeed } from './hasard.js';
import { initPartie } from './moteur/partie.js';
import { cleDuJour, tirerDefi, libelleDate } from './defi-jour.js';

export { libelleDate };

const CLE = 'ma-boite-defi';

export function defiDuJour(date = new Date()) {
  return tirerDefi(date, Object.keys(CONFIG.SECTEURS));
}

export function lancerDefi(nom, date = new Date()) {
  const d = defiDuJour(date);
  setSeed(d.graine);
  const s = initPartie(d.secteur, nom, d.duree, d.difficulte);
  s.defi = d.date;
  s.histoire.actif = false;
  return s;
}

export function lireDefi(date = new Date()) {
  const jour = cleDuJour(date);
  try {
    const r = JSON.parse(localStorage.getItem(CLE));
    if (r && r.date === jour && Number.isFinite(r.meilleur)) return r;
  } catch { /* illisible : on repart de zéro */ }
  return { date: jour, meilleur: 0, essais: 0 };
}

// À appeler une fois la partie du défi finie. Une même partie n'est comptée qu'une fois.
export function enregistrerDefi(s) {
  if (s.defi_note) return s.defi_note;
  let r = null;
  try { r = JSON.parse(localStorage.getItem(CLE)); } catch { r = null; }
  if (!r || r.date !== s.defi) r = { date: s.defi, meilleur: 0, essais: 0 };
  const score = s.fin && s.fin.gagne ? (s.fin.score || 0) : 0;
  const nouveauRecord = score > r.meilleur;
  const suivant = { date: s.defi, meilleur: Math.max(r.meilleur, score), essais: r.essais + 1 };
  localStorage.setItem(CLE, JSON.stringify(suivant));
  s.defi_note = { nouveauRecord, meilleur: suivant.meilleur, essais: suivant.essais };
  return s.defi_note;
}
