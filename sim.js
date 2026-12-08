// Simulation node (étape a++, deep): charge le JS du fichier index.html
// et joue N parties par stratégie.

const fs = require("fs");
const html = fs.readFileSync("./index.html", "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// stubs navigateur : element qui absorbe tout
const makeFakeEl = () => {
  const el = {};
  const handler = {
    get(t, k) {
      if (k in t) return t[k];
      // retourne une fonction qui ignore tout et renvoie l'élément
      return (...args) => proxy;
    },
    set(t, k, v) { t[k] = v; return true; }
  };
  const proxy = new Proxy(el, handler);
  el.textContent = "";
  el.className = "";
  el.innerHTML = "";
  el.classList = { add(){}, remove(){}, contains(){return false;}, toggle(){} };
  el.style = {};
  el.dataset = {};
  el.children = [];
  return proxy;
};
const fakeEl = makeFakeEl();

global.localStorage = { _s: {}, getItem(k){ return this._s[k]; }, setItem(k,v){ this._s[k]=v; }, removeItem(k){ delete this._s[k]; } };
global.document = {
  getElementById: () => fakeEl,
  createElement: () => makeFakeEl(),
  addEventListener: () => {},
  querySelectorAll: () => [],
  querySelector: () => fakeEl
};
global.window = global;
global.confirm = () => true;

// exécute le script en exposant les symboles nécessaires à global
const exposer = `
;globalThis.CONFIG = CONFIG;
globalThis.setSeed = setSeed;
globalThis.random = random;
globalThis.initPartie = initPartie;
globalThis.jouerTour = jouerTour;
globalThis.repondreDilemme = repondreDilemme;
globalThis.capacite_totale = capacite_totale;
globalThis.signerPret = signerPret;
globalThis.conditionsPret = conditionsPret;
globalThis.motifRefus = motifRefus;
globalThis.accepterCollab = accepterCollab;
globalThis.dette_totale = dette_totale;
globalThis.signerLevee = signerLevee;
globalThis.conditionsLevee = conditionsLevee;
globalThis.proposerRachat = proposerRachat;
globalThis.prixRachatPropose = prixRachatPropose;
globalThis.ouvrirPays = ouvrirPays;
globalThis.getState = () => state;
globalThis.setState = (v) => { state = v; };
globalThis.render = () => {};
`;
new Function(script + exposer).call(global);

function stratSim(name, s) {
  const sec = global.CONFIG.SECTEURS[s.secteur];
  const d = s.decisions;
  const tr = s.tresorerie;
  const last = s.historique[s.historique.length - 1];
  const cap = global.capacite_totale(s);
  const satured = last && last.ventes >= cap * 0.9;
  const bp = (social, seo, influ, presse) => { d.pub = {social, seo, influenceur: influ, presse}; };

  switch (name) {
    case "prix_bas":
      d.prix = Math.round(sec.prix_ref * 0.8);
      bp(Math.min(1200, tr*0.03), 300, 0, 500);
      if (satured && tr > 15000) d.embauche.operations = 1;
      d.invest_produit = 500; break;
    case "prix_haut":
      d.prix = Math.round(sec.prix_ref * 1.3);
      bp(Math.min(1500, tr*0.04), 800, 0, 1000);
      if (satured && tr > 20000) d.embauche.tech = 1;
      d.invest_produit = Math.min(3000, tr*0.08); break;
    case "pub_max":
      d.prix = sec.prix_ref;
      bp(Math.min(5000, tr*0.1), 1500, Math.min(3000, tr*0.05), 2000);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = 1000; break;
    case "econome":
      d.prix = sec.prix_ref;
      bp(100, 100, 0, 100);
      d.invest_produit = 0; break;
    case "qualite":
      d.prix = Math.round(sec.prix_ref * 1.2);
      bp(Math.min(800, tr*0.03), 1500, 0, 1500);
      if (satured && tr > 25000) d.embauche.tech = 1;
      d.invest_produit = Math.min(5000, tr*0.1); break;
    case "agressif":
      d.prix = Math.round(sec.prix_ref * 0.95);
      bp(Math.min(3000, tr*0.08), 1000, Math.min(2000, tr*0.04), 1500);
      if (satured) d.embauche.operations = 1;
      d.invest_produit = Math.min(3000, tr*0.08); break;
    case "equipe_tech":
      d.prix = Math.round(sec.prix_ref * 1.15);
      bp(Math.min(1000, tr*0.03), 1000, 0, 500);
      if (s.tour <= 3 && tr > 25000) d.embauche.tech = 1;
      if (satured) d.embauche.operations = 1;
      d.invest_produit = Math.min(2500, tr*0.07); break;
    case "endette":
      // emprunte 60k en t1, pousse fort
      d.prix = Math.round(sec.prix_ref * 1.05);
      bp(Math.min(3000, tr*0.08), 1000, Math.min(1500, tr*0.03), 1500);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = Math.min(2500, tr*0.07);
      if (s.tour === 1 && !s.prets.length) {
        s.pret_form = { montant: 60000, duree: 12 };
        global.signerPret();
      }
      // essaie collabs rentables
      for (const c of (s.collabs_offertes || [])) {
        if (s.tresorerie >= c.cout * 2 && c.mesure === "notoriete" && c.gain_min >= 0) {
          global.accepterCollab(c.id);
        }
      }
      break;
    case "leve_fonds":
      // lève 15% en VC early en T2, puis pousse
      d.prix = Math.round(sec.prix_ref * 1.05);
      bp(Math.min(2500, tr*0.06), 1000, 0, 1500);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = Math.min(2500, tr*0.06);
      if (s.tour === 3 && !s.investisseurs.length) {
        s.levee_form = { pourcent: 20, type: "vc_early" };
        global.signerLevee();
      }
      break;
    case "intl_europe":
      // ouvre Europe tôt (T4) puis joue équilibré
      d.prix = Math.round(sec.prix_ref * 1.1);
      bp(Math.min(1800, tr*0.05), 1000, 0, 1500);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = Math.min(2000, tr*0.05);
      if (s.tour === 4 && !s.pays_ouverts.europe && tr > 70000) {
        const orig = global.confirm; global.confirm = () => true;
        global.ouvrirPays("europe");
        global.confirm = orig;
      }
      break;
    case "intl_global":
      // Europe puis USA puis Asie, finance par un prêt
      d.prix = Math.round(sec.prix_ref * 1.1);
      bp(Math.min(2500, tr*0.06), 1500, 0, 1500);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = Math.min(2500, tr*0.06);
      if (s.tour === 2 && !s.prets.length) {
        s.pret_form = { montant: 80000, duree: 16 };
        global.signerPret();
      }
      if (s.tour === 3 && !s.pays_ouverts.europe) {
        const orig = global.confirm; global.confirm = () => true;
        global.ouvrirPays("europe"); global.confirm = orig;
      }
      if (s.tour === 8 && !s.pays_ouverts.usa && tr > 180000) {
        const orig = global.confirm; global.confirm = () => true;
        global.ouvrirPays("usa"); global.confirm = orig;
      }
      if (s.tour === 14 && !s.pays_ouverts.asie && tr > 250000) {
        const orig = global.confirm; global.confirm = () => true;
        global.ouvrirPays("asie"); global.confirm = orig;
      }
      break;
    case "racheteur":
      // comme équilibre + tente de racheter un concurrent à partir du tour 6
      d.prix = Math.round(sec.prix_ref * 1.1);
      bp(Math.min(1500, tr*0.04), 800, 0, 1000);
      if (satured && tr > 18000) d.embauche.operations = 1;
      d.invest_produit = Math.min(1800, tr*0.05);
      if (s.tour >= 6 && s.tour <= 10 && s.rachats.length === 0) {
        // cible le concurrent le plus faible accessible
        const sec_c = global.CONFIG.SECTEURS[s.secteur];
        const cibles = Object.entries(s.concurrents).filter(([id,c]) => c.alive)
          .map(([id,c]) => ({id, c, prix: global.prixRachatPropose(c, sec_c)}))
          .filter(x => x.prix <= s.tresorerie * 0.7)
          .sort((a,b) => a.prix - b.prix);
        if (cibles.length) {
          // on force l'achat en bypassant le confirm
          const orig = global.confirm; global.confirm = () => true;
          global.proposerRachat(cibles[0].id);
          global.confirm = orig;
        }
      }
      break;
    case "equilibre": default:
      d.prix = Math.round(sec.prix_ref * 1.1);
      bp(Math.min(1500, tr*0.04), 800, 0, 1000);
      if (satured && tr > 18000) d.embauche.operations = 1;
      d.invest_produit = Math.min(1800, tr*0.05);
      // collabs opportunistes (safe)
      for (const c of (s.collabs_offertes || [])) {
        if (s.tresorerie >= c.cout * 3 && c.mesure === "notoriete" && c.gain_min >= 0) {
          global.accepterCollab(c.id);
        }
      }
  }
}

function jouerPartieSim(strat, diffId, seed, i) {
  const secteurs = Object.keys(global.CONFIG.SECTEURS);
  const sec = secteurs[i % secteurs.length];
  global.setSeed(seed);
  setState(null);
  global.initPartie(sec, "Sim", "standard", diffId || "normal");
  while (!getState().fin) {
    stratSim(strat, getState());
    if (getState().dilemme_actif) {
      global.repondreDilemme(Math.floor(global.random() * getState().dilemme_actif.choix.length));
    } else {
      global.jouerTour();
    }
    if (getState().tour > global.CONFIG.META.TRIMESTRES + 2) break;
  }
  return {
    sec,
    gagne: !!getState().fin.gagne,
    score: getState().fin.gagne ? getState().fin.score : 0,
    tours: getState().tour - 1
  };
}

function simuler(n, strat, diffId) {
  const res = [];
  const secteurs = Object.keys(global.CONFIG.SECTEURS);
  for (let i = 0; i < n; i++) {
    res.push(jouerPartieSim(strat, diffId, SEED + i, i));
  }
  const wins = res.filter(r => r.gagne).length;
  const scores = res.filter(r => r.gagne).map(r => r.score);
  const avg = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;
  const sorted = scores.slice().sort((a,b)=>a-b);
  const med = sorted.length ? sorted[Math.floor(sorted.length/2)] : 0;
  const min = sorted[0] || 0;
  const max = sorted[sorted.length-1] || 0;
  const parSec = {};
  for (const sec of secteurs) {
    const sub = res.filter(r => r.sec === sec);
    const w = sub.filter(r => r.gagne).length;
    parSec[sec] = `${w}/${sub.length}`;
  }
  return { strat, wins, n, avg, med, min, max, parSec };
}

const strategies = ["equilibre", "endette", "intl_global"];
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg("--n", 300);
const SEED = +arg("--seed", 1000);
const JSON_OUT = arg("--json", null);
const GOLDEN_OUT = arg("--golden", null);
const DIFFS = ["facile", "normal", "difficile"];
if (GOLDEN_OUT) {
  const g = {};
  for (const diff of DIFFS) { g[diff] = {};
    for (const s of strategies) g[diff][s] = Array.from({ length: 12 }, (_, i) => jouerPartieSim(s, diff, SEED + i, i)); }
  fs.writeFileSync(GOLDEN_OUT, JSON.stringify(g, null, 1));
  console.log("golden écrit : " + GOLDEN_OUT);
  process.exit(0);
}
const sortie = { seed: SEED, n: N, resultats: {} };
console.log(`\nValidation équilibrage par difficulté (${N} parties par combinaison)\n`);
console.log("difficulté  | stratégie   | survie    | score moy. | médian     | pire     | meilleur");
console.log("-".repeat(100));
for (const diff of ["facile", "normal", "difficile"]) {
for (const s of strategies) {
  const r = simuler(N, s, diff);
  (sortie.resultats[diff] = sortie.resultats[diff] || {})[s] = { survie: Math.round(r.wins / r.n * 1000) / 10, avg: r.avg, med: r.med, min: r.min, max: r.max };
  const surv = `${r.wins}/${r.n} (${Math.round(r.wins/r.n*100)}%)`;
  console.log(
    diff.padEnd(12) + "| " + s.padEnd(12) + "| " + surv.padEnd(10) +
    "| " + String(r.avg).padStart(10) +
    " | " + String(r.med).padStart(10) +
    " | " + String(r.min).padStart(8) +
    " | " + String(r.max).padStart(9)
  );
}
console.log("-".repeat(100));
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(sortie, null, 1));
