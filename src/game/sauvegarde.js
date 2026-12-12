// Sauvegarde locale de la partie (navigateur uniquement).
// L'état du hasard est gardé avec la partie : recharger la page ne retire pas les dés.
import { getSeed, setSeed } from "./hasard.js";
const CLE = "ma-boite-v3";

export function sauver(s) {
  if (s) { s.graine = getSeed(); localStorage.setItem(CLE, JSON.stringify(s)); }
  else localStorage.removeItem(CLE);
}

export function charger() {
  const brut = localStorage.getItem(CLE);
  if (!brut) return null;
  try {
    const s = JSON.parse(brut);
    if (s && Number.isFinite(s.graine)) setSeed(s.graine);
    return s;
  } catch { return null; }
}
