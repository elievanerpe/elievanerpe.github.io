// Onglet Argent : banquiers, investisseurs et scène de négociation.
import { jeu } from "./etat-ui.js";
import { fmt } from "../format.js";
import { PERSONNAGES, personnage } from "../donnees/personnages.js";
import { banquiersVisibles, offrePret, dette_totale } from "../moteur/prets.js";
import { offreLevee } from "../moteur/levees.js";
import { confiance } from "../moteur/relations.js";

const eur = (n) => `${fmt(n)} €`;
const pct = (x, d = 1) => `${(x * 100).toFixed(d).replace(".", ",")} %`;

function confianceEnMots(s, id) {
  const c = confiance(s, id);
  if (c < 20) return { mot: "fâché", cls: "r" };
  if (c >= 60) return { mot: "bonne", cls: "" };
  return { mot: "moyenne", cls: "" };
}

export function portrait(id, classe = "por") {
  return `<div class="${classe}"><img src="/portraits/${id}.svg" alt="" width="100" height="100"></div>`;
}

// Demande en cours de réglage pour chaque personnage (état d'interface, non sauvegardé).
export function demande(id) {
  if (!jeu.demandes) jeu.demandes = {};
  if (!jeu.demandes[id]) {
    const p = personnage(id);
    if (p.sorte === "banquier") {
      const [min, max] = p.regles.montant;
      const montant = Math.min(max, Math.max(min, Math.round((min + max) / 2 / 5000) * 5000));
      jeu.demandes[id] = { montant, duree: 8 };
    } else {
      jeu.demandes[id] = { pourcent: Math.min(10, p.regles.max_part) };
    }
  }
  return jeu.demandes[id];
}

function ligneOffreBanquier(s, id) {
  const d = demande(id);
  const o = offrePret(s, id, d.montant, d.duree);
  if (!o.ok) return `<p class="refus">${o.refus}</p>`;
  if (id === "valdez" || id === "lazare")
    return `<p class="offre">À rendre : <b>${eur(o.total)}</b></p>`;
  return `<p class="offre">${pct(o.taux * 4)} par an, soit <b>${eur(o.mensualite)}</b> par trimestre</p>`;
}

function ligneOffreInvestisseur(s, id) {
  const o = offreLevee(s, id, demande(id).pourcent);
  if (!o.ok) return `<p class="refus">${o.refus}</p>`;
  return `<p class="offre">Il apporte <b>${eur(o.montant)}</b> (entreprise valorisée ${eur(o.pre_money)})</p>`;
}

function cartePerso(s, p) {
  const conf = confianceEnMots(s, p.id);
  const d = demande(p.id);
  const reglage = p.sorte === "banquier"
    ? `<label>Montant
         <input type="number" min="${p.regles.montant[0]}" max="${p.regles.montant[1]}" step="5000" value="${d.montant}"
                onchange="MB.majDemande('${p.id}','montant',this.value)"></label>
       ${p.id === "valdez" || p.id === "lazare" ? "" : `<label>Durée
         <select onchange="MB.majDemande('${p.id}','duree',this.value)">
           ${[4, 8, 12, 16, 20].map(n => `<option value="${n}" ${n === d.duree ? "selected" : ""}>${n} trimestres</option>`).join("")}
         </select></label>`}`
    : `<label>Part cédée
         <input type="number" min="5" max="${p.regles.max_part}" step="1" value="${d.pourcent}"
                onchange="MB.majDemande('${p.id}','pourcent',this.value)"> %</label>`;
  return `
    <div class="perso" data-id="${p.id}" data-sorte="${p.sorte}">
      ${portrait(p.id)}
      <div class="perso-corps">
        <div class="who">${p.nom}</div>
        <div class="role">${p.role} · ${p.caractere.toLowerCase()}
          ${p.vereux ? `<span class="tag r">risqué</span>` : `<span class="tag ${conf.cls}">confiance : ${conf.mot}</span>`}</div>
        <p class="desc">${p.description}</p>
        <div class="reglage">${reglage}</div>
        ${p.sorte === "banquier" ? ligneOffreBanquier(s, p.id) : ligneOffreInvestisseur(s, p.id)}
        <button class="btn btn-xs negocier" onclick="MB.negocier('${p.id}')">Négocier</button>
      </div>
    </div>`;
}

function scene(s) {
  const n = s.negociation;
  if (!n) return "";
  const p = personnage(n.personnageId);
  const o = n.offre;
  const replique = jeu.replique || p.repliques.ouverture;
  let resume;
  if (p.sorte === "banquier") {
    resume = o.mensualite && p.id !== "lazare"
      ? `${eur(n.demande.montant)} à ${pct(o.taux * 4)} par an, ${eur(o.mensualite)} par trimestre`
      : `${eur(n.demande.montant)} tout de suite, ${eur(o.total)} à rendre`;
  } else {
    resume = `${eur(o.montant)} contre ${n.demande.pourcent} % de votre entreprise`;
  }
  const conditions = (o.conditions || []).map(c => `<li>${c}</li>`).join("");
  return `
    <div class="card scene">
      <div class="talk">
        ${portrait(p.id)}
        <div>
          <div class="who">${p.nom}</div>
          <div class="role">${p.role}</div>
          <div class="bulle">${replique}</div>
          ${conditions ? `<ul class="conditions">${conditions}</ul>` : ""}
          <button class="choix choix-principal" onclick="MB.repondre('accepter')">Accepter : ${resume}</button>
          <button class="choix" onclick="MB.repondre('contre')">Contre-proposer une meilleure offre <span class="tag">il peut refuser</span></button>
          <button class="choix" onclick="MB.repondre('partir')">Partir voir quelqu'un d'autre</button>
        </div>
      </div>
    </div>`;
}

function offreOrsini(s) {
  if (!s.offre_orsini) return "";
  return `
    <div class="card scene">
      <div class="talk">
        ${portrait("orsini")}
        <div>
          <div class="who">Groupe Orsini</div>
          <div class="bulle">« Le groupe souhaite racheter votre entreprise. Pour votre part, nous proposons ${eur(s.offre_orsini.score)}. »</div>
          <button class="choix choix-principal" onclick="MB.accepterOrsini()">Vendre et terminer la partie</button>
          <button class="choix" onclick="MB.refuserOrsini()">Refuser et continuer</button>
        </div>
      </div>
    </div>`;
}

function resumeFinancement(s) {
  const prets = (s.prets || []).map(p => {
    const nom = p.banquierId ? personnage(p.banquierId).nom : "Banque";
    const etat = p.en_litige ? ` <span class="tag r">impayé</span>` : p.exige ? ` <span class="tag r">remboursement exigé</span>` : "";
    return `<li>${nom} : reste ${eur(p.capital_restant)}${etat}</li>`;
  }).join("");
  const invs = (s.investisseurs || []).map(i => `<li>${i.nom} : ${i.part.toFixed(0)} %</li>`).join("");
  return `
    <div class="card">
      <h2>Votre situation</h2>
      <p>Dette totale : <b>${eur(dette_totale(s))}</b> · Vous détenez <b>${s.part_detenue.toFixed(0)} %</b> de votre entreprise.</p>
      ${prets ? `<h3>Prêts en cours</h3><ul class="liste">${prets}</ul>` : ""}
      ${invs ? `<h3>Au capital</h3><ul class="liste">${invs}</ul>` : ""}
    </div>`;
}

export function renderArgent() {
  const s = jeu.s;
  const banquiers = banquiersVisibles(s).map(id => personnage(id));
  const investisseurs = PERSONNAGES.filter(p => p.sorte === "investisseur");
  return `
    ${offreOrsini(s)}
    ${scene(s)}
    ${resumeFinancement(s)}
    <div class="card">
      <h2>Emprunter</h2>
      <p class="aide">Chaque banquier a ses règles. Réglez votre demande, puis allez négocier.</p>
      <div class="perso-grille">${banquiers.map(p => cartePerso(s, p)).join("")}</div>
    </div>
    <div class="card">
      <h2>Lever des fonds</h2>
      <p class="aide">Un investisseur vous donne de l'argent contre une part de votre entreprise.</p>
      <div class="perso-grille">${investisseurs.map(p => cartePerso(s, p)).join("")}</div>
    </div>`;
}
