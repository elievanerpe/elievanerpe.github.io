import { fmt } from "../format.js";
import { CONFIG } from "../donnees/config.js";

export function dette_totale(s) {
  if (!s || !s.prets) return 0;
  return s.prets.reduce((s,p) => s + (p.capital_restant || 0), 0);
}

export function mensualite_annuite(montant, taux, n) {
  if (!n) return 0;
  if (taux <= 0) return montant / n;
  const r = Math.pow(1 + taux, n);
  return montant * taux * r / (r - 1);
}

export function calculerTauxPret(s, montant, duree) {
  const dette = dette_totale(s);
  const base_ref = s.tresorerie + 10000;
  const prime_ratio = Math.min(CONFIG.PRETS.PRIME_DETTE_MAX,
      (dette / base_ref) * 0.006);
  const prime_marche = s.taux_marche_bonus || 0;
  const prime_duree = Math.max(0, (duree - 4) * CONFIG.PRETS.PRIME_DUREE);
  const prime_impayes = (s.impayes_cumules || 0) * CONFIG.PRETS.PRIME_IMPAYE;
  const prime_diff = (s.diff && s.diff.taux_bonus) || 0;
  return CONFIG.PRETS.TAUX_BASE_TRIM + prime_ratio + prime_marche + prime_duree + prime_impayes + prime_diff;
}

export function motifRefus(s, montant) {
  const dette = dette_totale(s);
  if ((s.impayes_cumules || 0) >= CONFIG.PRETS.REFUS_SI_IMPAYES)
    return "Dossier refusé : trop d'impayés récents.";
  if ((dette + montant) > (s.tresorerie + 10000) * CONFIG.PRETS.REFUS_RATIO)
    return "Dossier refusé : vous êtes déjà très endetté.";
  // 4 trim. déficitaires consécutifs ?
  const h = s.historique;
  if (h.length >= CONFIG.PRETS.REFUS_SI_RESULTAT_NEG &&
      h.slice(-CONFIG.PRETS.REFUS_SI_RESULTAT_NEG).every(x => x.benefice < 0))
    return "Dossier refusé : trop de trimestres déficitaires consécutifs.";
  return null;
}

export function conditionsPret(s, montant, duree) {
  const taux = calculerTauxPret(s, montant, duree);
  const mens = mensualite_annuite(montant, taux, duree);
  const total = mens * duree;
  const interets = total - montant;
  const refus = motifRefus(s, montant);
  return { taux, mensualite: mens, total, interets, refus };
}

export function signerPret(s, montant, duree) {
  const c = conditionsPret(s, montant, duree);
  if (c.refus) return { ok: false, raison: c.refus };
  s.prets.push({
    id: Date.now(),
    capital_initial: montant,
    capital_restant: montant,
    taux: c.taux,
    mensualite: c.mensualite,
    trimestres_restants: duree,
    duree_init: duree,
    impayes: 0
  });
  s.tresorerie += montant;
  s.pret_form = null;
  return { ok: true, message: `Prêt signé : +${fmt(montant)} €` };
}

export function rembourserPrets(s, log) {
  for (const p of s.prets) {
    if (p.capital_restant <= 0) continue;
    const interet = p.capital_restant * p.taux;
    const mens_due = Math.min(p.mensualite, p.capital_restant + interet);
    if (s.tresorerie >= mens_due) {
      s.tresorerie -= mens_due;
      const capital = mens_due - interet;
      p.capital_restant = Math.max(0, p.capital_restant - capital);
      p.trimestres_restants--;
      log.push({ sign: "moins", txt: `Remboursement prêt (${fmt(p.capital_initial)}€) : -${fmt(mens_due)}€ (dont ${fmt(interet)}€ d'intérêts)` });
      if (p.capital_restant < 1) {
        p.capital_restant = 0;
        log.push({ sign: "info", txt: `✅ Prêt de ${fmt(p.capital_initial)}€ soldé.` });
      }
    } else {
      // impayé
      p.impayes = (p.impayes || 0) + 1;
      s.impayes_cumules = (s.impayes_cumules || 0) + 1;
      s.tresorerie -= CONFIG.PRETS.PENALITE_IMPAYE;
      p.taux += CONFIG.PRETS.PENALITE_TAUX_SUP;
      p.mensualite = mensualite_annuite(p.capital_restant, p.taux, Math.max(1, p.trimestres_restants));
      log.push({ sign: "moins", txt: `⚠️ IMPAYÉ sur prêt ${fmt(p.capital_initial)}€ · pénalité -${fmt(CONFIG.PRETS.PENALITE_IMPAYE)}€ · taux majoré` });
      if (p.impayes >= CONFIG.PRETS.SAISIE_APRES_IMPAYES) {
        s.fin_pending = { gagne: false, raison: "Saisie bancaire suite à impayés répétés." };
      }
    }
  }
}
