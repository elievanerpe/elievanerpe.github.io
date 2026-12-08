import { CONFIG } from "../donnees/config.js";
import { random } from "../hasard.js";

export function equipe_total_fn(s) {
  return Object.values(s.equipe).reduce((a,b)=>a+b, 0);
}

export function saisonCourante(tour) {
  return CONFIG.SAISONS[(tour - 1) % 4];
}

export function budget_pub_total(d) {
  return Object.values(d.pub).reduce((a,b)=>a+b, 0);
}

export function salaires_total(s) {
  let tot = 0;
  for (const [p, n] of Object.entries(s.equipe)) tot += n * CONFIG.PROFILS[p].salaire;
  return tot;
}

export function capacite_totale(s, mod = 1) {
  let cap = 0;
  for (const [p, n] of Object.entries(s.equipe)) cap += n * CONFIG.PROFILS[p].capacite;
  return cap * mod;
}

export function bonus_equipe(s) {
  // somme des bonus par profil pondéré par taille
  const b = { qualite: 0, vente: 0, pub: 0, cout: 0 };
  for (const [p, n] of Object.entries(s.equipe)) {
    b.qualite += n * CONFIG.PROFILS[p].bonus_qualite;
    b.vente  += n * CONFIG.PROFILS[p].bonus_vente;
    b.pub    += n * CONFIG.PROFILS[p].bonus_pub;
    b.cout   += n * CONFIG.PROFILS[p].bonus_cout;
  }
  return b;
}

export function effet_pub(s, d, sec, boneq) {
  // somme pondérée par canal avec affinité secteur, bonus marketing, variance
  let budget_eff = 0;
  let notoriete_gain = 0;
  let detail = [];
  for (const [canal, montant] of Object.entries(d.pub)) {
    if (montant <= 0) continue;
    const cfg = CONFIG.CANAUX_PUB[canal];
    const aff = cfg.affinite[s.secteur] || 1;
    const variance = 1 + (random() - 0.5) * 2 * cfg.variance;
    const bonus_mkt = 1 + boneq.pub;
    const impact = montant * cfg.efficacite * aff * variance * bonus_mkt;
    budget_eff += impact;
    notoriete_gain += montant * cfg.notoriete_ratio * aff * bonus_mkt * (cfg.cumule ? 1.2 : 1);
    detail.push({ canal: cfg.nom, impact });
  }
  // SEO cumule (bonus notoriété supplémentaire si déjà investi plusieurs trimestres)
  const pub_ref = CONFIG.PUB_REF;
  const eff_mul = Math.sqrt((budget_eff * s.mod.pub_bonus + 500) / (pub_ref + 500));
  return { eff: eff_mul, notoriete_gain, detail, budget_eff };
}

export function calc_force_joueur(s, sec, d, boneq) {
  // demande par segment
  let demande_j = 0;
  let detail_segments = [];
  const eff_prix_glob = Math.pow(sec.prix_ref / d.prix, sec.elasticite);
  const pubRes = effet_pub(s, d, sec, boneq);
  const eff_pub_j = pubRes.eff;
  const qualite_boostee = s.qualite * (1 + boneq.qualite / 50);
  const eff_qualite_j = 1 + 0.8 * Math.tanh(qualite_boostee / 70);
  const eff_marque_j = 1 + 0.6 * Math.tanh(s.notoriete / CONFIG.NOTORIETE_SEUIL);
  const bonus_vente_j = 1 + boneq.vente;

  // par segment: affinité au prix idéal + qualité + marque pondérés par poids segment
  for (const seg of sec.segments) {
    const appeal = Math.pow(seg.prix_ideal / d.prix, seg.sensib_prix)
                  * (1 + seg.poids_qualite * (qualite_boostee / 100))
                  * (1 + seg.poids_marque * (s.notoriete / 25000))
                  * eff_pub_j * bonus_vente_j;
    detail_segments.push({ seg, appeal });
  }
  return { detail_segments, pub: pubRes, eff_pub_j, eff_prix_glob, eff_qualite_j, eff_marque_j };
}

export function calc_force_concurrent(c, sec, s) {
  c.prix = sec.prix_ref * c.prix_facteur;
  const eff_pub_c = Math.sqrt((c.pub + 500) / (CONFIG.PUB_REF + 500));
  const eff_qualite_c = 1 + 0.8 * Math.tanh(c.qualite / 70);
  const eff_marque_c = 1 + 0.6 * Math.tanh(c.notoriete / CONFIG.NOTORIETE_SEUIL);
  const details = [];
  for (const seg of sec.segments) {
    const appeal = Math.pow(seg.prix_ideal / c.prix, seg.sensib_prix)
                  * (1 + seg.poids_qualite * (c.qualite / 100))
                  * (1 + seg.poids_marque * (c.notoriete / 25000))
                  * eff_pub_c;
    details.push({ seg, appeal });
  }
  return { details, eff_pub_c, eff_qualite_c, eff_marque_c };
}
