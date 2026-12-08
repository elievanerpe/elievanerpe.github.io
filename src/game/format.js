export function fmt(n) {
  if (!isFinite(n)) return "0";
  return Math.round(n).toLocaleString("fr-FR");
}
export function fmt1(n) { return isFinite(n) ? n.toFixed(1) : "0"; }
