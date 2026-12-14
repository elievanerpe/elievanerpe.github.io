// État partagé de l'interface : la partie en cours, l'onglet affiché,
// l'écran du trimestre guidé (0 à 5) et la vue choisie (guidée ou complète).
const vueGardee = () => {
  try { return localStorage.getItem("ma-boite-vue") === "complete" ? "complete" : "guide"; } catch { return "guide"; }
};

export const jeu = { s: null, onglet: "dashboard", etape: 0, vue: vueGardee() };

export const NB_ETAPES = 6;
