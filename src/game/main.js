// Point d'entrée du jeu dans le navigateur : relie les boutons (window.MB) au moteur.
import { jeu, NB_ETAPES } from "./ui/etat-ui.js";
import { render, toast } from "./ui/vues.js";
import { texteDePartage } from "./palmares.js";
import { sauver, charger } from "./sauvegarde.js";
import { initPartie, jouerTour, repondreDilemme, valorisation } from "./moteur/partie.js";
import { accepterOffreOrsini, refuserOffreOrsini } from "./moteur/levees.js";
import { ouvrirNegociation, repondreNegociation } from "./moteur/negociation.js";
import { demande } from "./ui/argent.js";
import { choisirAvocat, proposerAmiable, faireAppel, envoyerMiseEnDemeure, assigner, ignorerAlerte, attaquerConcurrent } from "./moteur/proces.js";
import { accepterCollab } from "./moteur/collabs.js";
import { ouvrirPays } from "./moteur/international.js";
import { proposerRachat, prixRachatPropose } from "./moteur/rachats.js";
import { CONFIG } from "./donnees/config.js";
import { fmt } from "./format.js";
import { lancerDefi } from "./defi.js";
import { setSeed } from "./hasard.js";

function apres(resultat) {
  if (resultat && resultat.raison) toast(resultat.raison);
  else if (resultat && resultat.message) toast(resultat.message);
  sauver(jeu.s);
  render();
  return resultat;
}

const MB = {
  etat: () => jeu.s,
  demarrer(secteurId, nom, dureeId, diffId) {
    jeu.s = initPartie(secteurId, nom, dureeId, diffId);
    jeu.onglet = "dashboard";
    jeu.etape = 0;
    return apres();
  },
  // Défi du jour : même secteur, même durée et même hasard pour tout le monde aujourd'hui.
  defiDuJour() {
    if (jeu.s && !jeu.s.fin && !confirm("Abandonner la partie en cours ?")) return;
    const nom = document.getElementById("boite-name")?.value.trim() || "Ma Boîte";
    jeu.s = lancerDefi(nom);
    jeu.onglet = "dashboard";
    jeu.etape = 0;
    return apres({ message: "Défi du jour lancé : même départ pour tout le monde." });
  },
  nouvellePartie() {
    if (jeu.s && !jeu.s.fin && !confirm("Abandonner la partie en cours ?")) return;
    // après un défi, la partie suivante retrouve un hasard à elle
    if (jeu.s && jeu.s.defi) setSeed(Date.now());
    jeu.s = null;
    jeu.onglet = "dashboard";
    jeu.etape = 0;
    return apres();
  },
  valider() {
    const r = jouerTour(jeu.s);
    if (!r || r.ok !== false) jeu.etape = 0;
    return apres(r);
  },
  // Trimestre guidé : un écran par décision. Le dilemme se répond avant d'avancer.
  allerEtape(n) {
    const bloque = jeu.s && jeu.s.dilemme_actif && n > 0;
    if (!bloque) jeu.etape = Math.max(0, Math.min(NB_ETAPES - 1, n));
    jeu.onglet = "dashboard";
    render();
    document.getElementById("main")?.scrollIntoView?.({ block: "start" });
  },
  etapeSuivante() { MB.allerEtape(jeu.etape + 1); },
  etapePrecedente() { MB.allerEtape(jeu.etape - 1); },
  commeAvant() { MB.allerEtape(NB_ETAPES - 1); },
  // Vue guidée (par défaut) ou plateau complet ; le choix reste sur l'appareil.
  vue(v) {
    jeu.vue = v === "complete" ? "complete" : "guide";
    try { localStorage.setItem("ma-boite-vue", jeu.vue); } catch {}
    jeu.onglet = "dashboard";
    if (jeu.s) render();
  },
  validerTour() { return MB.valider(); },
  repondreDilemme(i) { repondreDilemme(jeu.s, i); return apres(); },
  onglet(t) { jeu.onglet = t; render(); },
  switchTab(t) { MB.onglet(t); },
  reprendre() { render(); },
  // Partage natif sur téléphone, sinon copie dans le presse-papiers.
  async partager() {
    const texte = texteDePartage(jeu.s, new URL('/jouer', location.href).href);
    try {
      if (navigator.share) { await navigator.share({ title: 'Ma Boîte', text: texte }); return; }
      await navigator.clipboard.writeText(texte);
      toast('Texte copié : collez-le où vous voulez.');
    } catch { toast('Partage impossible sur ce navigateur.'); }
  },
  modeLibre() {
    const h = jeu.s.histoire;
    h.actif = !h.actif;
    toast(h.actif ? "L'histoire reprend." : "Mode libre : l'histoire est en pause.");
    sauver(jeu.s); render();
  },
  // Replie ou rouvre le bandeau de l'histoire (pratique sur téléphone). Le trimestre est noté
  // pour qu'un bandeau replié se rouvre seul au début du chapitre suivant.
  replierHistoire() {
    const h = jeu.s.histoire;
    h.replie = !h.replie;
    h.replie_tour = jeu.s.tour;
    sauver(jeu.s); render();
  },
  fermerAide() { jeu.s.aide_vue = true; sauver(jeu.s); render(); },
  terminerPartie() {
    const s = jeu.s;
    if (!s || s.fin) return;
    if (!confirm("Terminer la partie et calculer votre score final ?")) return;
    const valo_brut = valorisation(s);
    const score = Math.round(valo_brut * s.part_detenue / 100);
    const annees = ((s.tour - 1) / 4).toFixed(1);
    s.fin = { gagne: true, score,
      raison: `Fin anticipée après ${annees} ans. Valorisation : ${fmt(valo_brut)} € × ${s.part_detenue.toFixed(0)}% = ${fmt(score)} €.` };
    return apres();
  },
  majDecision(cle, valeur) { jeu.s.decisions[cle] = valeur; sauver(jeu.s); },
  majDemande(id, cle, valeur) {
    demande(id)[cle] = +valeur;
    render();
  },
  negocier(id) {
    const r = ouvrirNegociation(jeu.s, id, { ...demande(id) });
    jeu.replique = null;
    if (!r.options.length) toast(r.replique);
    sauver(jeu.s);
    render();
    document.querySelector(".scene")?.scrollIntoView?.({ block: "start" });
  },
  repondre(optionId) {
    const r = repondreNegociation(jeu.s, optionId);
    jeu.replique = jeu.s.negociation ? r.message : null;
    return apres({ message: r.message });
  },
  accepterOrsini() {
    if (!confirm("Vendre votre entreprise au groupe Orsini ? La partie sera terminée.")) return;
    accepterOffreOrsini(jeu.s);
    return apres();
  },
  avocat(procesId, avocatId) { return apres(choisirAvocat(jeu.s, procesId, avocatId).ok ? { message: "Avocat choisi." } : null); },
  amiable(procesId) {
    const r = proposerAmiable(jeu.s, procesId);
    if (r.raison) return apres({ raison: r.raison });
    return apres({ message: r.accepte ? `Accord trouvé : ${fmt(r.cout)} €.` : "L'autre partie refuse l'accord. Le procès continue." });
  },
  appel(procesId) {
    const r = faireAppel(jeu.s, procesId);
    return apres(r.ok ? { message: "Appel lancé : deux trimestres de plus." } : { raison: r.raison });
  },
  miseEnDemeure(alerteId) {
    const r = envoyerMiseEnDemeure(jeu.s, alerteId);
    if (r.raison) return apres({ raison: r.raison });
    if (!r.succes) return apres({ message: r.type === "impaye" ? "Le client ignore votre lettre." : r.type === "fournisseur" ? "Le fournisseur ignore votre lettre." : "Le concurrent ignore votre lettre." });
    if (r.type === "impaye") return apres({ message: `Le client paie : +${fmt(r.montant)} €.` });
    if (r.type === "fournisseur") return apres({ message: `Le fournisseur vous dédommage : +${fmt(r.montant)} €.` });
    return apres({ message: "Le concurrent recule pendant un an." });
  },
  assigner(alerteId) { assigner(jeu.s, alerteId); return apres({ message: "Procès lancé. Choisissez un avocat." }); },
  attaquer(cid, typeId) { return apres(attaquerConcurrent(jeu.s, cid, typeId) ? { message: "Procès lancé. Choisissez un avocat." } : null); },
  ignorer(alerteId) { ignorerAlerte(jeu.s, alerteId); return apres(); },
  refuserOrsini() { refuserOffreOrsini(jeu.s); return apres(); },
  accepterCollab(id) { return apres(accepterCollab(jeu.s, id)); },
  ouvrirPays(id) {
    const cfg = CONFIG.PAYS[id];
    if (!cfg) return;
    if (!confirm(`Ouvrir ${cfg.nom} ?\nCoût d'ouverture : ${fmt(cfg.cout_ouverture)} €\nCoût trimestriel : ${fmt(cfg.cout_trim)} €\nMontée en charge : ${cfg.adoption_tours} trimestres`)) return;
    return apres(ouvrirPays(jeu.s, id));
  },
  proposerRachat(id) {
    const c = jeu.s.concurrents[id];
    if (!c) return;
    const prix = prixRachatPropose(c, CONFIG.SECTEURS[jeu.s.secteur]);
    if (!confirm(`Proposer ${fmt(prix)} € pour ${c.nom} ?`)) return;
    return apres(proposerRachat(jeu.s, id));
  },
};

window.MB = MB;
jeu.s = charger();
render();
