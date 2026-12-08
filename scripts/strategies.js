import { CONFIG } from "../src/game/donnees/config.js";
import { capacite_totale } from "../src/game/moteur/marche.js";
import { signerPret } from "../src/game/moteur/prets.js";
import { signerLevee } from "../src/game/moteur/levees.js";
import { accepterCollab } from "../src/game/moteur/collabs.js";
import { prixRachatPropose, proposerRachat } from "../src/game/moteur/rachats.js";
import { ouvrirPays } from "../src/game/moteur/international.js";

// Stratégies automatiques utilisées par la simulation d'équilibrage.
export function appliquerStrategie(name, s) {
  const sec = CONFIG.SECTEURS[s.secteur];
  const d = s.decisions;
  const tr = s.tresorerie;
  const last = s.historique[s.historique.length - 1];
  const cap = capacite_totale(s);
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
        signerPret(s, 60000, 12);
      }
      // essaie collabs rentables
      for (const c of (s.collabs_offertes || [])) {
        if (s.tresorerie >= c.cout * 2 && c.mesure === "notoriete" && c.gain_min >= 0) {
          accepterCollab(s, c.id);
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
        signerLevee(s, 20, "vc_early");
      }
      break;
    case "intl_europe":
      // ouvre Europe tôt (T4) puis joue équilibré
      d.prix = Math.round(sec.prix_ref * 1.1);
      bp(Math.min(1800, tr*0.05), 1000, 0, 1500);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = Math.min(2000, tr*0.05);
      if (s.tour === 4 && !s.pays_ouverts.europe && tr > 70000) {
        ouvrirPays(s, "europe");
       
      }
      break;
    case "intl_global":
      // Europe puis USA puis Asie, finance par un prêt
      d.prix = Math.round(sec.prix_ref * 1.1);
      bp(Math.min(2500, tr*0.06), 1500, 0, 1500);
      if (satured && tr > 20000) d.embauche.operations = 1;
      d.invest_produit = Math.min(2500, tr*0.06);
      if (s.tour === 2 && !s.prets.length) {
        signerPret(s, 80000, 16);
      }
      if (s.tour === 3 && !s.pays_ouverts.europe) {
        ouvrirPays(s, "europe");
      }
      if (s.tour === 8 && !s.pays_ouverts.usa && tr > 180000) {
        ouvrirPays(s, "usa");
      }
      if (s.tour === 14 && !s.pays_ouverts.asie && tr > 250000) {
        ouvrirPays(s, "asie");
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
        const sec_c = CONFIG.SECTEURS[s.secteur];
        const cibles = Object.entries(s.concurrents).filter(([id,c]) => c.alive)
          .map(([id,c]) => ({id, c, prix: prixRachatPropose(c, sec_c)}))
          .filter(x => x.prix <= s.tresorerie * 0.7)
          .sort((a,b) => a.prix - b.prix);
        if (cibles.length) {
          proposerRachat(s, cibles[0].id);
         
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
          accepterCollab(s, c.id);
        }
      }
  }
}
