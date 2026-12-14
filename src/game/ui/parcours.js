// Le trimestre guidé : un écran par décision (bilan, prix, pub, équipe, produit, récap).
// Les champs gardent les identifiants du plateau, donc bindDecisionInputs() les câble tels quels.
import { CONFIG } from "../donnees/config.js";
import { MENTORE } from "../donnees/histoire.js";
import { chapitreCourant } from "../moteur/histoire.js";
import { budget_pub_total, equipe_total_fn } from "../moteur/marche.js";
import { previewTour, dilemmeActif } from "../moteur/partie.js";
import { fmt, fmt1 } from "../format.js";
import { jeu, NB_ETAPES } from "./etat-ui.js";
import { renderArgent } from "./argent.js";
import { renderTribunal, affairesEnAttente } from "./tribunal.js";
import {
  renderHistoire, renderAideDebut, renderDilemme, renderBilanCard, renderCollabsContent,
  renderPubCanaux, renderEquipeGrille, renderPrevision,
} from "./vues.js";

const NOMS = ["Bilan", "Prix", "Pub", "Équipe", "Produit", "Récap"];
const SEUIL_ARGENT = 30000;

const euros = (n) => `${fmt(n)} €`;
const signe = (n) => `${n >= 0 ? "+" : ""}${fmt(n)} €`;

function prevision() {
  const prev = previewTour(jeu.s);
  const fin = prev ? jeu.s.tresorerie + prev.benefice - prev.invest : jeu.s.tresorerie;
  return { prev, fin };
}

export function renderParcours() {
  const s = jeu.s;
  const tribunal = affairesEnAttente(s);
  const barre = `
    <div class="tabs tabs-guide">
      <button class="tab ${jeu.onglet === "argent" || jeu.onglet === "tribunal" ? "" : "active"}" data-onglet="plateau" onclick="MB.allerEtape(${jeu.etape})">Trimestre</button>
      <button class="tab ${jeu.onglet === "argent" ? "active" : ""}" data-onglet="argent" onclick="MB.switchTab('argent')">Argent</button>
      <button class="tab ${jeu.onglet === "tribunal" ? "active" : ""}" data-onglet="tribunal" onclick="MB.switchTab('tribunal')">Tribunal${tribunal ? ` <span class="badge">${tribunal}</span>` : ""}</button>
      <button class="tab tab-vue" data-vue="complete" onclick="MB.vue('complete')">Vue complète</button>
    </div>`;
  let contenu;
  if (jeu.onglet === "argent") contenu = `<div class="guide-section">${renderArgent()}</div>`;
  else if (jeu.onglet === "tribunal") contenu = `<div class="guide-section">${renderTribunal()}</div>`;
  else contenu = `${jeu.etape === 0 ? `${renderAideDebut()}${renderHistoire()}` : ""}${renderEcran()}`;
  return `<div class="vue vue-guide">${barre}${contenu}</div>`;
}

function renderEcran() {
  const s = jeu.s;
  const etape = Math.max(0, Math.min(NB_ETAPES - 1, jeu.etape));
  const dil = dilemmeActif(s);
  const { prev, fin } = prevision();
  const ecrans = [ecranBilan, ecranPrix, ecranPub, ecranEquipe, ecranProduit, ecranRecap];
  const { titre, corps, conseil } = ecrans[etape]({ s, dil, prev, fin });
  const points = NOMS.map((nom, i) => `
        <li class="${i < etape ? "fait" : i === etape ? "actuel" : ""}">
          <button type="button" onclick="MB.allerEtape(${i})" ${dil && i > 0 ? "disabled" : ""} ${i === etape ? 'aria-current="step"' : ""}>${nom}</button>
        </li>`).join("");
  const histoireActive = s.histoire && s.histoire.actif && !s.defi && chapitreCourant(s);
  return `
    <section class="parcours" aria-label="Trimestre ${s.tour}, étape ${etape + 1} sur ${NB_ETAPES}">
      <div class="parcours-tete">
        <p class="parcours-etape">Trimestre ${s.tour} · Étape ${etape + 1} sur ${NB_ETAPES}</p>
        <ol class="parcours-points">${points}</ol>
      </div>
      <h2>${titre}</h2>
      ${corps}
      <div class="parcours-conseil">
        ${histoireActive ? `<span class="pastille" aria-hidden="true">${MENTORE.initiales}</span>` : ""}
        <p><b>${histoireActive ? MENTORE.nom : "Conseil"}.</b> ${conseil}</p>
      </div>
      <div class="parcours-pied">
        <p class="parcours-prevue">Trésorerie prévue en fin de trimestre : <b id="tresorerie-prevue" class="${fin < 0 ? "neg" : fin < 10000 ? "warn" : ""}">${euros(fin)}</b></p>
        <div class="parcours-nav">
          <button class="btn btn-sec parcours-retour" onclick="MB.etapePrecedente()" ${etape === 0 ? "disabled" : ""}>Retour</button>
          ${etape < NB_ETAPES - 1
            ? `<button class="btn parcours-suivant" onclick="MB.etapeSuivante()" ${dil ? "disabled" : ""}>Suivant : ${NOMS[etape + 1]}</button>`
            : `<button class="btn btn-ok parcours-valider" onclick="MB.validerTour()">Valider le trimestre</button>`}
        </div>
      </div>
    </section>`;
}

function encartArgent(s, fin) {
  if (s.tresorerie >= SEUIL_ARGENT && fin >= 10000) return "";
  return `
      <div class="parcours-encart parcours-argent">
        <p><b>Besoin d'argent ?</b> Votre trésorerie baisse. Une banque peut vous prêter, un investisseur peut entrer au capital.</p>
        <button class="btn btn-sec btn-xs" onclick="MB.switchTab('argent')">Voir les banquiers et investisseurs</button>
      </div>`;
}

function ecranBilan({ s, dil, fin }) {
  const h = s.historique;
  const dernier = h.length ? h[h.length - 1] : null;
  const b = s.bilan_dernier;
  const affaires = affairesEnAttente(s);
  const collabs = s.collabs_offertes && s.collabs_offertes.length;
  const chiffres = dernier ? `
      <div class="parcours-chiffres">
        <div><span class="lbl">Trésorerie</span><span class="val">${euros(s.tresorerie)}</span></div>
        <div><span class="lbl">Ventes</span><span class="val">${fmt(dernier.ventes)}</span></div>
        <div><span class="lbl">Bénéfice</span><span class="val ${dernier.benefice >= 0 ? "pos" : "neg"}">${signe(dernier.benefice)}</span></div>
      </div>` : `
      <div class="parcours-chiffres">
        <div><span class="lbl">Trésorerie</span><span class="val">${euros(s.tresorerie)}</span></div>
      </div>
      <p class="parcours-texte">Rien ne s'est encore passé : c'est votre premier trimestre. Vous allez régler vos choix un par un, puis le marché donnera son verdict.</p>`;
  return {
    titre: dernier ? `Ce qui s'est passé au trimestre ${s.tour - 1}` : "Votre premier trimestre",
    corps: `
      ${chiffres}
      ${b && b.evenement ? `
      <div class="event">
        <div class="event-title">${b.evenement.titre}</div>
        <div class="event-txt">${b.evenement.texte}</div>
        <div class="event-effect">→ ${b.evenement.effet}</div>
      </div>` : ""}
      ${dil ? `<p class="parcours-texte"><b>Une décision vous attend avant de continuer :</b></p>${renderDilemme(dil)}` : ""}
      ${affaires ? `
      <div class="parcours-encart parcours-tribunal">
        <p><b>Une affaire vous attend au tribunal.</b> Mieux vaut la régler avant qu'elle ne coûte cher.</p>
        <button class="btn btn-sec btn-xs" onclick="MB.switchTab('tribunal')">Aller au tribunal</button>
      </div>` : ""}
      ${encartArgent(s, fin)}
      ${collabs ? `<div class="parcours-encart"><p><b>Une collaboration vous est proposée.</b></p>${renderCollabsContent()}</div>` : ""}
      ${b ? `<details class="parcours-details"><summary>Bilan détaillé du trimestre</summary>${renderBilanCard(h)}</details>` : ""}
      <button class="btn btn-sec parcours-comme-avant" onclick="MB.commeAvant()" ${dil ? "disabled" : ""}>${dernier ? "Comme le trimestre dernier" : "Garder les réglages de départ"} : aller au récap</button>`,
    conseil: "Lisez ce qui s'est passé, puis réglez vos choix avec Suivant. Rien à changer ? Le bouton « Comme le trimestre dernier » vous emmène directement au récap.",
  };
}

function ecranPrix({ s }) {
  const sec = CONFIG.SECTEURS[s.secteur];
  const d = s.decisions;
  const concurrents = Object.values(s.concurrents).filter((c) => c.alive)
    .map((c) => `<li>${c.nom} <b>${euros(c.prix || sec.prix_ref * c.prix_facteur)}</b></li>`).join("");
  return {
    titre: "Prix de vente",
    corps: `
      <p class="parcours-texte">Moins cher : plus de clients, mais moins de marge sur chaque vente.</p>
      <div class="field parcours-reglage">
        <span class="parcours-valeur" id="v-prix">${euros(d.prix)}</span>
        <input type="range" id="i-prix" min="${sec.prix_min}" max="${sec.prix_max}" step="1" value="${d.prix}" aria-label="Prix de vente">
        <p class="hint">Chaque produit vous coûte ${euros(sec.cout_unitaire)}. Vous gagnez <b id="v-marge">${euros(d.prix - sec.cout_unitaire)}</b> par vente.</p>
      </div>
      ${concurrents ? `<div class="parcours-repere"><p class="lbl">Prix des concurrents</p><ul>${concurrents}</ul></div>` : ""}`,
    conseil: d.prix <= sec.cout_unitaire
      ? `À ${euros(d.prix)}, vous vendez à perte : chaque produit vous coûte ${euros(sec.cout_unitaire)}. Montez votre prix.`
      : "Comparez avec les concurrents. Bien plus cher qu'eux, il faut une meilleure qualité pour garder les clients.",
  };
}

function ecranPub({ s }) {
  const d = s.decisions;
  const total = budget_pub_total(d);
  return {
    titre: "Pub",
    corps: `
      <p class="parcours-texte">La pub fait connaître votre boîte. Plus de budget, plus de clients, mais chaque euro rapporte un peu moins que le précédent.</p>
      <div class="field parcours-reglage">
        <span class="parcours-valeur" id="v-pub-total">${euros(total)}</span>
        <input type="range" id="i-pub-total" min="0" max="${Math.max(60000, total)}" step="1000" value="${total}" aria-label="Budget pub du trimestre">
        <p class="hint">Le budget est réparti tout seul entre les canaux qui marchent le mieux dans votre secteur.</p>
      </div>
      <details class="parcours-details">
        <summary>Réglages avancés : répartir entre les canaux</summary>
        ${renderPubCanaux(d)}
      </details>`,
    conseil: total <= 0
      ? "Sans pub, personne ne vous connaît. Même un petit budget aide à trouver des clients."
      : "Montez par petits pas en regardant la trésorerie prévue. Quand les ventes ne suivent plus, vous dépensez trop.",
  };
}

function ecranEquipe({ s, prev }) {
  const d = s.decisions;
  const metiers = "Tech améliore la qualité, Commercial fait vendre, Marketing rend la pub plus efficace, Opérations augmente ce que vous pouvez produire.";
  return {
    titre: "Équipe",
    corps: `
      <p class="parcours-texte">${equipe_total_fn(s)} personnes aujourd'hui. ${metiers}</p>
      ${renderEquipeGrille(d)}
      <p class="hint">Embaucher coûte ${euros(CONFIG.COUT_RECRUT)} par personne, licencier ${euros(CONFIG.COUT_LICENCIEMENT)}. Ensuite, chacun touche un salaire chaque trimestre.</p>`,
    conseil: prev && prev.saturation
      ? "Vos ventes sont bloquées : l'équipe ne peut pas produire plus. Embauchez, surtout en Opérations."
      : "N'embauchez que si les ventes suivent. Un salaire se paie chaque trimestre, même quand ça va mal.",
  };
}

function ecranProduit({ s }) {
  const d = s.decisions;
  return {
    titre: "Produit",
    corps: `
      <p class="parcours-texte">Ce budget améliore la qualité. Un meilleur produit garde mieux ses clients et supporte un prix plus haut.</p>
      <div class="field parcours-reglage">
        <span class="parcours-valeur" id="v-inv">${euros(d.invest_produit)}</span>
        <input type="range" id="i-inv" min="0" max="30000" step="500" value="${d.invest_produit}" aria-label="Budget qualité du produit">
        <p class="hint">Qualité actuelle : <b>${fmt1(s.qualite)} sur 100</b>.</p>
      </div>`,
    conseil: "La qualité baisse un peu chaque trimestre. Un petit budget régulier vaut mieux qu'un gros coup de temps en temps.",
  };
}

function ecranRecap({ s, prev, fin }) {
  const d = s.decisions;
  const changements = Object.entries(d.embauche).filter(([, n]) => n)
    .map(([p, n]) => `${n > 0 ? "+" : ""}${n} ${CONFIG.PROFILS[p].nom}`).join(", ");
  const ligne = (nom, valeur, etape) => `
        <li><span class="lbl">${nom}</span><span class="val${/\d/.test(valeur) ? "" : " val-texte"}">${valeur}</span>
          <button class="lien-bouton" onclick="MB.allerEtape(${etape})">Modifier</button></li>`;
  return {
    titre: "Récap",
    corps: `
      <ul class="parcours-recap">
        ${ligne("Prix", euros(d.prix), 1)}
        ${ligne("Pub", euros(budget_pub_total(d)), 2)}
        ${ligne("Équipe", changements || "pas de changement", 3)}
        ${ligne("Produit", euros(d.invest_produit), 4)}
      </ul>
      ${prev ? renderPrevision(prev) : ""}
      ${encartArgent(s, fin)}`,
    conseil: fin < 0
      ? "Avec ces choix, vous finissez à découvert. Baissez des dépenses ou passez par l'onglet Argent."
      : prev && prev.benefice < 0
        ? "Vous perdez de l'argent ce trimestre, mais il vous reste de quoi tenir. Surveillez la suite."
        : "Tout est prêt. Si la prévision vous va, validez le trimestre.",
  };
}
