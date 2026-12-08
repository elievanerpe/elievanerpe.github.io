// Simulation d'équilibrage : joue des parties automatiques avec une graine fixe.
// node scripts/sim.mjs --n 300 --seed 1000 [--strategies a,b] [--json f] [--golden f]
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { CONFIG } from "../src/game/donnees/config.js";
import { setSeed, random } from "../src/game/hasard.js";
import { initPartie, jouerTour, repondreDilemme, dilemmeActif } from "../src/game/moteur/partie.js";
import { appliquerStrategie } from "./strategies.js";

export function jouerPartieSim(strat, diffId, seed, i) {
  const secteurs = Object.keys(CONFIG.SECTEURS);
  const sec = secteurs[i % secteurs.length];
  setSeed(seed);
  const s = initPartie(sec, "Sim", "standard", diffId || "normal");
  while (!s.fin) {
    appliquerStrategie(strat, s);
    const dil = dilemmeActif(s);
    if (dil) repondreDilemme(s, Math.floor(random() * dil.choix.length));
    else jouerTour(s);
    if (s.tour > CONFIG.META.TRIMESTRES + 2) break;
  }
  return { sec, gagne: !!(s.fin && s.fin.gagne), score: s.fin && s.fin.gagne ? s.fin.score : 0, tours: s.tour - 1,
           choix: s.choix_strat || [], proces: (s.proces || []).length };
}

export function simuler(n, strat, diffId, seed) {
  const res = [];
  for (let i = 0; i < n; i++) res.push(jouerPartieSim(strat, diffId, seed + i, i));
  const wins = res.filter(r => r.gagne).length;
  const scores = res.filter(r => r.gagne).map(r => r.score).sort((a, b) => a - b);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const med = scores.length ? scores[Math.floor(scores.length / 2)] : 0;
  const choix = {};
  for (const r of res) for (const id of r.choix) choix[id] = (choix[id] || 0) + 1;
  const proces = Math.round(res.reduce((a, r) => a + r.proces, 0) / n * 100) / 100;
  return { strat, wins, n, choix, proces, survie: Math.round(wins / n * 1000) / 10, avg, med, min: scores[0] || 0, max: scores[scores.length - 1] || 0 };
}

function principal() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const N = +arg("--n", 300);
  const SEED = +arg("--seed", 1000);
  const strategies = arg("--strategies", "equilibre,endette,intl_global").split(",");
  const DIFFS = ["facile", "normal", "difficile"];
  const golden = arg("--golden", null);
  if (golden) {
    const g = {};
    for (const d of DIFFS) { g[d] = {};
      for (const st of strategies) g[d][st] = Array.from({ length: 12 }, (_, i) => jouerPartieSim(st, d, SEED + i, i)); }
    fs.writeFileSync(golden, JSON.stringify(g, null, 1));
    return;
  }
  const sortie = { seed: SEED, n: N, resultats: {} };
  console.log(`\nÉquilibrage (${N} parties par combinaison, graine ${SEED})\n`);
  console.log("difficulté  | stratégie   | survie  | score moy. | médian");
  for (const d of DIFFS) {
    sortie.resultats[d] = {};
    for (const st of strategies) {
      const r = simuler(N, st, d, SEED);
      sortie.resultats[d][st] = { survie: r.survie, avg: r.avg, med: r.med, min: r.min, max: r.max, choix: r.choix, proces_par_partie: r.proces };
      const choix = Object.entries(r.choix).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ") || "aucun";
      console.log(d.padEnd(12) + "| " + st.padEnd(12) + "| " + (r.survie + " %").padEnd(8) + "| " + String(r.avg).padStart(10) + " | " + String(r.med).padStart(9) + " | procès " + r.proces + " | " + choix);
    }
  }
  const json = arg("--json", null);
  if (json) fs.writeFileSync(json, JSON.stringify(sortie, null, 1));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal();
