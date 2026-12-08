// Sauvegarde locale de la partie (navigateur uniquement).
const CLE = "ma-boite-v3";

export function sauver(s) {
  if (s) localStorage.setItem(CLE, JSON.stringify(s));
  else localStorage.removeItem(CLE);
}

export function charger() {
  const brut = localStorage.getItem(CLE);
  if (!brut) return null;
  try { return JSON.parse(brut); } catch { return null; }
}
