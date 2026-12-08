// Rendu du jeu (porté de l'ancien index.html). Les actions sont dans main.js (window.MB).
import { CONFIG } from "../donnees/config.js";
import { fmt, fmt1 } from "../format.js";
import { jeu } from "./etat-ui.js";
import { sauver } from "../sauvegarde.js";
import { saisonCourante, budget_pub_total, salaires_total, capacite_totale, bonus_equipe, equipe_total_fn } from "../moteur/marche.js";
import { valorisation, previewTour, dilemmeActif } from "../moteur/partie.js";
import { dette_totale, calculerTauxPret, motifRefus, conditionsPret, mensualite_annuite } from "../moteur/prets.js";
import { partsInvestisseurs, peutLever, conditionsLevee } from "../moteur/levees.js";
import { valoConcurrent, prixRachatPropose } from "../moteur/rachats.js";
import { multiplicateurInternational, coutsInternational } from "../moteur/international.js";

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
    : `Année ${annee}${jeu.s.duree_id === "sandbox" ? "" : "/"+Math.ceil(jeu.s.duree_max/4)} · ${saison.ico} ${saison.libel}`;
  hdrCash.textContent = `${fmt(jeu.s.tresorerie)} €`;
  hdrCash.className = "badge " + (jeu.s.tresorerie < 10000 ? "bad" : jeu.s.tresorerie < 30000 ? "warn" : "ok");

  if (jeu.s.fin) { renderFin(main); return; }
  renderJeu(main);
}

export function renderAccueil(main) {
  const sauve = localStorage.getItem("ma-boite-v2");
  main.innerHTML = `
    <div class="accueil-wrap">
      <div class="accueil-hero">
        <div class="accueil-sparkle"></div>
        <div class="accueil-eyebrow">SIMULATEUR DE STARTUP</div>
        <h1 class="accueil-title">De zéro à l'empire</h1>
        <p class="accueil-lead">
          <b class="gold">${fmt(CONFIG.META.CAPITAL_DEPART)} €</b> en poche. Pricing, pub, équipe, prêts, investisseurs, rachats, international.
          <br>Devenez le prochain géant, ou coulez en essayant.
        </p>
        <div class="accueil-input">
          <label>Nom de votre boîte</label>
          <input type="text" id="boite-name" value="Ma Boîte" placeholder="Nova, Lumen, Stride…" autocomplete="off">
        </div>
      </div>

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

      ${sauve ? '<div style="text-align:center;margin-top:28px"><button class="btn btn-sec" onclick="MB.reprendre()">↻ Reprendre la partie sauvegardée</button></div>' : ''}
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
      <span class="ico">${s.ico}</span>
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
        <span class="diff-ico">${df.ico}</span>
        <div>
          <div class="diff-name">${df.nom}</div>
          <div class="diff-sub">${df.sub}</div>
        </div>
      </div>
      <p>${df.desc}</p>
      <div class="diff-cta">Lancer la partie ▶</div>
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


export function renderJeu(main) {
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  const d = jeu.s.decisions;
  const h = jeu.s.historique;
  const dernier = h.length ? h[h.length - 1] : null;
  const dil = dilemmeActif(jeu.s);

  main.innerHTML = `
    <div class="tabs">
      <button class="tab ${jeu.onglet==='dashboard'?'active':''}" onclick="MB.switchTab('dashboard')">📊 Tableau</button>
      <button class="tab ${jeu.onglet==='decisions'?'active':''}" onclick="MB.switchTab('decisions')">🎛️ Décisions</button>
      <button class="tab ${jeu.onglet==='bilan'?'active':''}" onclick="MB.switchTab('bilan')">📋 Bilan</button>
      <button class="tab ${jeu.onglet==='journal'?'active':''}" onclick="MB.switchTab('journal')">📰 Journal</button>
    </div>

    ${dil ? renderDilemme(dil) : ''}

    <div class="grid">
      <div class="col ${jeu.onglet==='dashboard'?'show':''}">
        ${renderDashboard(sec, dernier)}
        ${renderConcurrents(sec)}
      </div>
      <div class="col ${jeu.onglet==='decisions'?'show':''}">
        ${renderDecisions(sec, d)}
      </div>
      <div class="col ${jeu.onglet==='bilan'?'show':''}">
        ${renderBilanCard(h)}
      </div>
    </div>

    <div class="grid" style="margin-top:14px">
      <div class="col ${jeu.onglet==='journal'?'show':''} full">
        ${renderPresse()}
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
      <h2><span class="ico">${sec.ico}</span> ${jeu.s.nom}<span class="small-tag">${sec.nom}</span>${jeu.s.difficulte_id ? `<span class="small-tag diff-tag-${jeu.s.difficulte_id}">${(CONFIG.DIFFICULTES.find(d=>d.id===jeu.s.difficulte_id)||{}).ico || ''} ${(CONFIG.DIFFICULTES.find(d=>d.id===jeu.s.difficulte_id)||{}).nom || ''}</span>`:''}</h2>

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
            <div class="val">${fmt(dernier.ca)} €</div>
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
            <div class="val">${fmt1(jeu.s.qualite)}<span style="font-size:12px;color:var(--mut);font-weight:500"> /100</span></div>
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
            return `<div style="font-size:12px;padding:4px 0;color:var(--ok-2)">✓ ${m ? m.nom : id}</div>`;
          }).join('')}
        </details>` : ''}

      ${(jeu.s.duree_id === "sandbox" || (jeu.s.duree_id !== "sprint" && jeu.s.tour > 20)) ? `
        <details style="margin-top:12px">
          <summary>Terminer la partie maintenant</summary>
          <p style="font-size:12px;color:var(--mut);margin:6px 0 10px">Fige votre score et termine la partie immédiatement.</p>
          <button class="btn btn-sec" style="width:100%" onclick="MB.terminerPartie()">🏁 Terminer et calculer le score</button>
        </details>
      ` : ''}
    </div>
  `;
}



export function renderConcurrents(sec) {
  return `
    <div class="card">
      <h2><span class="ico">🎯</span> Concurrents</h2>
      ${Object.values(jeu.s.concurrents).filter(c=>c.alive).map(c => `
        <div class="compet-row" data-tt="${c.personnalite || CONFIG.CONCURRENTS[Object.keys(CONFIG.CONCURRENTS).find(k=>CONFIG.CONCURRENTS[k].nom===c.nom)]?.personnalite || ''}">
          <div class="compet-info">
            <div class="compet-name">${c.ico} ${c.nom}<span class="small-tag">${c.type}</span></div>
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
  return `
    <div class="card">
      <h2><span class="ico">🎛️</span> Décisions · T${jeu.s.tour}</h2>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Prix de vente par unité. Impact fort sur part de marché (élasticité ${sec.elasticite}).">💰 Prix</span>
          <span class="val" id="v-prix">${fmt(d.prix)} €</span>
        </div>
        <input type="range" id="i-prix" min="${sec.prix_min}" max="${sec.prix_max}" step="1" value="${d.prix}">
        <div class="hint">Coût unit. ${fmt(sec.cout_unitaire)} € — marge brute <b id="v-marge">${fmt(d.prix - sec.cout_unitaire)} €</b> · ref ${fmt(sec.prix_ref)} €</div>
      </div>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Budget total réparti sur 4 canaux ci-dessous. Chaque canal a son efficacité propre.">📢 Budget pub total</span>
          <span class="val">${fmt(totalPub)} €</span>
        </div>
        <div class="pub-mix">
          ${Object.entries(CONFIG.CANAUX_PUB).map(([k, cfg]) => {
            const aff = cfg.affinite[jeu.s.secteur] || 1;
            return `
            <div class="pub-row" data-tt="${cfg.nom}. Efficacité ${cfg.efficacite}, variance ${(cfg.variance*100).toFixed(0)}%, affinité ${jeu.s.secteur} ${aff.toFixed(2)}×. ${cfg.cumule ? 'Cumulatif (SEO).' : ''}">
              <span class="pname">${cfg.ico} ${cfg.nom}</span>
              <input type="range" min="0" max="15000" step="250" value="${d.pub[k]}" data-canal="${k}" class="pub-slider">
              <span class="pval" id="pv-${k}">${fmt(d.pub[k])} €</span>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Chaque profil apporte des bonus spécifiques. Tech : qualité. Commercial : ventes. Marketing : efficacité pub. Ops : capacité + baisse coût.">👥 Équipe</span>
          <span class="val">${equipe_total_fn(jeu.s)} pers.</span>
        </div>
        <div class="team-grid">
          ${Object.entries(CONFIG.PROFILS).map(([p, cfg]) => `
            <div class="team-box" data-tt="${cfg.nom} — ${fmt(cfg.salaire)} €/trim, capacité ${cfg.capacite}/pers. ${cfg.bonus_qualite?'Qualité +'+cfg.bonus_qualite+'/pers.':''} ${cfg.bonus_vente?'Ventes +'+(cfg.bonus_vente*100).toFixed(0)+'%/pers.':''} ${cfg.bonus_pub?'Pub +'+(cfg.bonus_pub*100).toFixed(0)+'%/pers.':''} ${cfg.bonus_cout?'Coût '+(cfg.bonus_cout*100).toFixed(1)+'%/pers.':''}">
              <div class="tname">${cfg.ico} ${cfg.nom}</div>
              <div class="tctrl">
                <div class="tcount">${jeu.s.equipe[p]}<span style="font-size:11px;color:var(--acc-2);margin-left:4px">${d.embauche[p]>0?'+':''}${d.embauche[p]||''}</span></div>
                <div class="tbtns">
                  <button class="tbtn" data-emb="${p}" data-val="-1" ${jeu.s.equipe[p]+d.embauche[p]<=0?'disabled':''}>−</button>
                  <button class="tbtn" data-emb="${p}" data-val="1">+</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="hint">Embauche : ${fmt(CONFIG.COUT_RECRUT)} €/pers. · Licenciement : ${fmt(CONFIG.COUT_LICENCIEMENT)} €/pers.<br>Coût RH ponctuel ce tour : <b>${fmt(totalCoutRH)} €</b></div>
      </div>

      <div class="field">
        <div class="field-head">
          <span class="lbl" data-tt="Argent dépensé pour améliorer la qualité (qui se déprécie à chaque tour).">🔬 Invest. produit (R&D)</span>
          <span class="val" id="v-inv">${fmt(d.invest_produit)} €</span>
        </div>
        <input type="range" id="i-inv" min="0" max="30000" step="500" value="${d.invest_produit}">
        <div class="hint">Impact qualité sectoriel : ×${sec.qualite_impact}</div>
      </div>

      ${prev ? `
      <div class="preview-box">
        <h4>Prévisualisation du trimestre (sans événement)</h4>
        <div class="kpi-row"><span class="lbl">Ventes estimées</span><span class="val">${fmt(prev.ventes)} u. ${prev.saturation ? '<span class="warn">(cap. saturée)</span>' : ''}</span></div>
        <div class="kpi-row"><span class="lbl">CA estimé</span><span class="val">${fmt(prev.ca)} €</span></div>
        <div class="kpi-row"><span class="lbl">Charges estimées</span><span class="val">-${fmt(prev.charges)} €</span></div>
        <div class="kpi-row"><span class="lbl">Bénéfice estimé</span><span class="val ${prev.benefice >= 0 ? 'pos' : 'neg'}">${prev.benefice >= 0 ? '+' : ''}${fmt(prev.benefice)} €</span></div>
        <div class="kpi-row"><span class="lbl">Invest produit</span><span class="val">-${fmt(prev.invest)} €</span></div>
        <div class="kpi-row"><span class="lbl">Δ Trésorerie</span><span class="val ${(prev.benefice - prev.invest) >= 0 ? 'pos' : 'neg'}">${(prev.benefice - prev.invest) >= 0 ? '+' : ''}${fmt(prev.benefice - prev.invest)} €</span></div>
      </div>
      ` : ''}

      <button class="btn btn-ok" style="width:100%;margin-top:14px;padding:14px;font-size:15px" onclick="MB.validerTour()">Valider le trimestre ▶</button>
    </div>
    ${renderCroissance()}
  `;
}

export function renderCroissance() {
  const hasPrets = jeu.s.prets && jeu.s.prets.length;
  const hasInvest = jeu.s.investisseurs && jeu.s.investisseurs.length;
  const hasPays = jeu.s.pays_ouverts && Object.keys(jeu.s.pays_ouverts).length;
  const hasCollabs = jeu.s.collabs_offertes && jeu.s.collabs_offertes.length;
  const nbExt = 100 - jeu.s.part_detenue;
  return `
    ${hasCollabs ? `<div class="card accent-pink" style="margin-top:14px"><h2><span class="ico">🤝</span> Collaborations proposées</h2>${renderCollabsContent()}</div>` : ''}
    <div class="card accent-cyan" style="margin-top:14px">
      <h2><span class="ico">🚀</span> Croissance &amp; financement</h2>
      <details ${(hasPrets || jeu.s.pret_form) ? 'open' : ''}>
        <summary>💳 Prêts bancaires${hasPrets ? ` · ${jeu.s.prets.length} actif` + (jeu.s.prets.length>1?'s':'') : ''}</summary>
        ${renderFinancementContent()}
      </details>
      <details ${(hasInvest || jeu.s.levee_form) ? 'open' : ''}>
        <summary>📈 Investisseurs${hasInvest ? ` · ${nbExt.toFixed(0)}% externe` : ''}</summary>
        ${renderCapitalContent()}
      </details>
      <details>
        <summary>🎯 Racheter un concurrent</summary>
        ${renderRachatsContent()}
      </details>
      <details ${hasPays ? 'open' : ''}>
        <summary>🌍 International${hasPays ? ` · ${Object.keys(jeu.s.pays_ouverts).length} marché` + (Object.keys(jeu.s.pays_ouverts).length>1?'s':'') : ''}</summary>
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
              <div><b>${cfg.ico} ${cfg.nom}</b> <span class="small-tag">adoption ${adoption_pct}%</span></div>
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
            <div><b>${cfg.ico} ${cfg.nom}</b> <span class="small-tag">affinité ×${aff.toFixed(2)}</span></div>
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
      <div class="kpi-row" style="margin-top:8px;border-top:1px solid rgba(255,255,255,0.05);padding-top:8px">
        <span class="lbl">Bonus demande · coûts/trim</span>
        <span class="val"><span class="pos">+${(multiplicateurInternational(jeu.s)*100).toFixed(0)}%</span> · <span class="neg">-${fmt(coutsInternational(jeu.s))} €</span></span>
      </div>
    ` : ''}
  `;
}

export function renderCapitalContent() {
  const lf = jeu.s.levee_form;
  const invList = (jeu.s.investisseurs || []).map(i => `
    <div class="pret-row">
      <div class="pret-info">
        <div><b>${i.nom}</b> <span class="small-tag">T${i.tour}</span></div>
        <div class="pret-sub">Levé : ${fmt(i.montant)} €</div>
      </div>
      <div class="pret-mens" style="color:var(--acc-2)">${i.part.toFixed(0)}%</div>
    </div>
  `).join('');

  let form = '';
  if (lf) {
    const conf_opts = CONFIG.CAPITAL.INVESTISSEURS.map(i => `
      <div class="chip ${lf.type === i.type ? 'active':''}" onclick="MB.majFormLevee('type', '${i.type}')" data-tt="${i.desc} Max ${i.max_part}% · prime valo ×${i.prime_valo}">${i.nom}</div>
    `).join('');
    const c = conditionsLevee(jeu.s, lf.pourcent, lf.type);
    form = `
      <div class="pret-form">
        <div class="field">
          <div class="field-head"><span class="lbl">Type d'investisseur</span></div>
          <div class="row-t">${conf_opts}</div>
        </div>
        <div class="field">
          <div class="field-head">
            <span class="lbl">% à vendre</span>
            <span class="val">${lf.pourcent}%</span>
          </div>
          <input type="range" min="${CONFIG.CAPITAL.POURCENT_MIN}" max="${CONFIG.CAPITAL.POURCENT_MAX_TOUR}" step="1" value="${lf.pourcent}" oninput="MB.majFormLevee('pourcent', this.value)">
        </div>
        <div style="background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:10px;padding:12px;margin:8px 0">
          ${c && !c.err ? `
            <div class="kpi-row"><span class="lbl">Pré-money</span><span class="val">${fmt(c.pre_money)} €</span></div>
            <div class="kpi-row"><span class="lbl">Montant levé</span><span class="val pos">+${fmt(c.montant)} €</span></div>
            <div class="kpi-row"><span class="lbl">Vos parts après</span><span class="val ${(jeu.s.part_detenue - lf.pourcent) < 50 ? 'warn' : ''}">${(jeu.s.part_detenue - lf.pourcent).toFixed(0)}%</span></div>
          ` : `<p style="color:var(--bad);font-size:12px;margin:4px 0">${c?.err || "Erreur"}</p>`}
        </div>
        <div class="row" style="gap:6px">
          <button class="${(c && !c.err) ? 'btn btn-ok' : 'btn btn-warn'}" style="flex:1" onclick="MB.signerLevee()" ${(c && c.err) ? 'disabled' : ''}>Signer</button>
          <button class="btn btn-sec" onclick="MB.fermerFormLevee()">Annuler</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="kpi-row"><span class="lbl">Vos parts</span><span class="val ${jeu.s.part_detenue < 50 ? 'warn' : 'pos'}">${(jeu.s.part_detenue||100).toFixed(0)}%</span></div>
    ${jeu.s.tours_deficit_apres_dilution > 0 ? `<div style="background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.4);color:var(--bad);padding:10px 12px;border-radius:10px;font-size:12px;margin:8px 0">⚠ ${jeu.s.tours_deficit_apres_dilution}/${CONFIG.CAPITAL.TOURS_RISQUE_PERTE} tours déficitaires avec parts < 50% — danger perte de contrôle</div>` : ''}
    ${invList}
    ${!lf ? `<button class="btn btn-sec" style="width:100%;margin-top:8px" onclick="MB.ouvrirFormLevee()">Lever des fonds</button>` : form}
  `;
}

export function renderRachatsContent() {
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  const cibles = Object.entries(jeu.s.concurrents).filter(([id,c]) => c.alive);
  if (!cibles.length) return '<p style="color:var(--mut);font-size:12px">Plus aucun concurrent à racheter.</p>';
  return `
    ${cibles.map(([id, c]) => {
      const prix = prixRachatPropose(c, sec);
      const canAfford = jeu.s.tresorerie >= prix;
      return `
        <div class="collab-row">
          <div class="collab-info">
            <div><b>${c.ico} ${c.nom}</b></div>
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
      ${jeu.s.rachats.map(r => `<div style="font-size:12px;padding:3px 0;color:var(--mut)">T${r.tour} · ${r.nom} racheté ${fmt(r.prix)} €</div>`).join('')}
    </details>` : ''}
  `;
}

export function renderFinancementContent() {
  const dette = dette_totale(jeu.s);
  const mensTot = (jeu.s.prets || []).reduce((s,p) => s + p.mensualite, 0);
  const pf = jeu.s.pret_form;

  const pretsList = (jeu.s.prets || []).map(p => `
    <div class="pret-row">
      <div class="pret-info">
        <div><b>${fmt(p.capital_initial)} €</b> <span class="small-tag">${(p.taux * 400).toFixed(2)}% an.</span>${p.impayes ? ` <span class="small-tag" style="background:rgba(248,113,113,0.2);color:var(--bad)">impayé ×${p.impayes}</span>` : ''}</div>
        <div class="pret-sub">Restant <b>${fmt(p.capital_restant)} €</b> · ${p.trimestres_restants} trim.</div>
      </div>
      <div class="pret-mens">-${fmt(p.mensualite)} €<div class="pret-sub" style="color:var(--mut)">/trim.</div></div>
    </div>
  `).join('');

  let form = '';
  if (pf) {
    const c = conditionsPret(jeu.s, pf.montant, pf.duree);
    const refus = c.refus;
    form = `
      <div class="pret-form">
        <div class="field">
          <div class="field-head">
            <span class="lbl">Montant</span>
            <span class="val" id="pf-montant-v">${fmt(pf.montant)} €</span>
          </div>
          <input type="range" min="${CONFIG.PRETS.MONTANT_MIN}" max="${CONFIG.PRETS.MONTANT_MAX}" step="${CONFIG.PRETS.STEP}" value="${pf.montant}" oninput="MB.majFormPret('montant', this.value)">
        </div>
        <div class="field">
          <div class="field-head">
            <span class="lbl">Durée</span>
            <span class="val">${pf.duree} trim. (${(pf.duree/4).toFixed(1)} an)</span>
          </div>
          <div class="row-t">
            ${CONFIG.PRETS.DUREES.map(d => `<div class="chip ${pf.duree === d ? 'active':''}" onclick="MB.majFormPret('duree', ${d})">${d}</div>`).join('')}
          </div>
        </div>
        <div style="background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:10px;padding:12px;margin:8px 0">
          <div class="kpi-row"><span class="lbl">Taux annuel</span><span class="val"><span id="pf-taux">${(c.taux * 400).toFixed(2)}% an.</span></span></div>
          <div class="kpi-row"><span class="lbl">Mensualité</span><span class="val" id="pf-mens">${fmt(c.mensualite)} €/trim.</span></div>
          <div class="kpi-row"><span class="lbl">Intérêts totaux</span><span class="val warn" id="pf-interets">${fmt(c.interets)} €</span></div>
          <div class="kpi-row"><span class="lbl">Coût total</span><span class="val" id="pf-total">${fmt(c.total)} €</span></div>
        </div>
        <div class="row" style="gap:6px">
          <button class="${refus ? 'btn btn-warn' : 'btn btn-ok'}" id="pf-btn" style="flex:1" onclick="MB.signerPret()" ${refus ? 'disabled' : ''}>${refus || 'Signer ce prêt'}</button>
          <button class="btn btn-sec" onclick="MB.fermerFormPret()">Annuler</button>
        </div>
      </div>
    `;
  }

  return `
    ${pretsList || '<p style="color:var(--mut);font-size:12px;margin:4px 0">Aucun prêt en cours.</p>'}
    ${jeu.s.prets && jeu.s.prets.length ? `
      <div class="kpi-row" style="margin-top:6px;border-top:1px solid rgba(255,255,255,0.05);padding-top:8px">
        <span class="lbl">Dette totale · charge/trim.</span>
        <span class="val">${fmt(dette)} € · <span class="neg">-${fmt(mensTot)}</span></span>
      </div>
    ` : ''}
    ${jeu.s.impayes_cumules ? `<div style="background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.4);color:var(--bad);padding:10px 12px;border-radius:10px;font-size:12px;margin:8px 0">⚠ ${jeu.s.impayes_cumules} impayé(s) cumulé(s)</div>` : ''}
    ${jeu.s.taux_marche_bonus > 0 ? `<div class="press" style="margin-top:6px"><span class="press-src">BCE</span>📈 Prime marché active : <b>+${(jeu.s.taux_marche_bonus * 400).toFixed(2)}% annuel</b> (${jeu.s.taux_marche_duree} trim. restant)</div>` : ''}
    ${!pf ? `<button class="btn btn-sec" style="width:100%;margin-top:8px" onclick="MB.ouvrirFormPret()">Demander un prêt bancaire</button>` : form}
  `;
}

export function renderCollabsContent() {
  const offres = jeu.s.collabs_offertes || [];
  if (!offres.length) return '<p style="color:var(--mut);font-size:12px">Aucune proposition ce trimestre.</p>';
  return offres.map(c => {
    const gainStr = c.mesure === 'notoriete' ? `${fmt(c.gain_min)} à ${fmt(c.gain_max)} notoriété`
                 : c.mesure === 'demande' ? `demande ×${c.demande_min.toFixed(2)}–${c.demande_max.toFixed(2)} (${c.duree||3} trim.)`
                 : c.mesure === 'qualite' ? `+${c.qualite_bonus} qualité` : '';
    const canPay = jeu.s.tresorerie >= c.cout;
    return `
      <div class="collab-row">
        <div class="collab-info">
          <div><b>${c.ico} ${c.nom}</b></div>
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
      <h2><span class="ico">🌍</span> International</h2>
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
                <div><b>${cfg.ico} ${cfg.nom}</b> <span class="small-tag">adoption ${adoption_pct}%</span></div>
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
              <div><b>${cfg.ico} ${cfg.nom}</b> <span class="small-tag">affinité ${jeu.s.secteur} ×${aff.toFixed(2)}</span></div>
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

export function renderCapital() {
  const lf = jeu.s.levee_form;
  const invList = (jeu.s.investisseurs || []).map(i => `
    <div class="pret-row">
      <div class="pret-info">
        <div><b>${i.nom}</b> <span class="small-tag">T${i.tour}</span></div>
        <div class="pret-sub">Levé : ${fmt(i.montant)} €</div>
      </div>
      <div class="pret-mens" style="color:var(--acc-2)">${i.part.toFixed(0)}%</div>
    </div>
  `).join('');

  let form = '';
  if (lf) {
    const conf_opts = CONFIG.CAPITAL.INVESTISSEURS.map(i => `
      <div class="chip ${lf.type === i.type ? 'active':''}" onclick="MB.majFormLevee('type', '${i.type}')" data-tt="${i.desc} Max ${i.max_part}% · prime valo ×${i.prime_valo}">${i.nom}</div>
    `).join('');
    const c = conditionsLevee(jeu.s, lf.pourcent, lf.type);
    form = `
      <div class="pret-form">
        <div class="field">
          <div class="field-head">
            <span class="lbl">Type d'investisseur</span>
          </div>
          <div class="row-t">${conf_opts}</div>
        </div>
        <div class="field">
          <div class="field-head">
            <span class="lbl">% à vendre</span>
            <span class="val">${lf.pourcent}%</span>
          </div>
          <input type="range" min="${CONFIG.CAPITAL.POURCENT_MIN}" max="${CONFIG.CAPITAL.POURCENT_MAX_TOUR}" step="1" value="${lf.pourcent}" oninput="MB.majFormLevee('pourcent', this.value)">
        </div>
        <div style="background:var(--card-3);border-radius:7px;padding:10px;margin:8px 0">
          ${c && !c.err ? `
            <div class="kpi-row"><span class="lbl">Pré-money</span><span class="val">${fmt(c.pre_money)} €</span></div>
            <div class="kpi-row"><span class="lbl">Montant levé</span><span class="val pos">+${fmt(c.montant)} €</span></div>
            <div class="kpi-row"><span class="lbl">Vos parts après</span><span class="val ${(jeu.s.part_detenue - lf.pourcent) < 50 ? 'warn' : ''}">${(jeu.s.part_detenue - lf.pourcent).toFixed(0)}%</span></div>
          ` : `<p style="color:var(--bad);font-size:12px;margin:4px 0">${c?.err || "Erreur"}</p>`}
        </div>
        <div class="row" style="gap:6px">
          <button class="${(c && !c.err) ? 'btn btn-ok' : 'btn btn-warn'}" style="flex:1" onclick="MB.signerLevee()" ${(c && c.err) ? 'disabled' : ''}>Signer</button>
          <button class="btn btn-sec" onclick="MB.fermerFormLevee()">Annuler</button>
        </div>
      </div>
    `;
  }

  const partsExt = partsInvestisseurs(jeu.s);
  return `
    <div class="card" style="margin-top:14px">
      <h2><span class="ico">📈</span> Capital &amp; investisseurs</h2>
      <div class="kpi-row"><span class="lbl">Vos parts</span><span class="val ${jeu.s.part_detenue < 50 ? 'warn' : ''}">${(jeu.s.part_detenue||100).toFixed(0)}%</span></div>
      ${partsExt > 0 ? `<div class="kpi-row"><span class="lbl">Investisseurs externes</span><span class="val">${partsExt.toFixed(0)}%</span></div>` : ''}
      ${jeu.s.tours_deficit_apres_dilution > 0 ? `<div class="milestone" style="background:#2a1512;border-color:#f87171;color:#f87171">⚠ ${jeu.s.tours_deficit_apres_dilution}/${CONFIG.CAPITAL.TOURS_RISQUE_PERTE} tours déficitaires avec parts < 50% — danger de perte de contrôle</div>` : ''}
      ${invList}
      ${!lf ? `<button class="btn btn-sec" style="width:100%;margin-top:8px" onclick="MB.ouvrirFormLevee()">Lever des fonds</button>` : form}
    </div>
  `;
}

export function renderRachats() {
  const sec = CONFIG.SECTEURS[jeu.s.secteur];
  const cibles = Object.entries(jeu.s.concurrents).filter(([id,c]) => c.alive);
  if (!cibles.length) return '';
  return `
    <div class="card" style="margin-top:14px">
      <h2><span class="ico">🎯</span> Rachats possibles</h2>
      ${cibles.map(([id, c]) => {
        const prix = prixRachatPropose(c, sec);
        const canAfford = jeu.s.tresorerie >= prix;
        return `
          <div class="collab-row">
            <div class="collab-info">
              <div><b>${c.ico} ${c.nom}</b></div>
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
        ${jeu.s.rachats.map(r => `<div style="font-size:12px;padding:3px 0">T${r.tour} · ${r.nom} racheté ${fmt(r.prix)} € · +${fmt1(r.qualite_gain)} qualité, +${fmt(r.notoriete_gain)} notoriété</div>`).join('')}
      </details>` : ''}
    </div>
  `;
}

export function renderFinancement() {
  const dette = dette_totale(jeu.s);
  const mensTot = (jeu.s.prets || []).reduce((s,p) => s + p.mensualite, 0);
  const pf = jeu.s.pret_form;

  const pretsList = (jeu.s.prets || []).map(p => `
    <div class="pret-row">
      <div class="pret-info">
        <div><b>${fmt(p.capital_initial)} €</b> <span class="small-tag">${(p.taux * 400).toFixed(2)}% an.</span>${p.impayes ? ` <span class="small-tag" style="background:#f87171;color:#fff">impayé ×${p.impayes}</span>` : ''}</div>
        <div class="pret-sub">Restant <b>${fmt(p.capital_restant)} €</b> · ${p.trimestres_restants} trim.</div>
      </div>
      <div class="pret-mens">-${fmt(p.mensualite)} €<div class="pret-sub">/trim.</div></div>
    </div>
  `).join('');

  let form = '';
  if (pf) {
    const c = conditionsPret(jeu.s, pf.montant, pf.duree);
    const refus = c.refus;
    form = `
      <div class="pret-form">
        <div class="field">
          <div class="field-head">
            <span class="lbl">Montant</span>
            <span class="val" id="pf-montant-v">${fmt(pf.montant)} €</span>
          </div>
          <input type="range" min="${CONFIG.PRETS.MONTANT_MIN}" max="${CONFIG.PRETS.MONTANT_MAX}" step="${CONFIG.PRETS.STEP}" value="${pf.montant}" oninput="MB.majFormPret('montant', this.value)">
        </div>
        <div class="field">
          <div class="field-head">
            <span class="lbl">Durée</span>
            <span class="val">${pf.duree} trim. (${(pf.duree/4).toFixed(1)} an)</span>
          </div>
          <div class="row-t">
            ${CONFIG.PRETS.DUREES.map(d => `<div class="chip ${pf.duree === d ? 'active':''}" onclick="MB.majFormPret('duree', ${d})">${d}</div>`).join('')}
          </div>
        </div>
        <div style="background:var(--card-3);border-radius:7px;padding:10px;margin:8px 0">
          <div class="kpi-row"><span class="lbl">Taux (trim. / annuel)</span><span class="val"><span id="pf-taux">${(c.taux * 400).toFixed(2)}% an.</span></span></div>
          <div class="kpi-row"><span class="lbl">Mensualité</span><span class="val" id="pf-mens">${fmt(c.mensualite)} €/trim.</span></div>
          <div class="kpi-row"><span class="lbl">Intérêts totaux</span><span class="val warn" id="pf-interets">${fmt(c.interets)} €</span></div>
          <div class="kpi-row"><span class="lbl">Coût total</span><span class="val" id="pf-total">${fmt(c.total)} €</span></div>
        </div>
        <div class="row" style="gap:6px">
          <button class="${refus ? 'btn btn-warn' : 'btn btn-ok'}" id="pf-btn" style="flex:1" onclick="MB.signerPret()" ${refus ? 'disabled' : ''}>${refus || 'Signer ce prêt'}</button>
          <button class="btn btn-sec" onclick="MB.fermerFormPret()">Annuler</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="card" style="margin-top:14px">
      <h2><span class="ico">💳</span> Financement</h2>
      ${pretsList || '<p style="color:var(--mut);font-size:12px;margin:4px 0">Aucun prêt en cours.</p>'}
      ${jeu.s.prets && jeu.s.prets.length ? `
        <div class="kpi-row" style="margin-top:6px;border-top:1px solid var(--border);padding-top:8px">
          <span class="lbl">Dette totale · charge/trim.</span>
          <span class="val">${fmt(dette)} € · -${fmt(mensTot)}</span>
        </div>
      ` : ''}
      ${jeu.s.impayes_cumules ? `<div class="milestone" style="background:#2a1512;border-color:#f87171;color:#f87171">⚠ ${jeu.s.impayes_cumules} impayé(s) cumulé(s)</div>` : ''}
      ${jeu.s.taux_marche_bonus > 0 ? `<div class="press" style="margin-top:6px">📈 Prime marché active : <b>+${(jeu.s.taux_marche_bonus * 400).toFixed(2)}% annuel</b> sur les nouveaux prêts (${jeu.s.taux_marche_duree} trim. restant)</div>` : ''}
      ${!pf ? `<button class="btn btn-sec" style="width:100%;margin-top:8px" onclick="MB.ouvrirFormPret()">Demander un prêt bancaire</button>` : form}
    </div>
  `;
}

export function renderCollabs() {
  const offres = jeu.s.collabs_offertes || [];
  return `
    <div class="card" style="margin-top:14px">
      <h2><span class="ico">🤝</span> Opportunités de collab</h2>
      ${offres.length === 0 ? '<p style="color:var(--mut);font-size:12px;margin:4px 0">Aucune proposition ce trimestre.</p>' :
        offres.map(c => {
          const gainStr = c.mesure === 'notoriete' ? `${fmt(c.gain_min)} à ${fmt(c.gain_max)} notoriété`
                       : c.mesure === 'demande' ? `demande ×${c.demande_min.toFixed(2)}–${c.demande_max.toFixed(2)} (${c.duree||3} trim.)`
                       : c.mesure === 'qualite' ? `+${c.qualite_bonus} qualité` : '';
          const canPay = jeu.s.tresorerie >= c.cout;
          return `
            <div class="collab-row">
              <div class="collab-info">
                <div><b>${c.ico} ${c.nom}</b></div>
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

export function bindDecisionInputs() {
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
  const container = document.querySelector(".preview-box");
  if (!container) return;
  const prev = previewTour(jeu.s);
  if (!prev) return;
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
    return `<div class="card"><h2><span class="ico">📋</span> Bilan</h2>
      <p style="color:var(--mut);font-size:13px">Validez votre premier trimestre pour voir le détail des résultats.</p></div>`;
  }
  const b = jeu.s.bilan_dernier;
  return `
    <div class="card">
      <h2><span class="ico">📋</span> Bilan T-1</h2>
      ${b.diag && b.diag.length ? `
        <div class="diagnostic">
          <div class="diagnostic-title">Diagnostic automatique</div>
          ${b.diag.map(x => `<div>• ${x}</div>`).join('')}
        </div>
      ` : ''}
      ${b.evenement ? `
        <div class="event">
          <div class="event-title">${b.evenement.ico} ${b.evenement.titre}</div>
          <div class="event-txt">${b.evenement.texte}</div>
          <div class="event-effect">→ ${b.evenement.effet}</div>
        </div>` : ''}
      ${b.dilemme_resultat ? `
        <div class="event" style="border-left-color:#a855f7">
          <div class="event-title">⚖️ ${b.dilemme_resultat.titre}</div>
          <div class="event-txt"><b>Choix :</b> ${b.dilemme_resultat.choix}</div>
          <div class="event-effect">→ ${b.dilemme_resultat.retour}</div>
        </div>` : ''}
      ${b.milestones_new && b.milestones_new.length ? b.milestones_new.map(m => `<div class="milestone">🏆 Jalon atteint : <b>${m.nom}</b></div>`).join('') : ''}
      ${b.collabs && b.collabs.length ? b.collabs.map(c => `<div class="event" style="border-left-color:#8ab4ff"><div class="event-title">🤝 ${c.nom}</div><div class="event-txt">Coût : ${fmt(c.cout)} €</div><div class="event-effect">→ ${c.resultat}</div></div>`).join('') : ''}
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
      <h3>⚖️ ${dil.titre}</h3>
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
      <h2><span class="ico">📰</span> Journal / Presse</h2>
      ${jeu.s.presse && jeu.s.presse.length ? jeu.s.presse.slice(0, 6).map(p => `
        <div class="press">
          <span class="press-src">${p.source} · T${p.tour}</span>
          ${p.texte}
        </div>
      `).join('') : '<p style="color:var(--mut);font-size:12px">La presse va commenter votre parcours au fil des trimestres.</p>'}
    </div>
  `;
}

export function renderChart() {
  const h = jeu.s.historique;
  if (h.length < 2) return '<div style="color:var(--mut);font-size:12px;text-align:center;padding:24px 12px;background:rgba(255,255,255,0.02);border-radius:12px;margin:8px 0">📈 Courbe disponible dès le 2e trimestre</div>';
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
          <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.4"/>
          <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="g-ca" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a78bfa" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line x1="${pad}" y1="${H/2}" x2="${w-pad}" y2="${H/2}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="2,4"/>
      <path d="${areaCA}" fill="url(#g-ca)" stroke="none"/>
      <path d="${areaTr}" fill="url(#g-tr)" stroke="none"/>
      <path d="${pathCA}" stroke="#a78bfa" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${pathTr}" stroke="#fbbf24" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${pathB}" stroke="#34d399" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
    </svg>
    <div class="chart-legend">
      <span style="color:#fbbf24">Trésorerie</span>
      <span style="color:#a78bfa">CA</span>
      <span style="color:#34d399">Bénéfice</span>
    </div>
  `;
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
        <div style="font-size:70px;margin-bottom:6px">${jeu.s.fin.gagne ? '🏆' : '💀'}</div>
        <h1 style="margin:0;font-size:28px;font-weight:800;letter-spacing:-0.02em;background:linear-gradient(135deg,${jeu.s.fin.gagne?'var(--gold-2) 0%,var(--pink) 100%':'var(--bad) 0%,var(--pink) 100%'});-webkit-background-clip:text;background-clip:text;color:transparent">
          ${jeu.s.fin.gagne ? 'Fin de partie' : 'Game Over'}
        </h1>
        <p style="margin:14px 0 24px;color:var(--txt-2);font-size:15px;line-height:1.6">${jeu.s.fin.raison}</p>
        ${jeu.s.fin.gagne ? `
          <div class="hero-stat" style="text-align:left">
            <div class="lbl">Score final</div>
            <div class="val">${fmt(score)} €</div>
            <div class="sub">${fmt(valo)} € × ${(jeu.s.part_detenue||100).toFixed(0)}% de parts</div>
          </div>
          <div class="kpi-grid kpi-grid-2" style="margin-top:14px">
            <div class="kpi-box"><div class="lbl">CA cumulé</div><div class="val">${fmt(totalCA)} €</div></div>
            <div class="kpi-box"><div class="lbl">Bénéf. cumulés</div><div class="val ${totalB>=0?'pos':'neg'}">${totalB>=0?'+':''}${fmt(totalB)} €</div></div>
            <div class="kpi-box"><div class="lbl">Jalons</div><div class="val">${jeu.s.milestones_atteints.length}/${CONFIG.MILESTONES.length}</div></div>
            <div class="kpi-box"><div class="lbl">Trimestres</div><div class="val">${jeu.s.tour - 1}/${jeu.s.duree_max}</div></div>
          </div>
        ` : `
          <p style="color:var(--mut);font-size:14px">Vous avez tenu <b class="warn">${jeu.s.tour - 1}</b> trimestre${jeu.s.tour-1>1?'s':''}.</p>
        `}
        <div style="margin-top:28px"><button class="btn" style="padding:14px 28px;font-size:15px" onclick="MB.nouvellePartie()">${jeu.s.fin.gagne ? '✦ Nouvelle partie' : '↻ Rejouer'}</button></div>
      </div>
    </div>
  `;
}


export function ouvrirFormPret() {
  jeu.s.pret_form = { montant: 50000, duree: 8 };
  render();
}

export function fermerFormPret() {
  jeu.s.pret_form = null;
  render();
}

export function majFormPret(k, v) {
  if (!jeu.s.pret_form) return;
  jeu.s.pret_form[k] = +v;
  // rafraîchir uniquement les valeurs du form
  const r = conditionsPret(jeu.s, jeu.s.pret_form.montant, jeu.s.pret_form.duree);
  const taux_an = r.taux * 4; // approximation
  const upd = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  upd("pf-montant-v", fmt(jeu.s.pret_form.montant) + " €");
  upd("pf-taux", (taux_an * 100).toFixed(2) + "% an.");
  upd("pf-mens", fmt(r.mensualite) + " €/trim.");
  upd("pf-interets", fmt(r.interets) + " €");
  upd("pf-total", fmt(r.total) + " €");
  const btn = document.getElementById("pf-btn");
  if (btn) {
    if (r.refus) { btn.disabled = true; btn.textContent = r.refus; btn.className = "btn btn-warn"; }
    else { btn.disabled = false; btn.textContent = "Signer ce prêt"; btn.className = "btn btn-ok"; }
  }
}

export function ouvrirFormLevee() {
  jeu.s.levee_form = { pourcent: 15, type: "vc_early" };
  render();
}

export function fermerFormLevee() { jeu.s.levee_form = null; render(); }

export function majFormLevee(k, v) {
  if (!jeu.s.levee_form) return;
  jeu.s.levee_form[k] = (k === "pourcent") ? +v : v;
  render();
}
