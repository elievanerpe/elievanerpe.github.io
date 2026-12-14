// Rendu du jeu (porté de l'ancien index.html). Les actions sont dans main.js (window.MB).
import { CONFIG } from "../donnees/config.js";
import { renderArgent } from "./argent.js";
import { renderTribunal, affairesEnAttente } from "./tribunal.js";
import { fmt, fmt1 } from "../format.js";
import { jeu } from "./etat-ui.js";
import { sauver } from "../sauvegarde.js";
import { SUCCES, enregistrerFin, lirePalmares } from "../palmares.js";
import { defiDuJour, libelleDate, lireDefi, enregistrerDefi } from "../defi.js";
import { CHAPITRES, MENTORE } from "../donnees/histoire.js";
import { initHistoire, chapitreCourant, objectifsDuChapitre, conseil, trimestresRestants } from "../moteur/histoire.js";
import { saisonCourante, budget_pub_total, salaires_total, capacite_totale, bonus_equipe, equipe_total_fn } from "../moteur/marche.js";
import { valorisation, previewTour, dilemmeActif } from "../moteur/partie.js";
import { dette_totale } from "../moteur/prets.js";
import { valoConcurrent, prixRachatPropose } from "../moteur/rachats.js";
import { multiplicateurInternational, coutsInternational } from "../moteur/international.js";
import { renderParcours } from "./parcours.js";

export function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1800);
}

export function tooltip(evt, txt) {
  const tt = document.getElementById("tooltip");
  if (!txt) { tt.classList.remove("show"); return; }
  tt.textContent = txt;
  tt.classList.add("show");
  const x = Math.min(evt.clientX + 14, window.innerWidth - 280);
  const y = Math.min(evt.clientY + 14, window.innerHeight - 100);
  tt.style.left = x + "px";
  tt.style.top = y + "px";
}
document.addEventListener("mouseover", e => {
  const el = e.target.closest("[data-tt]");
  if (el) tooltip(e, el.dataset.tt);
});
document.addEventListener("mousemove", e => {
  const el = e.target.closest("[data-tt]");
  if (el) tooltip(e, el.dataset.tt);
});
document.addEventListener("mouseout", e => {
  if (!e.relatedTarget || !e.relatedTarget.closest("[data-tt]")) tooltip(e, null);
});

export function render() {
  const main = document.getElementById("main");
  const hdrSub = document.getElementById("hdr-sub");
  const hdrCash = document.getElementById("hdr-cash");

  if (!jeu.s) {
    hdrSub.textContent = "Nouvelle partie";
    hdrCash.textContent = "";
    hdrCash.className = "badge";
    renderAccueil(main);
    return;
  }
  const saison = saisonCourante(jeu.s.tour);
  const annee = Math.ceil(jeu.s.tour / 4);
  hdrSub.textContent = jeu.s.fin
    ? (jeu.s.fin.gagne ? "Partie terminée" : "Game Over")
    : (jeu.s.defi ? "Défi du jour · " : "") + `Année ${annee}${jeu.s.duree_id === "sandbox" ? "" : "/"+Math.ceil(jeu.s.duree_max/4)} · ${saison.libel}`;
  hdrCash.textContent = `${fmt(jeu.s.tresorerie)} €`;
  hdrCash.className = "badge " + (jeu.s.tresorerie < 10000 ? "bad" : jeu.s.tresorerie < 30000 ? "warn" : "ok");

  if (jeu.s.fin) { renderFin(main); return; }
  renderJeu(main);
}

// Carte du défi du jour sur l'accueil : même départ pour tout le monde aujourd'hui.
function renderCarteDefi() {
  const d = defiDuJour();
  const r = lireDefi();
  const sec = CONFIG.SECTEURS[d.secteur];
  const duree = CONFIG.DUREES.find(x => x.id === d.duree);
  const diff = CONFIG.DIFFICULTES.find(x => x.id === d.difficulte);
  const suivi = r.essais
    ? `Votre meilleur score aujourd'hui : <b>${fmt(r.meilleur)} €</b> (${r.essais} essai${r.essais > 1 ? 's' : ''}).`
    : "Pas encore tenté aujourd'hui.";
  return `
      <section class="defi-jour">
        <div class="defi-texte">
          <div class="defi-date">Défi du ${libelleDate(d.date)}</div>
          <h2>Même départ pour tout le monde aujourd'hui</h2>
          <p>${sec.nom} · ${duree.nom} de ${duree.trimestres / 4} ans · ${diff.nom}. Même hasard pour tous : seules vos décisions font la différence.</p>
          <p class="defi-suivi">${suivi}</p>
        </div>
        <button class="btn" onclick="MB.defiDuJour()">Relever le défi</button>
      </section>`;
}

export function renderAccueil(main) {
  const sauve = localStorage.getItem("ma-boite-v2");
  main.innerHTML = `
    <div class="accueil-wrap">
      <div class="accueil-hero">
        <p class="accueil-eyebrow">Nouvelle partie</p>
        <h1 class="accueil-title">Fondez votre boîte</h1>
        <p class="accueil-lead">
          Vous partez avec <b>${fmt(CONFIG.META.CAPITAL_DEPART)}&nbsp;€</b> en mode Équilibré. Chaque trimestre, vous réglez le prix, la pub et l'équipe, puis le marché donne son verdict.
        </p>
        <div class="accueil-input">
          <label for="boite-name">Nom de votre boîte</label>
          <input type="text" id="boite-name" value="Ma Boîte" placeholder="Nova, Lumen, Stride…" autocomplete="off">
        </div>
      </div>

      ${renderCarteDefi()}

      <div class="step-block">
        <div class="step-num">1</div>
        <div class="step-head">Choisissez votre secteur</div>
        <div class="row" id="secteurs"></div>
      </div>

      <div class="step-block" id="step2" style="display:none">
        <div class="step-num">2</div>
        <div class="step-head">Choisissez la durée de partie</div>
        <div class="row" id="durees"></div>
      </div>

      <div class="step-block" id="step3" style="display:none">
        <div class="step-num">3</div>
        <div class="step-head">Choisissez le niveau de difficulté</div>
        <div class="row" id="difficultes"></div>
      </div>

      ${sauve ? '<div style="text-align:center;margin-top:28px"><button class="btn btn-sec" onclick="MB.reprendre()">Reprendre la partie sauvegardée</button></div>' : ''}
    </div>
  `;
  let secteurSelected = null;
  let dureeSelected = null;
  const div = document.getElementById("secteurs");
  const accents = ["accent-purple", "accent-cyan", "accent-gold", "accent-pink"];
  let i = 0;
  for (const [id, s] of Object.entries(CONFIG.SECTEURS)) {
    const el = document.createElement("div");
    el.className = "sector-pick " + accents[i++ % accents.length];
    el.innerHTML = `
      <h3>${s.nom}</h3>
      <p>${s.desc}</p>
      <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap">
        <span class="badge gold">${fmt(s.prix_ref)} €</span>
        <span class="badge">${s.segments.length} segments</span>
      </div>
    `;
    el.onclick = () => {
      secteurSelected = id;
      for (const n of div.children) n.classList.remove("selected");
      el.classList.add("selected");
      document.getElementById("step2").style.display = "block";
      setTimeout(() => document.getElementById("step2")?.scrollIntoView({behavior:"smooth", block:"center"}), 60);
    };
    div.appendChild(el);
  }
  const divD = document.getElementById("durees");
  for (const d of CONFIG.DUREES) {
    const el = document.createElement("div");
    el.className = "duree-pick";
    el.innerHTML = `
      <div class="duree-head">
        <div class="duree-name">${d.nom}</div>
        <div class="duree-sub">${d.sub}</div>
      </div>
      <p>${d.desc}</p>
    `;
    el.onclick = () => {
      if (!secteurSelected) { toast("Choisissez un secteur d'abord"); return; }
      dureeSelected = d.id;
      for (const n of divD.children) n.classList.remove("selected");
      el.classList.add("selected");
      document.getElementById("step3").style.display = "block";
      setTimeout(() => document.getElementById("step3")?.scrollIntoView({behavior:"smooth", block:"center"}), 60);
    };
    divD.appendChild(el);
  }
  const divDi = document.getElementById("difficultes");
  for (const df of CONFIG.DIFFICULTES) {
    const el = document.createElement("div");
    el.className = "diff-pick diff-" + df.id;
    el.innerHTML = `
      <div class="diff-head">
        <div>
          <div class="diff-name">${df.nom}</div>
          <div class="diff-sub">${df.sub}</div>
        </div>
      </div>
      <p>${df.desc}</p>
      <div class="diff-cta">Lancer la partie </div>
    `;
    el.onclick = () => {
      if (!secteurSelected) { toast("Choisissez un secteur d'abord"); return; }
      if (!dureeSelected) { toast("Choisissez une durée d'abord"); return; }
      const nom = document.getElementById("boite-name").value.trim() || "Ma Boîte";
      window.MB.demarrer(secteurSelected, nom, dureeSelected, df.id);
    };
    divDi.appendChild(el);
  }
}


// Bandeau de l'histoire : chapitre en cours, objectifs, et la parole de la mentore.
export function renderHistoire() {
  const s = jeu.s;
  if (!s.histoire) initHistoire(s);
  const h = s.histoire;
  if (s.defi) return ''; // le défi du jour se joue sans histoire, pour que tout le monde parte pareil
  if (!h.actif) return `<p class="reprendre-histoire"><button class="btn btn-sec btn-xs" onclick="MB.modeLibre()">Reprendre l'histoire</button></p>`;
  const c = chapitreCourant(s);
  if (!c) {
    if (s.tour !== h.debut) return '';
    return `<section class="histoire"><div class="histoire-mentore"><span class="pastille">${MENTORE.initiales}</span><div>
      <p class="mentore-nom">${MENTORE.nom}</p>
      <p class="mentore-texte">Fin de l'histoire : ${h.reussis.length} chapitre${h.reussis.length > 1 ? 's' : ''} réussi${h.reussis.length > 1 ? 's' : ''} sur ${CHAPITRES.length}. La suite, c'est vous qui l'écrivez.</p>
      </div></div><button class="btn btn-sec btn-xs" onclick="MB.modeLibre()">Mode libre</button></section>`;
  }
  const reste = trimestresRestants(s);
  const liste = objectifsDuChapitre(s);
  const objectifs = liste.map(o => `<li class="${o.fait ? 'fait' : ''}">${o.texte}${o.progres ? ` <span class="progres">${o.progres}</span>` : ''}</li>`).join('');
  const debut = s.tour === h.debut;
  const restants = `${reste} trimestre${reste > 1 ? 's' : ''} restant${reste > 1 ? 's' : ''}`;
  // replié, le bandeau tient sur une ligne ; il se rouvre seul au premier trimestre d'un chapitre
  if (h.replie && (!debut || h.replie_tour === s.tour)) {
    const faits = liste.filter(o => o.fait).length;
    return `
    <section class="histoire replie" aria-label="Histoire">
      <p class="histoire-resume"><b>Chapitre ${h.chapitre + 1}/${CHAPITRES.length} · ${c.titre}</b> <span>${faits}/${liste.length} objectifs · ${restants}</span></p>
      <button class="btn btn-sec btn-xs histoire-replier" onclick="MB.replierHistoire()" aria-expanded="false">Afficher</button>
    </section>`;
  }
  const texte = aideDebutVisible(s) ? MENTORE.bienvenue : debut ? c.intro : conseil(s);
  // au premier trimestre d'un chapitre, on rappelle comment s'est fini le précédent
  const d = debut && h.dernier && h.dernier.chapitre === h.chapitre - 1 ? h.dernier : null;
  const annonce = !d ? ''
    : d.reussi ? `<p class="histoire-bravo">Chapitre ${d.chapitre + 1} réussi. ${d.texte || ''}</p>`
    : `<p class="histoire-rate">Le chapitre ${d.chapitre + 1} n'est pas réussi, mais l'histoire continue.</p>`;
  return `
    <section class="histoire" aria-label="Histoire">
      ${annonce}
      <div class="histoire-chapitre">
        <p class="histoire-num">Chapitre ${h.chapitre + 1}/${CHAPITRES.length} · ${restants}</p>
        <p class="histoire-titre">${c.titre}</p>
        <ul class="objectifs">${objectifs}</ul>
      </div>
      <div class="histoire-mentore">
        <span class="pastille" aria-hidden="true">${MENTORE.initiales}</span>
        <div>
          <p class="mentore-nom">${MENTORE.nom} <small>${MENTORE.role}</small></p>
          <p class="mentore-texte">${texte}</p>
        </div>
      </div>
      <div class="histoire-actions">
        <button class="btn btn-sec btn-xs" onclick="MB.modeLibre()" title="Jouer sans objectifs ni mentore">Mode libre</button>
        <button class="btn btn-sec btn-xs histoire-replier" onclick="MB.replierHistoire()" aria-expanded="true">Réduire</button>
      </div>
      ${aideDebutVisible(s) ? `
      <div class="histoire-etapes">
        <p class="mentore-etapes-titre">Votre premier trimestre, en 4 gestes</p>
        <ol class="mentore-etapes">${ETAPES_DEBUT}</ol>
        <button class="btn btn-xs" onclick="MB.fermerAide()">J'ai compris</button>
      </div>` : ''}
    </section>`;
}

// Les 4 gestes d'un tour, montrés au premier trimestre jusqu'à « J'ai compris ».
const ETAPES_DEBUT = `
        <li><b>Fixez votre prix.</b> Plus cher, vous gagnez plus par vente mais vous vendez moins.</li>
        <li><b>Réglez la pub.</b> Elle attire des clients, mais chaque euro rapporte un peu moins que le précédent.</li>
        <li><b>Ajustez l'équipe.</b> Assez de monde pour servir vos clients, pas trop pour garder de la trésorerie.</li>
        <li><b>Cliquez sur Valider le trimestre.</b> La prévision vous montre le résultat attendu avant de valider.</li>`;

// en mode guidé, ce sont les 6 écrans qui montrent les gestes : pas d'aide en plus
const aideDebutVisible = s => s.tour === 1 && !s.aide_vue && jeu.vue === 'complete';

// Avec l'histoire, c'est la mentore qui donne les gestes dans son bandeau ; sans histoire
// (mode libre, défi du jour), ils restent dans cet encadré à part.
export function renderAideDebut() {
  const s = jeu.s;
  if (!aideDebutVisible(s)) return '';
  if (!s.defi && s.histoire && s.histoire.actif && chapitreCourant(s)) return '';
  return `
    <section class="aide-debut" aria-label="Comment jouer">
      <p class="aide-titre">Votre premier trimestre</p>
      <ol>${ETAPES_DEBUT}</ol>
      <button class="btn btn-sec btn-xs" onclick="MB.fermerAide()">J'ai compris</button>
    </section>`;
}

export function renderJeu(main) {
  // par défaut, le trimestre se joue écran par écran ; le plateau complet reste au choix
  if (jeu.vue !== 'complete') {
    main.innerHTML = renderParcours();
    bindDecisionInputs();
    return;
  }
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  const d = jeu.s.decisions;
  const h = jeu.s.historique;
  const dernier = h.length ? h[h.length - 1] : null;
  const dil = dilemmeActif(jeu.s);
  const dec = renderDecisions(sec, d);

  main.innerHTML = `
    <div class="vue vue-${['argent','tribunal'].includes(jeu.onglet) ? jeu.onglet : 'plateau'}">
    <div class="tabs">
      <button class="tab tab-bureau ${['argent','tribunal'].includes(jeu.onglet)?'':'active'}" data-onglet="plateau" onclick="MB.switchTab('dashboard')">Plateau</button>
      <button class="tab tab-mobile ${jeu.onglet==='dashboard'?'active':''}" data-onglet="dashboard" onclick="MB.switchTab('dashboard')">Tableau</button>
      <button class="tab tab-mobile ${jeu.onglet==='decisions'?'active':''}" data-onglet="decisions" onclick="MB.switchTab('decisions')">Décisions</button>
      <button class="tab ${jeu.onglet==='argent'?'active':''}" data-onglet="argent" onclick="MB.switchTab('argent')">Argent</button>
      <button class="tab ${jeu.onglet==='tribunal'?'active':''}" data-onglet="tribunal" onclick="MB.switchTab('tribunal')">Tribunal${affairesEnAttente(jeu.s) ? ` <span class="badge">${affairesEnAttente(jeu.s)}</span>` : ''}</button>
      <button class="tab tab-mobile ${jeu.onglet==='bilan'?'active':''}" data-onglet="bilan" onclick="MB.switchTab('bilan')">Bilan</button>
      <button class="tab tab-mobile ${jeu.onglet==='journal'?'active':''}" data-onglet="journal" onclick="MB.switchTab('journal')">Journal</button>
      <button class="tab tab-vue" data-vue="guide" onclick="MB.vue('guide')">Vue guidée</button>
    </div>

    ${dil ? renderDilemme(dil) : ''}
    ${renderAideDebut()}
    ${renderHistoire()}

    <div class="grid grid-plateau">
      <div class="col ${jeu.onglet==='dashboard'?'show':''}">
        ${renderDashboard(sec, dernier)}
        ${renderConcurrents(sec)}
      </div>
      <div class="col ${jeu.onglet==='decisions'?'show':''}">
        ${dec.choix}
      </div>
      <div class="col ${jeu.onglet==='decisions'?'show':''}">
        ${dec.equipe}
      </div>
      <div class="col ${jeu.onglet==='bilan'?'show':''}">
        ${renderBilanCard(h)}
        ${renderCroissance()}
        <div class="journal-bureau">${renderPresse()}</div>
      </div>
    </div>

    <div class="grid" style="margin-top:14px">
      <div class="col ${jeu.onglet==='argent'?'show':''} full">
        ${jeu.onglet==='argent' ? renderArgent() : ''}
      </div>
      <div class="col ${jeu.onglet==='tribunal'?'show':''} full">
        ${jeu.onglet==='tribunal' ? renderTribunal() : ''}
      </div>
      <div class="col col-plateau ${jeu.onglet==='journal'?'show':''} full">
        ${renderPresse()}
      </div>
    </div>
    </div>
  `;
  // bind sliders
  bindDecisionInputs();
}



export function renderDashboard(sec, dernier) {
  const h = jeu.s.historique;
  const burn = (dernier && dernier.benefice < 0) ? -dernier.benefice : 0;
  const runway = burn > 0 ? Math.floor(jeu.s.tresorerie / burn) : null;
  const totalEq = equipe_total_fn(jeu.s);
  const valoNow = valorisation(jeu.s);
  const scoreNow = valoNow * (jeu.s.part_detenue||100)/100;
  const trState = jeu.s.tresorerie < 10000 ? 'neg' : jeu.s.tresorerie < 30000 ? 'warn' : '';

  return `
    <div class="card accent-gold">
      <h2>${jeu.s.nom}<span class="small-tag">${sec.nom}</span>${jeu.s.difficulte_id ? `<span class="small-tag diff-tag-${jeu.s.difficulte_id}">${(CONFIG.DIFFICULTES.find(d=>d.id===jeu.s.difficulte_id)||{}).nom || ''}</span>`:''}</h2>

      ${jeu.s.duree_id === "sandbox" ? '' : `
        <div class="progress-trim" data-tt="Avancement de la partie : ${jeu.s.tour-1}/${jeu.s.duree_max} trimestres joués">
          <div class="progress-trim-fill" style="width:${Math.min(100, (jeu.s.tour-1)/jeu.s.duree_max*100).toFixed(1)}%"></div>
        </div>
      `}

      <div class="hero-stat">
        <div class="lbl">Trésorerie</div>
        <div class="val">${fmt(jeu.s.tresorerie)} €</div>
        <div class="sub">
          ${runway !== null ? `<span class="${runway < 4 ? 'neg' : ''}">Runway ${runway} trim.</span>` : ''}
          ${runway !== null && dernier ? ' · ' : ''}
          ${dernier ? `<span class="${dernier.benefice>=0?'pos':'neg'}">${dernier.benefice>=0?'+':''}${fmt(dernier.benefice)} €/trim</span>` : 'Premier trimestre'}
        </div>
      </div>

      ${dernier ? `
        <div class="kpi-grid kpi-grid-2" style="margin-bottom:10px">
          <div class="kpi-box" data-tt="Chiffre d'affaires du dernier trimestre.">
            <div class="lbl">CA · trim.</div>
            <div class="val ca">${fmt(dernier.ca)} €</div>
          </div>
          <div class="kpi-box" data-tt="Part de marché agrégée sur tous les segments (national + international).">
            <div class="lbl">Part de marché</div>
            <div class="val">${(dernier.pdm*100).toFixed(1)} %</div>
          </div>
        </div>
      ` : ''}

      ${renderChart()}

      <div class="kpi-grid kpi-grid-2" style="margin-top:10px">
        <div class="kpi-box" data-tt="Valorisation × vos parts détenues. C'est votre score final.">
          <div class="lbl">Score estimé</div>
          <div class="val">${fmt(scoreNow)} €</div>
          <div class="sub">${(jeu.s.part_detenue||100).toFixed(0)}% de ${fmt(valoNow)} €</div>
        </div>
        <div class="kpi-box" data-tt="Capacité productive = somme employés × capacité du profil.">
          <div class="lbl">Équipe</div>
          <div class="val">${totalEq}</div>
          <div class="sub">cap. ${fmt(capacite_totale(jeu.s))} u.</div>
        </div>
      </div>

      <details>
        <summary>Détails produit & marque</summary>
        <div class="kpi-grid kpi-grid-2">
          <div class="kpi-box" data-tt="Qualité produit : monte avec la R&D (bonus tech), se déprécie lentement.">
            <div class="lbl">Qualité</div>
            <div class="val">${fmt1(jeu.s.qualite)}<span style="font-size:14px;color:var(--mut);font-weight:500"> /100</span></div>
          </div>
          <div class="kpi-box" data-tt="Notoriété : monte avec la pub, se déprécie à chaque tour.">
            <div class="lbl">Notoriété</div>
            <div class="val">${fmt(jeu.s.notoriete)}</div>
          </div>
          <div class="kpi-box" data-tt="NPS (-100 à +100) : satisfaction client. Dépend qualité vs prix.">
            <div class="lbl">NPS</div>
            <div class="val ${jeu.s.nps < 0 ? 'neg' : jeu.s.nps > 30 ? 'pos' : ''}">${fmt1(jeu.s.nps)}</div>
          </div>
          <div class="kpi-box" data-tt="Capital restant dû sur tous les prêts.">
            <div class="lbl">Dettes</div>
            <div class="val ${dette_totale(jeu.s) > jeu.s.tresorerie * 2 ? 'warn' : ''}">${fmt(dette_totale(jeu.s))} €</div>
          </div>
        </div>
      </details>

      ${jeu.s.bilan_dernier && jeu.s.bilan_dernier.seg_results ? `
        <details>
          <summary>Segments de marché</summary>
          ${jeu.s.bilan_dernier.seg_results.map((r,i) => `
            <div class="seg-row"><span>${r.nom}</span><span style="color:var(--acc-2);font-weight:600">${(r.share*100).toFixed(1)}%</span></div>
            <div class="seg-bar"><div class="seg-bar-fill" style="width:${Math.min(100, r.share*100).toFixed(0)}%"></div></div>
          `).join('')}
        </details>
      ` : ''}

      ${jeu.s.milestones_atteints.length ? `
        <details><summary>Jalons · ${jeu.s.milestones_atteints.length}/${CONFIG.MILESTONES.length}</summary>
          ${jeu.s.milestones_atteints.map(id => {
            const m = CONFIG.MILESTONES.find(x => x.id === id);
            return `<div style="font-size:14px;padding:4px 0;color:var(--ok-2)">✓ ${m ? m.nom : id}</div>`;
          }).join('')}
        </details>` : ''}

      ${(jeu.s.duree_id === "sandbox" || (jeu.s.duree_id !== "sprint" && jeu.s.tour > 20)) ? `
        <details style="margin-top:12px">
          <summary>Terminer la partie maintenant</summary>
          <p style="font-size:14px;color:var(--mut);margin:6px 0 10px">Fige votre score et termine la partie immédiatement.</p>
          <button class="btn btn-sec" style="width:100%" onclick="MB.terminerPartie()">Terminer et calculer le score</button>
        </details>
      ` : ''}
    </div>
  `;
}



export function renderConcurrents(sec) {
  return `
    <div class="card">
      <h2>Concurrents</h2>
      ${Object.values(jeu.s.concurrents).filter(c=>c.alive).map(c => `
        <div class="compet-row" data-tt="${c.personnalite || CONFIG.CONCURRENTS[Object.keys(CONFIG.CONCURRENTS).find(k=>CONFIG.CONCURRENTS[k].nom===c.nom)]?.personnalite || ''}">
          <div class="compet-info">
            <div class="compet-name">${c.nom}<span class="small-tag">${c.type}</span></div>
            <div class="compet-sub">Qualité ${fmt1(c.qualite)} · Notor. ${fmt(c.notoriete)}</div>
          </div>
          <div class="compet-stats">
            <div class="compet-pdm">${((c.pdm||0)*100).toFixed(1)} %</div>
            <div class="compet-price">${fmt(c.prix || sec.prix_ref*c.prix_facteur)} €</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderDecisions(sec, d) {
  const totalPub = budget_pub_total(d);
  const totalEmb = Object.values(d.embauche).reduce((a,b)=>a+b, 0);
  const totalCoutRH = Object.entries(d.embauche).reduce((s,[p,n]) => {
    if (n > 0) return s + n * CONFIG.COUT_RECRUT;
    if (n < 0) return s + Math.min(-n, jeu.s.equipe[p]) * CONFIG.COUT_LICENCIEMENT;
    return s;
  }, 0);
  const prev = previewTour(jeu.s);
  return { choix: `
    <div class="card">
      <h2>Décisions · T${jeu.s.tour}</h2>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Prix de vente par unité. Impact fort sur part de marché (élasticité ${sec.elasticite}).">Prix</span>
          <span class="val" id="v-prix">${fmt(d.prix)} €</span>
        </div>
        <input type="range" id="i-prix" min="${sec.prix_min}" max="${sec.prix_max}" step="1" value="${d.prix}">
        <div class="hint">Coût unit. ${fmt(sec.cout_unitaire)} € : marge brute <b id="v-marge">${fmt(d.prix - sec.cout_unitaire)} €</b> · ref ${fmt(sec.prix_ref)} €</div>
      </div>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Budget total réparti sur 4 canaux ci-dessous. Chaque canal a son efficacité propre.">Budget pub total</span>
          <span class="val">${fmt(totalPub)} €</span>
        </div>
        ${renderPubCanaux(d)}
      </div>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Argent dépensé pour améliorer la qualité (qui se déprécie à chaque tour).">Invest. produit (R&D)</span>
          <span class="val" id="v-inv">${fmt(d.invest_produit)} €</span>
        </div>
        <input type="range" id="i-inv" min="0" max="30000" step="500" value="${d.invest_produit}">
        <div class="hint">Impact qualité sectoriel : ×${sec.qualite_impact}</div>
      </div>
    </div>
  `, equipe: `
    <div class="card">
      <h2>Équipe et prévision</h2>
      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Chaque profil apporte des bonus spécifiques. Tech : qualité. Commercial : ventes. Marketing : efficacité pub. Ops : capacité + baisse coût.">Équipe</span>
          <span class="val">${equipe_total_fn(jeu.s)} pers.</span>
        </div>
        ${renderEquipeGrille(d)}
        <div class="hint">Embauche : ${fmt(CONFIG.COUT_RECRUT)} €/pers. · Licenciement : ${fmt(CONFIG.COUT_LICENCIEMENT)} €/pers.<br>Coût RH ponctuel ce tour : <b>${fmt(totalCoutRH)} €</b></div>
      </div>

      ${prev ? renderPrevision(prev) : ''}
    </div>
    <button class="btn btn-ok valider-trimestre" onclick="MB.validerTour()">Valider le trimestre</button>
  ` };
}

// Les 4 canaux de pub, chacun avec son réglage.
export function renderPubCanaux(d) {
  return `
        <div class="pub-mix">
          ${Object.entries(CONFIG.CANAUX_PUB).map(([k, cfg]) => {
            const aff = cfg.affinite[jeu.s.secteur] || 1;
            return `
            <div class="pub-row" data-tt="${cfg.nom}. Efficacité ${cfg.efficacite}, variance ${(cfg.variance*100).toFixed(0)}%, affinité ${jeu.s.secteur} ${aff.toFixed(2)}×. ${cfg.cumule ? 'Cumulatif (SEO).' : ''}">
              <span class="pname">${cfg.nom}</span>
              <input type="range" min="0" max="15000" step="250" value="${d.pub[k]}" data-canal="${k}" class="pub-slider">
              <span class="pval" id="pv-${k}">${fmt(d.pub[k])} €</span>
            </div>`;
          }).join('')}
        </div>`;
}

// Les 4 métiers avec leurs boutons + et −.
export function renderEquipeGrille(d) {
  return `
        <div class="team-grid">
          ${Object.entries(CONFIG.PROFILS).map(([p, cfg]) => `
            <div class="team-box" data-tt="${cfg.nom} : ${fmt(cfg.salaire)} €/trim, capacité ${cfg.capacite}/pers. ${cfg.bonus_qualite?'Qualité +'+cfg.bonus_qualite+'/pers.':''} ${cfg.bonus_vente?'Ventes +'+(cfg.bonus_vente*100).toFixed(0)+'%/pers.':''} ${cfg.bonus_pub?'Pub +'+(cfg.bonus_pub*100).toFixed(0)+'%/pers.':''} ${cfg.bonus_cout?'Coût '+(cfg.bonus_cout*100).toFixed(1)+'%/pers.':''}">
              <div class="tname">${cfg.nom}</div>
              <div class="tctrl">
                <div class="tcount">${jeu.s.equipe[p]}<span style="font-size:14px;color:var(--acc-2);margin-left:4px">${d.embauche[p]>0?'+':''}${d.embauche[p]||''}</span></div>
                <div class="tbtns">
                  <button class="tbtn" data-emb="${p}" data-val="-1" ${jeu.s.equipe[p]+d.embauche[p]<=0?'disabled':''}>−</button>
                  <button class="tbtn" data-emb="${p}" data-val="1">+</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
  `;
}

// La prévision du trimestre, sans événement. refreshPreview() la met à jour pendant les réglages.
export function renderPrevision(prev) {
  const delta = prev.benefice - prev.invest;
  return `
      <div class="preview-box">
        <h4>Prévisualisation du trimestre (sans événement)</h4>
        <div class="kpi-row"><span class="lbl">Ventes estimées</span><span class="val">${fmt(prev.ventes)} u. ${prev.saturation ? '<span class="warn">(cap. saturée)</span>' : ''}</span></div>
        <div class="kpi-row"><span class="lbl">CA estimé</span><span class="val ca">${fmt(prev.ca)} €</span></div>
        <div class="kpi-row"><span class="lbl">Charges estimées</span><span class="val">-${fmt(prev.charges)} €</span></div>
        <div class="kpi-row"><span class="lbl">Bénéfice estimé</span><span class="val ${prev.benefice >= 0 ? 'pos' : 'neg'}">${prev.benefice >= 0 ? '+' : ''}${fmt(prev.benefice)} €</span></div>
        <div class="kpi-row"><span class="lbl">Invest produit</span><span class="val">-${fmt(prev.invest)} €</span></div>
        <div class="kpi-row"><span class="lbl">Δ Trésorerie</span><span class="val ${delta >= 0 ? 'pos' : 'neg'}">${delta >= 0 ? '+' : ''}${fmt(delta)} €</span></div>
      </div>`;
}

export function renderCroissance() {
  const hasPays = jeu.s.pays_ouverts && Object.keys(jeu.s.pays_ouverts).length;
  const hasCollabs = jeu.s.collabs_offertes && jeu.s.collabs_offertes.length;
  return `
    ${hasCollabs ? `<div class="card accent-pink" style="margin-top:14px"><h2>Collaborations proposées</h2>${renderCollabsContent()}</div>` : ''}
    <div class="card accent-cyan" style="margin-top:14px">
      <h2>Croissance &amp; financement</h2>
      <p class="aide">Prêts et levées de fonds : onglet <a href="#" onclick="MB.switchTab('argent');return false">Argent</a>.</p>
      <details>
        <summary>Racheter un concurrent</summary>
        ${renderRachatsContent()}
      </details>
      <details ${hasPays ? 'open' : ''}>
        <summary>International${hasPays ? ` · ${Object.keys(jeu.s.pays_ouverts).length} marché` + (Object.keys(jeu.s.pays_ouverts).length>1?'s':'') : ''}</summary>
        ${renderInternationalContent()}
      </details>
    </div>
  `;
}

export function renderInternationalContent() {
  const paysIds = Object.keys(CONFIG.PAYS);
  const ouverts = jeu.s.pays_ouverts || {};
  return `
    ${paysIds.map(id => {
      const cfg = CONFIG.PAYS[id];
      const po = ouverts[id];
      const aff = cfg.affinite_secteur[jeu.s.secteur] || 1;
      if (po) {
        const adoption_pct = Math.round(po.adoption * 100);
        const bonus_demande = cfg.demande_mul * Math.min(1, po.adoption) * aff;
        return `
          <div class="collab-row">
            <div class="collab-info">
              <div><b>${cfg.nom}</b> <span class="small-tag">adoption ${adoption_pct}%</span></div>
              <div class="seg-bar" style="margin-top:4px"><div class="seg-bar-fill" style="width:${adoption_pct}%"></div></div>
              <div class="collab-sub" style="margin-top:4px">+${(bonus_demande*100).toFixed(0)}% demande · risque ${(cfg.risque*100).toFixed(0)}%/trim</div>
            </div>
            <div style="text-align:right">
              <div class="collab-cost">-${fmt(cfg.cout_trim)} €/trim</div>
            </div>
          </div>
        `;
      }
      const canAfford = jeu.s.tresorerie >= cfg.cout_ouverture;
      return `
        <div class="collab-row">
          <div class="collab-info">
            <div><b>${cfg.nom}</b> <span class="small-tag">affinité ×${aff.toFixed(2)}</span></div>
            <div class="collab-sub">+${(cfg.demande_mul*aff*100).toFixed(0)}% demande sur ${cfg.adoption_tours} trim · risque ${(cfg.risque*100).toFixed(0)}%</div>
            <div class="collab-sub">Puis ${fmt(cfg.cout_trim)} €/trim</div>
          </div>
          <div style="text-align:right">
            <div class="collab-cost">-${fmt(cfg.cout_ouverture)} €</div>
            <button class="btn btn-xs ${canAfford?'':'btn-sec'}" ${canAfford?'':'disabled'} onclick="MB.ouvrirPays('${id}')">${canAfford?'Ouvrir':'Trop cher'}</button>
          </div>
        </div>
      `;
    }).join('')}
    ${Object.keys(ouverts).length ? `
      <div class="kpi-row" style="margin-top:8px;border-top:1px solid var(--bordure);padding-top:8px">
        <span class="lbl">Bonus demande · coûts/trim</span>
        <span class="val"><span class="pos">+${(multiplicateurInternational(jeu.s)*100).toFixed(0)}%</span> · <span class="neg">-${fmt(coutsInternational(jeu.s))} €</span></span>
      </div>
    ` : ''}
  `;
}

export function renderRachatsContent() {
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  const cibles = Object.entries(jeu.s.concurrents).filter(([id,c]) => c.alive);
  if (!cibles.length) return '<p style="color:var(--mut);font-size:14px">Plus aucun concurrent à racheter.</p>';
  return `
    ${cibles.map(([id, c]) => {
      const prix = prixRachatPropose(c, sec);
      const canAfford = jeu.s.tresorerie >= prix;
      return `
        <div class="collab-row">
          <div class="collab-info">
            <div><b>${c.nom}</b></div>
            <div class="collab-sub">PDM ${((c.pdm||0)*100).toFixed(1)}% · qualité ${fmt1(c.qualite)} · notor. ${fmt(c.notoriete)}</div>
          </div>
          <div style="text-align:right">
            <div class="collab-cost">-${fmt(prix)} €</div>
            <button class="btn btn-xs ${canAfford?'':'btn-sec'}" ${canAfford?'':'disabled'} onclick="MB.proposerRachat('${id}')">${canAfford?'Négocier':'Trop cher'}</button>
          </div>
        </div>
      `;
    }).join('')}
    ${jeu.s.rachats && jeu.s.rachats.length ? `<details style="margin-top:8px"><summary>Rachats passés (${jeu.s.rachats.length})</summary>
      ${jeu.s.rachats.map(r => `<div style="font-size:14px;padding:3px 0;color:var(--mut)">T${r.tour} · ${r.nom} racheté ${fmt(r.prix)} €</div>`).join('')}
    </details>` : ''}
  `;
}

export function renderCollabsContent() {
  const offres = jeu.s.collabs_offertes || [];
  if (!offres.length) return '<p style="color:var(--mut);font-size:14px">Aucune proposition ce trimestre.</p>';
  return offres.map(c => {
    const gainStr = c.mesure === 'notoriete' ? `${fmt(c.gain_min)} à ${fmt(c.gain_max)} notoriété`
                 : c.mesure === 'demande' ? `demande ×${c.demande_min.toFixed(2)}–${c.demande_max.toFixed(2)} (${c.duree||3} trim.)`
                 : c.mesure === 'qualite' ? `+${c.qualite_bonus} qualité` : '';
    const canPay = jeu.s.tresorerie >= c.cout;
    return `
      <div class="collab-row">
        <div class="collab-info">
          <div><b>${c.nom}</b></div>
          <div class="collab-sub">Gain : ${gainStr}</div>
        </div>
        <div style="text-align:right">
          <div class="collab-cost">-${fmt(c.cout)} €</div>
          <button class="btn btn-xs ${canPay ? '' : 'btn-sec'}" ${canPay ? '' : 'disabled'} onclick="MB.accepterCollab('${c.id}')">${canPay ? 'Accepter' : 'Trop cher'}</button>
        </div>
      </div>
    `;
  }).join('');
}

export function renderInternational() {
  const paysIds = Object.keys(CONFIG.PAYS);
  const ouverts = jeu.s.pays_ouverts || {};
  return `
    <div class="card" style="margin-top:14px">
      <h2>International</h2>
      ${paysIds.map(id => {
        const cfg = CONFIG.PAYS[id];
        const po = ouverts[id];
        const aff = cfg.affinite_secteur[jeu.s.secteur] || 1;
        if (po) {
          const adoption_pct = Math.round(po.adoption * 100);
          const bonus_demande = cfg.demande_mul * Math.min(1, po.adoption) * aff;
          return `
            <div class="collab-row">
              <div class="collab-info">
                <div><b>${cfg.nom}</b> <span class="small-tag">adoption ${adoption_pct}%</span></div>
                <div class="seg-bar" style="margin-top:4px"><div class="seg-bar-fill" style="width:${adoption_pct}%"></div></div>
                <div class="collab-sub" style="margin-top:4px">Demande actuelle +${(bonus_demande*100).toFixed(0)}% · risque ${(cfg.risque*100).toFixed(0)}%/trim</div>
              </div>
              <div style="text-align:right">
                <div class="collab-cost">-${fmt(cfg.cout_trim)} €/trim</div>
              </div>
            </div>
          `;
        }
        const canAfford = jeu.s.tresorerie >= cfg.cout_ouverture;
        return `
          <div class="collab-row">
            <div class="collab-info">
              <div><b>${cfg.nom}</b> <span class="small-tag">affinité ${jeu.s.secteur} ×${aff.toFixed(2)}</span></div>
              <div class="collab-sub">+${(cfg.demande_mul*aff*100).toFixed(0)}% demande à pleine adoption · ${cfg.adoption_tours} trim. · risque ${(cfg.risque*100).toFixed(0)}%/trim</div>
              <div class="collab-sub">Coût récurrent : ${fmt(cfg.cout_trim)} €/trim</div>
            </div>
            <div style="text-align:right">
              <div class="collab-cost">-${fmt(cfg.cout_ouverture)} €</div>
              <button class="btn btn-xs ${canAfford?'':'btn-sec'}" ${canAfford?'':'disabled'} onclick="MB.ouvrirPays('${id}')">${canAfford?'Ouvrir':'Trop cher'}</button>
            </div>
          </div>
        `;
      }).join('')}
      ${Object.keys(ouverts).length ? `
        <div class="kpi-row" style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px">
          <span class="lbl">Bonus demande total · coûts/trim</span>
          <span class="val">+${(multiplicateurInternational(jeu.s)*100).toFixed(0)}% · -${fmt(coutsInternational(jeu.s))} €</span>
        </div>
      ` : ''}
    </div>
  `;
}

export function renderRachats() {
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  const cibles = Object.entries(jeu.s.concurrents).filter(([id,c]) => c.alive);
  if (!cibles.length) return '';
  return `
    <div class="card" style="margin-top:14px">
      <h2>Rachats possibles</h2>
      ${cibles.map(([id, c]) => {
        const prix = prixRachatPropose(c, sec);
        const canAfford = jeu.s.tresorerie >= prix;
        return `
          <div class="collab-row">
            <div class="collab-info">
              <div><b>${c.nom}</b></div>
              <div class="collab-sub">PDM ${((c.pdm||0)*100).toFixed(1)}% · qualité ${fmt1(c.qualite)} · notor. ${fmt(c.notoriete)}</div>
            </div>
            <div style="text-align:right">
              <div class="collab-cost">-${fmt(prix)} €</div>
              <button class="btn btn-xs ${canAfford?'':'btn-sec'}" ${canAfford?'':'disabled'} onclick="MB.proposerRachat('${id}')">${canAfford?'Négocier':'Trop cher'}</button>
            </div>
          </div>
        `;
      }).join('')}
      ${jeu.s.rachats && jeu.s.rachats.length ? `<details style="margin-top:8px"><summary>Rachats passés (${jeu.s.rachats.length})</summary>
        ${jeu.s.rachats.map(r => `<div style="font-size:14px;padding:3px 0">T${r.tour} · ${r.nom} racheté ${fmt(r.prix)} € · +${fmt1(r.qualite_gain)} qualité, +${fmt(r.notoriete_gain)} notoriété</div>`).join('')}
      </details>` : ''}
    </div>
  `;
}

export function renderCollabs() {
  const offres = jeu.s.collabs_offertes || [];
  return `
    <div class="card" style="margin-top:14px">
      <h2>Opportunités de collab</h2>
      ${offres.length === 0 ? '<p style="color:var(--mut);font-size:14px;margin:4px 0">Aucune proposition ce trimestre.</p>' :
        offres.map(c => {
          const gainStr = c.mesure === 'notoriete' ? `${fmt(c.gain_min)} à ${fmt(c.gain_max)} notoriété`
                       : c.mesure === 'demande' ? `demande ×${c.demande_min.toFixed(2)}–${c.demande_max.toFixed(2)} (${c.duree||3} trim.)`
                       : c.mesure === 'qualite' ? `+${c.qualite_bonus} qualité` : '';
          const canPay = jeu.s.tresorerie >= c.cout;
          return `
            <div class="collab-row">
              <div class="collab-info">
                <div><b>${c.nom}</b></div>
                <div class="collab-sub">Gain estimé : ${gainStr}</div>
              </div>
              <div style="text-align:right">
                <div class="collab-cost">-${fmt(c.cout)} €</div>
                <button class="btn btn-xs ${canPay ? '' : 'btn-sec'}" ${canPay ? '' : 'disabled'} onclick="MB.accepterCollab('${c.id}')">${canPay ? 'Accepter' : 'Trop cher'}</button>
              </div>
            </div>
          `;
        }).join('')}
    </div>
  `;
}

function remplirJauge(r) {
  const pct = ((r.value - r.min) / (r.max - r.min)) * 100;
  r.style.setProperty('--rempli', `${pct}%`);
}

export function bindDecisionInputs() {
  document.querySelectorAll('#main input[type=range]').forEach((r) => {
    remplirJauge(r);
    r.addEventListener('input', () => remplirJauge(r));
  });
  const prixEl = document.getElementById("i-prix");
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  if (prixEl) {
    prixEl.oninput = () => {
      const v = +prixEl.value;
      jeu.s.decisions.prix = v;
      document.getElementById("v-prix").textContent = fmt(v) + " €";
      document.getElementById("v-marge").textContent = fmt(v - sec.cout_unitaire) + " €";
      refreshPreview();
    };
  }
  const invEl = document.getElementById("i-inv");
  if (invEl) {
    invEl.oninput = () => {
      const v = +invEl.value;
      jeu.s.decisions.invest_produit = v;
      document.getElementById("v-inv").textContent = fmt(v) + " €";
      refreshPreview();
    };
  }
  // slider pub total : répartit automatiquement selon affinités secteur
  const pubTotalEl = document.getElementById("i-pub-total");
  if (pubTotalEl) {
    pubTotalEl.oninput = () => {
      const total = +pubTotalEl.value;
      // répartit proportionnellement selon affinité secteur
      const weights = Object.entries(CONFIG.CANAUX_PUB).map(([k, cfg]) => ({
        k, w: (cfg.affinite[jeu.s.secteur] || 1) * cfg.efficacite
      }));
      const sum = weights.reduce((a,b) => a + b.w, 0);
      for (const {k, w} of weights) {
        const val = Math.round((total * w / sum) / 250) * 250;
        jeu.s.decisions.pub[k] = val;
        const el = document.getElementById("pv-" + k);
        if (el) el.textContent = fmt(val) + " €";
        const slEl = document.querySelector(`.pub-slider[data-canal="${k}"]`);
        if (slEl) slEl.value = val;
      }
      document.getElementById("v-pub-total").textContent = fmt(total) + " €";
      refreshPreview();
    };
  }
  for (const sl of document.querySelectorAll(".pub-slider")) {
    sl.oninput = () => {
      const c = sl.dataset.canal;
      jeu.s.decisions.pub[c] = +sl.value;
      document.getElementById("pv-" + c).textContent = fmt(+sl.value) + " €";
      // maj aussi le total
      const tot = budget_pub_total(jeu.s.decisions);
      const totV = document.getElementById("v-pub-total");
      if (totV) totV.textContent = fmt(tot) + " €";
      const totSl = document.getElementById("i-pub-total");
      if (totSl) totSl.value = tot;
      refreshPreview();
    };
  }
  for (const b of document.querySelectorAll("[data-emb]")) {
    b.onclick = () => {
      const p = b.dataset.emb;
      const v = +b.dataset.val;
      const next = (jeu.s.decisions.embauche[p] || 0) + v;
      if (jeu.s.equipe[p] + next < 0) return;
      jeu.s.decisions.embauche[p] = next;
      render();
    };
  }
}

export function refreshPreview() {
  // juste rafraîchir l'aperçu sans tout re-render
  const prev = previewTour(jeu.s);
  if (!prev) return;
  const prevue = document.getElementById("tresorerie-prevue");
  if (prevue) {
    const fin = jeu.s.tresorerie + prev.benefice - prev.invest;
    prevue.textContent = `${fmt(fin)} €`;
    prevue.className = fin < 0 ? 'neg' : fin < 10000 ? 'warn' : '';
  }
  const container = document.querySelector(".preview-box");
  if (!container) return;
  const rows = container.querySelectorAll(".kpi-row");
  if (rows.length >= 6) {
    rows[0].querySelector(".val").innerHTML = `${fmt(prev.ventes)} u. ${prev.saturation ? '<span class="warn">(cap. saturée)</span>' : ''}`;
    rows[1].querySelector(".val").textContent = `${fmt(prev.ca)} €`;
    rows[2].querySelector(".val").textContent = `-${fmt(prev.charges)} €`;
    const bEl = rows[3].querySelector(".val");
    bEl.textContent = `${prev.benefice >= 0 ? '+' : ''}${fmt(prev.benefice)} €`;
    bEl.className = `val ${prev.benefice >= 0 ? 'pos' : 'neg'}`;
    rows[4].querySelector(".val").textContent = `-${fmt(prev.invest)} €`;
    const dEl = rows[5].querySelector(".val");
    dEl.textContent = `${(prev.benefice - prev.invest) >= 0 ? '+' : ''}${fmt(prev.benefice - prev.invest)} €`;
    dEl.className = `val ${(prev.benefice - prev.invest) >= 0 ? 'pos' : 'neg'}`;
  }
}

export function renderBilanCard(h) {
  if (!jeu.s.bilan_dernier) {
    return `<div class="card"><h2>Bilan</h2>
      <p style="color:var(--mut);font-size:15px">Validez votre premier trimestre pour voir le détail des résultats.</p></div>`;
  }
  const b = jeu.s.bilan_dernier;
  return `
    <div class="card">
      <h2>Bilan T-1</h2>
      ${b.diag && b.diag.length ? `
        <div class="diagnostic">
          <div class="diagnostic-title">Diagnostic automatique</div>
          ${b.diag.map(x => `<div>• ${x}</div>`).join('')}
        </div>
      ` : ''}
      ${b.evenement ? `
        <div class="event">
          <div class="event-title">${b.evenement.titre}</div>
          <div class="event-txt">${b.evenement.texte}</div>
          <div class="event-effect">→ ${b.evenement.effet}</div>
        </div>` : ''}
      ${b.dilemme_resultat ? `
        <div class="event" style="border-left-color:var(--accent)">
          <div class="event-title">${b.dilemme_resultat.titre}</div>
          <div class="event-txt"><b>Choix :</b> ${b.dilemme_resultat.choix}</div>
          <div class="event-effect">→ ${b.dilemme_resultat.retour}</div>
        </div>` : ''}
      ${b.milestones_new && b.milestones_new.length ? b.milestones_new.map(m => `<div class="milestone">Jalon atteint : <b>${m.nom}</b></div>`).join('') : ''}
      ${b.collabs && b.collabs.length ? b.collabs.map(c => `<div class="event" style="border-left-color:var(--accent)"><div class="event-title">${c.nom}</div><div class="event-txt">Coût : ${fmt(c.cout)} €</div><div class="event-effect">→ ${c.resultat}</div></div>`).join('') : ''}
      <ul class="bilan">
        ${b.log.map(l => `<li class="${l.sign}">
          <span class="marker">${l.sign === 'plus' ? '▲' : l.sign === 'moins' ? '▼' : '•'}</span>
          <span>${l.txt}</span>
        </li>`).join('')}
      </ul>
    </div>
  `;
}

export function renderDilemme(dil) {
  return `
    <div class="dilemme">
      <h3>${dil.titre}</h3>
      <div class="d-txt">${dil.texte}</div>
      <div class="choices">
        ${dil.choix.map((c, i) => `<button onclick="MB.repondreDilemme(${i})">${c.label}</button>`).join('')}
      </div>
    </div>
  `;
}

export function renderPresse() {
  return `
    <div class="card">
      <h2>Journal / Presse</h2>
      ${jeu.s.presse && jeu.s.presse.length ? jeu.s.presse.slice(0, 6).map(p => `
        <div class="press">
          <span class="press-src">${p.source} · T${p.tour}</span>
          ${p.texte}
        </div>
      `).join('') : '<p style="color:var(--mut);font-size:14px">La presse va commenter votre parcours au fil des trimestres.</p>'}
    </div>
  `;
}

export function renderChart() {
  const h = jeu.s.historique;
  if (h.length < 2) return '<div style="color:var(--mut);font-size:14px;text-align:center;padding:24px 12px;background:var(--surface-2);margin:8px 0">Courbe disponible dès le 2e trimestre</div>';
  const w = 320, H = 170, pad = 14;
  const maxTr = Math.max(...h.map(x => Math.max(x.tresorerie, x.ca)), 1);
  const rangeB = Math.max(...h.map(x => Math.abs(x.benefice)), 1);
  const xStep = (w - 2 * pad) / Math.max(1, h.length - 1);
  const topCA = (x) => H - pad - (x.ca/maxTr)*(H - 2*pad)*0.92;
  const topTr = (x) => H - pad - (x.tresorerie/maxTr)*(H - 2*pad)*0.92;
  const topB = (x) => H/2 - (x.benefice/rangeB)*(H/2 - pad)*0.80;
  const pathCA = h.map((x, i) => `${i===0?'M':'L'}${pad + i*xStep},${topCA(x)}`).join(' ');
  const pathB = h.map((x, i) => `${i===0?'M':'L'}${pad + i*xStep},${topB(x)}`).join(' ');
  const pathTr = h.map((x, i) => `${i===0?'M':'L'}${pad + i*xStep},${topTr(x)}`).join(' ');
  const areaTr = pathTr + ` L${pad + (h.length-1)*xStep},${H-pad} L${pad},${H-pad} Z`;
  const areaCA = pathCA + ` L${pad + (h.length-1)*xStep},${H-pad} L${pad},${H-pad} Z`;
  return `
    <svg class="chart" viewBox="0 0 ${w} ${H}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="g-tr" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="g-ca" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ca)" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="var(--ca)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line x1="${pad}" y1="${H/2}" x2="${w-pad}" y2="${H/2}" stroke="var(--bordure)" stroke-dasharray="2,4"/>
      <path d="${areaCA}" fill="url(#g-ca)" stroke="none"/>
      <path d="${areaTr}" fill="url(#g-tr)" stroke="none"/>
      <path d="${pathCA}" stroke="var(--ca)" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${pathTr}" stroke="var(--accent)" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${pathB}" stroke="var(--positif)" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
    </svg>
    <div class="chart-legend">
      <span style="color:var(--accent)">Trésorerie</span>
      <span style="color:var(--ca)">CA</span>
      <span style="color:var(--positif)">Bénéfice</span>
    </div>
  `;
}

// Palmarès et succès, gardés d'une partie à l'autre.
// Résumé de l'histoire sur l'écran de fin : un rond par chapitre.
function renderFinHistoire(s) {
  const h = s.histoire;
  if (!h || (!h.actif && h.chapitre === 0 && !h.reussis.length)) return '';
  const n = h.reussis.length;
  const etat = i => h.reussis.includes(i) ? 'fait' : i < h.chapitre ? 'rate' : i === h.chapitre ? 'en-cours' : 'pas-joue';
  const legende = { fait: 'réussi', rate: 'manqué', 'en-cours': 'pas terminé', 'pas-joue': 'pas joué' };
  return `
    <div class="fin-histoire">
      <p><b>Histoire :</b> ${n} chapitre${n > 1 ? 's' : ''} réussi${n > 1 ? 's' : ''} sur ${CHAPITRES.length}</p>
      <ol>${CHAPITRES.map((c, i) => `<li class="${etat(i)}">${c.titre} <small>${legende[etat(i)]}</small></li>`).join('')}</ol>
    </div>`;
}

function renderFinDefi(s) {
  if (!s.defi) return '';
  const note = enregistrerDefi(s);
  sauver(s);
  return `
    <div class="fin-defi">
      ${note.nouveauRecord && note.essais > 1 ? '<p class="record">Nouveau record du jour !</p>' : ''}
      <p><b>Défi du ${libelleDate(s.defi)} :</b> votre meilleur score aujourd'hui est de <b>${fmt(note.meilleur)} €</b> (${note.essais} essai${note.essais > 1 ? 's' : ''}). Le défi change demain.</p>
    </div>`;
}

function renderPalmares(s) {
  enregistrerFin(s);
  sauver(s);
  const note = s.palmares_note;
  const p = lirePalmares();
  const items = SUCCES.map(x => {
    const obtenu = p.succes.includes(x.id);
    const nouveau = note.nouveauxSucces.includes(x.id);
    return `<li class="${obtenu ? 'obtenu' : 'a-obtenir'}${nouveau ? ' nouveau' : ''}" title="${x.desc}"><b>${x.nom}</b>${nouveau ? ' <span class="tag">nouveau</span>' : ''}<br><small>${x.desc}</small></li>`;
  }).join('');
  return `
    ${note.nouveauRecord ? '<p class="record">Nouveau record personnel !</p>' : ''}
    <p class="palmares">${p.parties} partie${p.parties > 1 ? 's' : ''} jouée${p.parties > 1 ? 's' : ''} · meilleur score : <b>${fmt(p.meilleur_score)} €</b> · succès : ${p.succes.length}/${SUCCES.length}</p>
    <ul class="succes-liste">${items}</ul>`;
}

export function renderFin(main) {
  const h = jeu.s.historique;
  const totalCA = h.reduce((s,x) => s + x.ca, 0);
  const totalB = h.reduce((s,x) => s + x.benefice, 0);
  const valo = jeu.s.fin.gagne ? valorisation(jeu.s) : 0;
  const score = jeu.s.fin.gagne ? Math.round(valo * (jeu.s.part_detenue||100)/100) : 0;
  main.innerHTML = `
    <div style="max-width:720px;margin:20px auto">
      <div class="card ${jeu.s.fin.gagne ? 'accent-gold' : 'accent-pink'}" style="padding:40px 30px;text-align:center">
        <h1 style="margin:0;font-size:34px;font-weight:700;letter-spacing:-0.01em;color:${jeu.s.fin.gagne?'var(--texte)':'var(--negatif)'};">
          ${jeu.s.fin.gagne ? 'Fin de partie' : 'Partie perdue'}
        </h1>
        <p style="margin:14px 0 24px;color:var(--txt-2);font-size:17px;line-height:1.6">${jeu.s.fin.raison}</p>
        ${jeu.s.fin.gagne ? `
          <div class="hero-stat" style="text-align:left">
            <div class="lbl">Score final</div>
            <div class="val">${fmt(score)} €</div>
            <div class="sub">${fmt(valo)} € × ${(jeu.s.part_detenue||100).toFixed(0)}% de parts</div>
          </div>
          <div class="kpi-grid kpi-grid-2" style="margin-top:14px">
            <div class="kpi-box"><div class="lbl">CA cumulé</div><div class="val ca">${fmt(totalCA)} €</div></div>
            <div class="kpi-box"><div class="lbl">Bénéf. cumulés</div><div class="val ${totalB>=0?'pos':'neg'}">${totalB>=0?'+':''}${fmt(totalB)} €</div></div>
            <div class="kpi-box"><div class="lbl">Jalons</div><div class="val">${jeu.s.milestones_atteints.length}/${CONFIG.MILESTONES.length}</div></div>
            <div class="kpi-box"><div class="lbl">Trimestres</div><div class="val">${jeu.s.tour - 1}/${jeu.s.duree_max}</div></div>
          </div>
        ` : `
          <p style="color:var(--mut);font-size:16px">Vous avez tenu <b class="warn">${jeu.s.tour - 1}</b> trimestre${jeu.s.tour-1>1?'s':''}.</p>
        `}
        ${renderFinDefi(jeu.s)}
        ${renderFinHistoire(jeu.s)}
        ${renderPalmares(jeu.s)}
        <div class="fin-actions">
          <button class="btn" style="padding:14px 28px;font-size:17px" onclick="MB.nouvellePartie()">${jeu.s.fin.gagne ? 'Nouvelle partie' : 'Rejouer'}</button>
          <button class="btn btn-sec partager" style="padding:14px 28px;font-size:17px" onclick="MB.partager()">Partager mon score</button>
        </div>
      </div>
    </div>
  `;
}


