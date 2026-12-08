// Point d'entrée du jeu dans le navigateur : relie les boutons (window.MB) au moteur.
import { jeu } from "./ui/etat-ui.js";
import { render, toast } from "./ui/vues.js";
import { sauver, charger } from "./sauvegarde.js";
import { initPartie, jouerTour, repondreDilemme, valorisation } from "./moteur/partie.js";
import { signerPret } from "./moteur/prets.js";
import { signerLevee } from "./moteur/levees.js";
import { accepterCollab } from "./moteur/collabs.js";
import { ouvrirPays } from "./moteur/international.js";
import { proposerRachat, prixRachatPropose } from "./moteur/rachats.js";
import { CONFIG } from "./donnees/config.js";
import { fmt } from "./format.js";
import * as vues from "./ui/vues.js";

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
    return apres();
  },
  nouvellePartie() {
    if (jeu.s && !jeu.s.fin && !confirm("Abandonner la partie en cours ?")) return;
    jeu.s = null;
    jeu.onglet = "dashboard";
    return apres();
  },
  valider() { return apres(jouerTour(jeu.s)); },
  validerTour() { return MB.valider(); },
  repondreDilemme(i) { repondreDilemme(jeu.s, i); return apres(); },
  onglet(t) { jeu.onglet = t; render(); },
  switchTab(t) { MB.onglet(t); },
  reprendre() { render(); },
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
  ouvrirFormPret: vues.ouvrirFormPret,
  fermerFormPret: vues.fermerFormPret,
  majFormPret: vues.majFormPret,
  ouvrirFormLevee: vues.ouvrirFormLevee,
  fermerFormLevee: vues.fermerFormLevee,
  majFormLevee: vues.majFormLevee,
  signerPret() {
    const f = jeu.s.pret_form; if (!f) return;
    return apres(signerPret(jeu.s, f.montant, f.duree));
  },
  signerLevee() {
    const f = jeu.s.levee_form; if (!f) return;
    return apres(signerLevee(jeu.s, f.pourcent, f.type));
  },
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
