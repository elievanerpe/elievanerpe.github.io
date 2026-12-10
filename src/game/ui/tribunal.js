// Onglet Tribunal : procès en cours, verdicts, alertes de concurrence.
import { jeu } from "./etat-ui.js";
import { fmt } from "../format.js";
import { parSorte, personnage } from "../donnees/personnages.js";
import { typeProces, INFOS_JUSTICE } from "../donnees/proces.js";
import { probaGagner, peutProposerAmiable, motifsAttaque } from "../moteur/proces.js";
import { portrait } from "./argent.js";

const eur = (n) => `${fmt(n)} €`;
const pourcent = (x) => `${Math.round(x * 100)} %`;

export const procesOuverts = (s) => (s.proces || []).filter(p => p.statut !== "clos");
// Ce qui attend une réponse du joueur : procès ouverts et alertes.
export const affairesEnAttente = (s) => procesOuverts(s).length + (s.alertes || []).length;

function encartDroit(droit, source) {
  return `<div class="encart-droit"><b>Le droit, en bref.</b> ${droit}
    <a href="${source}" target="_blank" rel="noopener">Lire le texte officiel</a></div>`;
}

function choixAvocat(p) {
  return `
    <p class="aide">Choisissez qui vous défend. Les frais sont payés à chaque trimestre du procès.</p>
    <div class="avocats">
      ${parSorte("avocat").map(a => `
        <div class="avocat" data-id="${a.id}">
          ${portrait(a.id)}
          <div class="who">${a.nom}</div>
          <div class="role">${a.role}</div>
          <p class="desc">${a.description}</p>
          <p class="offre"><b>${eur(a.regles.frais_trim)}</b> par trimestre${a.regles.bonus ? `, +${Math.round(a.regles.bonus * 100)} points de chances` : ""}</p>
          <button class="btn btn-xs" onclick="MB.avocat('${p.id}','${a.id}')">Prendre ${a.nom.split(" ").slice(-1)[0]}</button>
        </div>`).join("")}
    </div>`;
}

function blocVerdict(s, p, t) {
  const v = p.verdict;
  const gagne = v.gagne;
  const titre = gagne
    ? (v.montant > 0 ? `Gagné : vous recevez ${eur(v.montant)}` : "Gagné")
    : (v.montant < 0 ? `Condamné : ${eur(-v.montant)} à payer` : "Perdu");
  const peutAppel = !gagne && !p.appel_fait;
  const chancesAppel = Math.min(0.95, Math.max(0.05, t.chances_base - 0.05 + personnage(p.avocatId).regles.bonus + p.preuves * 0.25));
  return `
    <div class="verdict">
      <div class="lbl">Verdict${v.appel ? " en appel" : ""}</div>
      <div class="v ${gagne ? "pos" : "neg"}">${titre}</div>
      <p>${gagne ? `Bonne presse : notoriété +${fmt(t.notoriete)}.` : `La presse en parle : notoriété −${fmt(t.notoriete)}.`}
        ${peutAppel ? `Vous pouvez faire appel ce trimestre (6 000 € de frais, environ ${pourcent(chancesAppel)} de chances).` : ""}</p>
      ${peutAppel ? `<button class="choix choix-principal" onclick="MB.appel('${p.id}')">Faire appel (6 000 €)</button>` : ""}
    </div>`;
}

function carteProces(s, p) {
  const t = typeProces(p.typeId);
  const enCours = p.statut === "en_cours" || p.statut === "appel";
  const etape = p.statut === "appel" ? "en appel" : `trimestre ${Math.min(p.ecoule + 1, p.duree)} sur ${p.duree} environ`;
  return `
    <div class="card proces" data-id="${p.id}">
      <div class="lbl">${t.juridiction} · ${t.procedure}${enCours ? ` · ${etape}` : ""}</div>
      <h2 class="proces-titre">${t.titre}</h2>
      ${p.statut === "choix_avocat" ? choixAvocat(p) : `
        <div class="court">
          <div>${portrait("juge")}<div class="cap">La juge</div></div>
          <div>${portrait(p.avocatId)}<div class="cap">Votre défense<br>${personnage(p.avocatId).nom}</div></div>
        </div>`}
      ${enCours ? `
        <p class="chances">Chances estimées de gagner : <b>${pourcent(probaGagner(s, p))}</b> · frais déjà payés : ${eur(p.frais_payes)}</p>
        ${peutProposerAmiable(s, p) ? `<button class="choix" onclick="MB.amiable('${p.id}')">${t.contre_joueur ? "Proposer un accord à l'amiable" : "Accepter de négocier un accord"} <span class="tag">l'autre partie peut refuser</span></button>` : ""}
        <p class="aide">Le verdict tombera au fil des trimestres : continuez à jouer depuis le Plateau.</p>` : ""}
      ${p.statut === "verdict" ? blocVerdict(s, p, t) : ""}
      ${p.statut !== "choix_avocat" ? encartDroit(t.droit, t.source) : ""}
    </div>`;
}

const TEXTES_ALERTE = {
  copie: (c) => `${c.nom} vend presque le même produit que vous, au même prix.`,
  prix_predateurs: (c) => `${c.nom} vend très en dessous du prix du marché, peut-être sous ses coûts.`,
  denigrement: (c) => `${c.nom} critique publiquement votre produit sur les réseaux.`,
  impaye: (c, a) => `Un gros client ne vous a toujours pas réglé une facture de ${eur(a.ctx.montant)}, échue depuis deux mois.`,
  fournisseur: (c, a) => `Votre fournisseur principal livre avec des semaines de retard. Vous estimez la perte à ${eur(a.ctx.montant)}.`,
};
const TITRE_ALERTE = { impaye: "Facture impayée", fournisseur: "Fournisseur défaillant" };
const EFFET_MISE_EN_DEMEURE = {
  impaye: "une chance sur deux qu'il paie tout",
  fournisseur: "une chance sur deux qu'il vous dédommage de moitié",
};

function carteAlerte(s, a) {
  const c = a.concurrentId ? s.concurrents[a.concurrentId] : null;
  return `
    <div class="card alerte">
      <div class="lbl">${TITRE_ALERTE[a.type] || "Alerte concurrence"}</div>
      <p class="alerte-texte">${TEXTES_ALERTE[a.type](c, a)}</p>
      <button class="choix choix-principal" onclick="MB.miseEnDemeure('${a.id}')">Envoyer une mise en demeure (800 €) <span class="tag">${EFFET_MISE_EN_DEMEURE[a.type] || "une chance sur deux qu'il recule pendant un an"}</span></button>
      <button class="choix" onclick="MB.assigner('${a.id}')">${c ? "L'attaquer en justice" : "Saisir le tribunal"}</button>
      <button class="choix" onclick="MB.ignorer('${a.id}')">Ignorer</button>
      ${encartDroit(INFOS_JUSTICE.mise_en_demeure.droit, INFOS_JUSTICE.mise_en_demeure.source)}
    </div>`;
}

export function renderTribunal() {
  const s = jeu.s;
  const proces = procesOuverts(s);
  const alertes = s.alertes || [];
  const termines = (s.proces || []).filter(p => p.statut === "clos");
  return `
    ${alertes.map(a => carteAlerte(s, a)).join("")}
    ${proces.map(p => carteProces(s, p)).join("")}
    ${!proces.length && !alertes.length ? `
      <div class="card"><h2>Aucun procès en cours</h2>
        <p class="aide">Un procès vient presque toujours d'une faute : une pub trompeuse, un produit défectueux, un licenciement bâclé, ou un passage chez Tony Lazare ou Dimitri Kessel.</p>
        ${encartDroit(INFOS_JUSTICE.juridiction.droit, INFOS_JUSTICE.juridiction.source)}
      </div>` : ""}
    ${carteAttaque(s)}
    ${termines.length ? `
      <div class="card"><h2>Procès terminés</h2><ul class="liste">
        ${termines.map(p => `<li>${typeProces(p.typeId).titre} : ${p.verdict ? (p.verdict.amiable ? "accord à l'amiable" : p.verdict.gagne ? "gagné" : "perdu") : "clos"}</li>`).join("")}
      </ul></div>` : ""}`;
}

function carteAttaque(s) {
  const vivants = Object.entries(s.concurrents || {}).filter(([, c]) => c.alive);
  const lignes = vivants.map(([cid, c]) => {
    const motifs = motifsAttaque(s, cid);
    if (!motifs.length) return "";
    const meilleure = Math.max(...motifs.map(m => m.proba));
    return `<details class="attaque-ligne"><summary class="attaque-nom">${c.nom} <span class="tag">jusqu'à ${pourcent(meilleure)} de chances</span></summary>
      ${motifs.map(m => `<button class="choix" onclick="MB.attaquer('${cid}','${m.typeId}')">${m.titre}
        <span class="tag">${pourcent(m.proba)} de chances${m.indice ? ", indice repéré" : ", sans indice"}</span></button>`).join("")}</details>`;
  }).join("");
  if (!lignes) return "";
  return `
    <div class="card attaque">
      <h2>Attaquer un concurrent</h2>
      <p class="aide">Vous pouvez lancer un procès quand vous voulez. Sans indice repéré dans une alerte, votre dossier est plus faible. Les chances indiquées sont sans compter le bonus de l'avocat.</p>
      ${lignes}
    </div>`;
}
