# Chantier 1 : le jeu (refonte, personnages, procès) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformer `index.html` (3 700 lignes) en jeu modulaire dans un projet Astro, avec le style C, 12 personnages financiers négociables, des procès réalistes simplifiés et un équilibrage mesuré.

**Architecture:** Le moteur du jeu (règles et calculs) devient un ensemble de modules JavaScript sans accès au DOM. Chaque fonction reçoit l'état `s` en premier paramètre, le modifie et renvoie un résultat. L'affichage est séparé dans `src/game/ui/`, qui appelle le moteur et refait le rendu. Le hasard passe par un générateur à graine (`random()`), ce qui rend la simulation reproductible. Un test « golden » garantit que la migration ne change rien au comportement.

**Tech Stack:** Astro 5, JavaScript (modules ES), Vitest + jsdom, Node 24, git local.

**Spec:** `C:\Users\eliev\ma-boite\docs\superpowers\specs\2026-12-08-ma-boite-refonte-design.md` (sections 5, 6 et 9.1 pour ce chantier). Les chantiers 2 (site) et 3 (monétisation) auront chacun leur plan.

## Global Constraints

- Couleurs : fond `#16202b`, surfaces `#1d2a38`, bordures `#2c3b4b`, accent unique `#ffb547`, positif `#5fd38d`, négatif `#ff7a6b`. Aucun violet, aucun dégradé sur le texte, ni `backdrop-filter`, ni ombre lumineuse.
- Police Bricolage Grotesque (OFL), fichier `woff2` servi par le site et licence jointe, aucun appel à Google Fonts. Texte de base 17 px, aucun texte de lecture sous 14 px, chiffres clés de 44 à 56 px.
- Rayons : 8 px pour les contrôles, 10 à 12 px pour les cartes. Pas d'ombre sous les cartes.
- Aucun emoji dans les titres, les onglets et les boutons.
- Textes du jeu en français simple, sans tiret long (`—`) dans le texte affiché.
- Noms de personnages, banques, fonds et entreprises : inventés. Aucune vraie enseigne.
- Clé de sauvegarde `ma-boite-v3`. On ignore `ma-boite-v2`.
- Le moteur (`src/game/moteur/**`, `src/game/donnees/**`) n'utilise jamais `document`, `window`, `localStorage`, `confirm`, `toast` ni `Math.random`.
- Équilibrage : au moins 300 parties par combinaison, avec une graine fixe. Survie des stratégies honnêtes à ± 5 points de la base. La stratégie `vereux` doit avoir un score moyen et une survie inférieurs à `equilibre`. Aucun personnage ne doit être le meilleur choix dans toutes les stratégies.
- Toute règle de droit affichée est vérifiée sur Légifrance ou service-public.fr, et son URL est notée dans les données.

## Review Focus

1. **Recharger la page pendant un dilemme, une négociation ou un procès en attente de décision.** On attend que la décision reste possible après rechargement. Aujourd'hui, `dilemme_actif` stocke des fonctions, qui disparaissent au `JSON.stringify` : la réponse plante. Testé en Task 2, Task 8 et Task 10.
2. **Des frais de procès ou une échéance de Tony qui font passer la trésorerie sous zéro.** On attend une faillite propre (`s.fin` rempli), jamais de `NaN` dans la trésorerie. Testé en Task 6 et Task 10.
3. **Plusieurs procès et plusieurs prêts en même temps.** Chacun avance de son côté, et le badge de l'onglet Tribunal compte les procès ouverts. Testé en Task 10.
4. **Tous les banquiers honnêtes refusent.** On attend que la liste affiche les motifs de refus de chacun, et jamais une liste vide sans explication. Testé en Task 6.
5. **Écran de téléphone de 375 px de large.** On attend aucun défilement horizontal, et que les boutons de négociation restent cliquables. Vérifié en Task 4 et Task 9.

---

## Structure des fichiers

```
ma-boite/
  package.json, astro.config.mjs, vitest.config.js, .gitignore
  ancien/index.html, ancien/sim.js        # copie de référence, supprimée en Task 12
  public/polices/bricolage-grotesque.woff2, public/polices/OFL.txt
  public/portraits/<id>.svg               # 16 portraits
  src/pages/index.astro                   # provisoire : lien vers /jouer (le chantier 2 la remplace)
  src/pages/jouer.astro                   # charge src/game/main.js et src/styles/jeu.css
  src/styles/jeu.css
  src/game/hasard.js                      # setSeed, random
  src/game/donnees/config.js              # CONFIG actuel moins DILEMMES/EVENEMENTS/COLLABS
  src/game/donnees/evenements.js, dilemmes.js, collabs.js
  src/game/donnees/personnages.js         # banquiers, investisseurs, avocats, juge
  src/game/donnees/proces.js              # types de procès + encarts de droit
  src/game/moteur/partie.js               # initPartie, jouerTour, repondreDilemme, valorisation
  src/game/moteur/marche.js               # forces, pub, capacité, équipe (calculs actuels)
  src/game/moteur/prets.js                # prêts par banquier
  src/game/moteur/levees.js               # levées par investisseur
  src/game/moteur/relations.js            # confiance
  src/game/moteur/negociation.js
  src/game/moteur/proces.js
  src/game/moteur/rachats.js, international.js, collabs.js, presse.js
  src/game/sauvegarde.js                  # sauver(s), charger()
  src/game/ui/*.js                        # rendu par onglet, renvoie des chaînes HTML
  src/game/main.js                        # état courant, window.MB = actions de l'interface
  scripts/strategies.js, scripts/sim.mjs
  tests/*.test.js, tests/fixtures/golden-v2.json
  docs/equilibrage/base.json, docs/equilibrage/resultats.md
```

---

### Task 1 : Hasard reproductible et mesure de base (sur l'ancien code)

**Files:**
- Modify: `index.html` (le script, ligne 1027 et suivantes : les 34 `Math.random()`)
- Modify: `sim.js`
- Create: `.gitignore`, `docs/equilibrage/base.json`, `tests/fixtures/golden-v2.json`

**Interfaces:**
- Produces: `docs/equilibrage/base.json` = `{ seed, n, resultats: { [difficulte]: { [strategie]: { survie, avg, med, min, max } } } }`, avec les stratégies `equilibre`, `endette` et `intl_global` et les difficultés `facile`, `normal` et `difficile`. Également `tests/fixtures/golden-v2.json` = `{ [difficulte]: { [strategie]: [ { sec, gagne, score, tours } ] } }`, avec 12 parties par combinaison et la graine `1000 + i` pour la partie `i`.

- [ ] **Step 1 :** Faire `git init` dans `C:\Users\eliev\ma-boite`. Le `.gitignore` contient `node_modules/`, `dist/`, `.astro/` et `.superpowers/`. Premier commit de l'existant : `chore: état initial du jeu`.
- [ ] **Step 2 :** En tête du `<script>`, ajouter `setSeed(n)` et `random()` (algorithme mulberry32, graine par défaut `Date.now() >>> 0`). Remplacer chaque `Math.random()` par `random()`, sans en changer l'ordre.
- [ ] **Step 3 :** Dans `sim.js`, exposer `setSeed` et appeler `setSeed(seed + i)` avant chaque partie. Ajouter les options en ligne de commande `--n` (défaut 300), `--seed` (défaut 1000), `--json <fichier>` et `--golden <fichier>`. `--golden` produit 12 parties par combinaison au format de la fixture.
- [ ] **Step 4 :** Lancer `node sim.js --n 12 --seed 1000 --golden tests/fixtures/golden-v2.json`, puis relancer la même commande. Attendu : deux fichiers identiques (vérifier avec `git diff --no-index`).
- [ ] **Step 5 :** Lancer `node sim.js --n 300 --seed 1000 --json docs/equilibrage/base.json`. Attendu : le tableau console et le fichier JSON. Noter la survie par stratégie dans le message de commit.
- [ ] **Step 6 :** Commit : `feat: hasard à graine et mesure de base de l'équilibrage`.

### Task 2 : Projet Astro et moteur en modules (comportement identique)

**Files:**
- Create: `package.json`, `astro.config.mjs`, `vitest.config.js`, `src/game/hasard.js`, `src/game/donnees/{config,evenements,dilemmes,collabs}.js`, `src/game/moteur/{partie,marche,prets,levees,rachats,international,collabs,presse}.js`, `src/game/sauvegarde.js`, `scripts/strategies.js`, `scripts/sim.mjs`
- Move: `index.html` → `ancien/index.html`, `sim.js` → `ancien/sim.js`
- Test: `tests/golden.test.js`, `tests/sauvegarde.test.js`

**Interfaces:**
- Consumes: `tests/fixtures/golden-v2.json` (Task 1).
- Produces (signatures que toutes les tâches suivantes utilisent) :
  - `hasard.js` : `setSeed(n: number): void`, `random(): number`
  - `partie.js` :
    - `initPartie(secteurId, nomBoite, dureeId, difficulteId): State` (renvoie un nouvel état, sans le sauvegarder)
    - `jouerTour(s): { ok: true } | { ok: false, raison: string }`
    - `repondreDilemme(s, iChoix): string`
    - `valorisation(s): number`
    - `dette_totale(s): number`
  - `prets.js` (provisoire, remplacé en Task 6) : `conditionsPret(s, montant, duree)`, `signerPret(s, montant, duree): { ok, raison? }`
  - `levees.js` (provisoire, remplacé en Task 7) : `conditionsLevee(s, pourcent, type)`, `signerLevee(s, pourcent, type): { ok, raison? }`
  - `rachats.js` : `prixRachatPropose(s, concurrentId)`, `proposerRachat(s, concurrentId): { ok, message }`
  - `international.js` : `ouvrirPays(s, paysId): { ok, raison? }`
  - `collabs.js` : `accepterCollab(s, collabId): { ok, raison? }`
  - `sauvegarde.js` : `sauver(s): void` (clé `ma-boite-v3`), `charger(): State | null`
  - `scripts/strategies.js` : `appliquerStrategie(nom, s): void`
  - `scripts/sim.mjs` : mêmes options que `ancien/sim.js`, avec en plus `--strategies a,b,c`
  - `s.dilemme_actif` contient désormais un **id** (`string | null`), résolu par `DILEMMES.find(d => d.id === id)`.

- [ ] **Step 1 :** Faire `npm create astro@latest . -- --template minimal --no-install --no-git`, puis `npm i -D vitest jsdom`. Ajouter le script `"test": "vitest run"` dans `package.json`.
- [ ] **Step 2 : écrire le test qui doit échouer.**
  ```js
  // tests/golden.test.js
  import golden from './fixtures/golden-v2.json';
  import { jouerPartieSim } from '../scripts/sim.mjs';
  for (const [diff, strats] of Object.entries(golden))
    for (const [strat, parties] of Object.entries(strats))
      test(`golden ${diff}/${strat}`, () => {
        parties.forEach((attendu, i) => expect(jouerPartieSim(strat, diff, 1000 + i, i)).toEqual(attendu));
      });
  ```
  `jouerPartieSim(strategie, difficulte, seed, indexSecteur): { sec, gagne, score, tours }` est exportée par `scripts/sim.mjs`.
- [ ] **Step 3 :** Lancer `npx vitest run tests/golden.test.js`. Attendu : échec (le module est introuvable).
- [ ] **Step 4 :** Déplacer le code de `ancien/index.html` dans les modules listés ci-dessus. Les règles :
  - `state` devient le paramètre `s` ;
  - on retire tout `render()`, `toast()` et `confirm()` du moteur ; les messages sont renvoyés dans le résultat ;
  - on garde exactement l'ordre des appels à `random()`.
  
  Porter `stratSim` dans `scripts/strategies.js`.
- [ ] **Step 5 :** Lancer `npx vitest run tests/golden.test.js`. Attendu : PASS sur les 9 combinaisons. Si un résultat diffère, c'est que l'ordre des tirages a changé : corriger le moteur, jamais la fixture.
- [ ] **Step 6 : écrire `tests/sauvegarde.test.js`** (environnement jsdom).
  - Une partie avec un dilemme actif est sauvée puis rechargée par `charger()`.
  - On vérifie que `repondreDilemme(s2, 0)` renvoie une chaîne non vide et met `s2.dilemme_actif` à `null`.
  - On vérifie que `charger()` renvoie `null` quand seule la clé `ma-boite-v2` existe.
- [ ] **Step 7 :** Lancer `npm test`. Attendu : tout passe.
- [ ] **Step 8 :** Commit : `refactor: moteur en modules Astro, comportement identique (test golden)`.

### Task 3 : Interface migrée, jeu jouable sur /jouer

**Files:**
- Create: `src/game/ui/{app,accueil,tableau,decisions,bilan,journal,argent,tribunal,fin,commun}.js`, `src/game/main.js`, `src/pages/jouer.astro`, `src/pages/index.astro`
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: le moteur de la Task 2.
- Produces :
  - `main.js` gère l'état courant. Il expose `window.MB` avec au minimum : `demarrer(secteurId, nom, dureeId, diffId)`, `valider()`, `repondreDilemme(i)`, `onglet(id)`, `nouvellePartie()`, `majDecision(cle, valeur)`.
  - Chaque action appelle le moteur, puis `sauver(s)`, puis `render()`.
  - Les gabarits utilisent `onclick="MB.xxx(...)"`.
  - Chaque module de rendu exporte `rendreXxx(s): string`.
  - L'onglet `argent` reprend provisoirement les formulaires actuels de prêt et de levée ; l'onglet `tribunal` est vide.

- [ ] **Step 1 : écrire `tests/ui.test.js`** (jsdom). Il monte `<main id="app">`, importe `main.js` et appelle `MB.demarrer('ecommerce','Test','standard','normal')`. Il vérifie :
  - que `#app` contient « Trésorerie » ;
  - qu'après `MB.valider()`, l'état est au tour 2 et que l'onglet Bilan affiche « Bénéfice net ».
- [ ] **Step 2 :** Lancer `npx vitest run tests/ui.test.js`. Attendu : échec.
- [ ] **Step 3 :** Porter les fonctions `render*` de `ancien/index.html` (ligne 2629 et suivantes) dans `ui/`, et les actions dans `main.js`. Les `confirm()` restent dans `main.js`, jamais dans le moteur. Le CSS de l'ancien fichier va temporairement dans `src/styles/jeu.css`.
- [ ] **Step 4 :** Lancer `npm test`. Attendu : PASS.
- [ ] **Step 5 :** Lancer `npm run dev` et jouer 3 trimestres sur `http://localhost:4321/jouer`, en ouvrant chaque onglet. Attendu : aucune erreur dans la console.
- [ ] **Step 6 :** Commit : `feat: interface du jeu migrée sur /jouer`.

### Task 4 : Style C

**Files:**
- Modify: `src/styles/jeu.css` (réécriture complète), `src/game/ui/*.js` (classes, suppression des emojis dans titres, onglets et boutons)
- Create: `public/polices/bricolage-grotesque.woff2`, `public/polices/OFL.txt`

**Interfaces:**
- Produces : les variables CSS `--fond`, `--surface`, `--bordure`, `--accent`, `--positif`, `--negatif`, `--texte`, `--texte-2`, `--rayon-ctrl: 8px`, `--rayon-carte: 12px`, et les classes `.carte`, `.chiffre-cle`, `.btn`, `.btn-sec`, `.onglets`, `.portrait`, `.bulle`, `.choix`, `.encart-droit`. Les Tasks 9 et 11 les utilisent.

- [ ] **Step 1 :** Télécharger Bricolage Grotesque depuis le dépôt officiel de la police sur GitHub, avec sa licence OFL. Ne garder que le sous-ensemble latin en `woff2` et le déclarer en `@font-face` avec `font-display: swap`.
- [ ] **Step 2 :** Réécrire `jeu.css` selon les Global Constraints. Les onglets sont : Tableau, Décisions, Argent, Tribunal, Journal.
- [ ] **Step 3 :** Lancer le scanner anti-vibecode (skill `anti-vibecode`, mode `audit`) sur `src/`. Attendu : aucun des signes 01, 03, 04, 13, 19, 21 ou 23. Le nombre total est noté dans le commit.
- [ ] **Step 4 :** Vérifier à l'œil dans le navigateur, à 1 440 px puis à 375 px de large : aucun texte sous 14 px (vérifier avec `getComputedStyle` sur tous les éléments de texte) et aucun défilement horizontal à 375 px (`document.documentElement.scrollWidth <= 375`).
- [ ] **Step 5 :** Lancer `npm test`. Attendu : PASS.
- [ ] **Step 6 :** Commit : `feat: style C (bleu nuit, orange doré, Bricolage Grotesque)`.

### Task 5 : Personnages et confiance

**Files:**
- Create: `src/game/donnees/personnages.js`, `src/game/moteur/relations.js`
- Modify: `src/game/moteur/partie.js` (`initPartie` ajoute `s.relations`, `s.scandales = 0` et `s.fautes = {}`)
- Test: `tests/relations.test.js`

**Interfaces:**
- Produces :
  - `PERSONNAGES` est un tableau d'objets `{ id, nom, sorte: 'banquier'|'investisseur'|'avocat'|'juge', role, caractere, vereux: boolean, portrait: '/portraits/<id>.svg', regles: {...} }`.
  - Les id sont : `mollet`, `benali`, `castelnau`, `moreau`, `valdez`, `lazare`, `dumas`, `haddad`, `stahl`, `diallo`, `orsini`, `kessel`, `avocat_jeune`, `avocat_cabinet`, `avocat_star`, `juge`.
  - `relations.js` :
    - `confiance(s, id): number` (de 0 à 100 ; initiale 50, et 70 pour `lazare` et `kessel`) ;
    - `ajusterConfiance(s, id, delta, motif): number` (borne le résultat entre 0 et 100, et ajoute `{ tour, id, delta, motif }` à `s.journal_relations`) ;
    - `estFache(s, id): boolean` (confiance < 20).
- Valeurs de départ des `regles`. La Task 12 les ajuste. Les taux sont trimestriels et s'ajoutent au calcul actuel `calculerTauxPret`.

| id | regles |
|---|---|
| mollet | `{ montant: [10000,150000], delta_taux: -0.004, ratio_refus: 1.5 }` |
| benali | `{ montant: [5000,40000], delta_taux: 0.002, ratio_refus: 3.0, negociation_sure: true }` |
| castelnau | `{ montant: [100000,300000], delta_taux: 0, ratio_refus: 3.0, clause_seuil_pct: 0.20 }` |
| moreau | `{ montant: [10000,80000], taux_fixe: 0, embauches_requises: 2, delai: 4, penalite: 5000 }` |
| valdez | `{ montant: [20000,150000], pct_ca: 0.08, multiple_total: 1.35 }` |
| lazare | `{ montant: [10000,60000], seuil_apparition: 15000, multiple: 1.5, echeance_trim: 4, scandale_notoriete: 8000 }` |
| dumas | `{ max_part: 15, prime_valo: 1.0, qualite_immediate: 8, qualite_trim: 1 }` |
| haddad | `{ max_part: 35, prime_valo: 1.0, objectif_pdm_pts: 5, delai: 8, parts_penalite: 5 }` |
| stahl | `{ max_part: 50, prime_valo: 0.85, proba_veto: 0.5, baisse_prix_veto: 0.15 }` |
| diallo | `{ max_part: 30, prime_valo: 1.1, retrait_notoriete: 4000 }` |
| orsini | `{ max_part: 25, prime_valo: 0.95, demande_mul: 1.08, rachat_apres: 8, prime_rachat: 1.2 }` |
| kessel | `{ max_part: 40, prime_valo: 1.6, proba_enquete: 0.12, gel_pct: 0.5 }` |
| avocat_jeune | `{ frais_trim: 1500, bonus: 0 }` |
| avocat_cabinet | `{ frais_trim: 5000, bonus: 0.15 }` |
| avocat_star | `{ frais_trim: 12000, bonus: 0.30 }` |

- [ ] **Step 1 :** Écrire `tests/relations.test.js` avec ces assertions :
  - `confiance(s,'mollet') === 50` et `confiance(s,'lazare') === 70` ;
  - `ajusterConfiance(s,'mollet',-80,'x') === 0` ;
  - `estFache(s,'mollet') === true` ;
  - `PERSONNAGES.length === 16` ;
  - tous les id sont uniques ;
  - aucun nom de personnage ne contient « BNP », « Société Générale », « Crédit Agricole », « Bpifrance » ou « LCL ».
- [ ] **Step 2 :** Lancer le test. Attendu : FAIL.
- [ ] **Step 3 :** Implémenter `personnages.js` (avec les textes `role` et `caractere` de la section 6.3 de la spec) et `relations.js`.
- [ ] **Step 4 :** Lancer `npm test`. Attendu : PASS. Le test golden ne doit plus tourner : le passer en `test.skip` avec le commentaire « remplacé par l'équilibrage (Task 12) », puisque `initPartie` change l'état.
- [ ] **Step 5 :** Commit : `feat: personnages et confiance`.

### Task 6 : Prêts par banquier

**Files:**
- Modify: `src/game/moteur/prets.js` (remplace le formulaire unique), `src/game/moteur/partie.js` (appel de `tickPrets` à la place de `rembourserPrets`)
- Test: `tests/prets.test.js`

**Interfaces:**
- Consumes: `PERSONNAGES`, `confiance`, `ajusterConfiance`, `estFache`.
- Produces :
  - `banquiersVisibles(s): string[]` : renvoie tous les banquiers, sauf `lazare` tant que la trésorerie est ≥ `seuil_apparition`.
  - `offrePret(s, banquierId, montant, duree): { ok: boolean, taux?: number, mensualite?: number, total?: number, refus?: string, conditions?: string[] }`
  - `signerPretAvec(s, banquierId, montant, duree, ajustement = 0): { ok, refus? }`. Chaque prêt de `s.prets` porte en plus `banquierId`.
  - `tickPrets(s, log): void`. À chaque trimestre, elle :
    - rembourse les prêts selon le banquier ;
    - applique la clause de Castelnau ;
    - contrôle la condition d'embauche de Moreau ;
    - applique le pourcentage du chiffre d'affaires de Valdez ;
    - gère l'échéance unique de Lazare, avec scandale et `declencherProces(s,'recouvrement_lazare')` si elle est impayée (fonction fournie en Task 10 ; d'ici là, un simple `s.proces_a_ouvrir.push(id)`) ;
    - ajoute +3 de confiance par échéance payée et −20 par impayé.

- [ ] **Step 1 :** Écrire `tests/prets.test.js`, un `test` par règle, avec un état construit par `initPartie` et `setSeed(1)` :
  - `offrePret(s,'mollet',200000,8).refus` est défini (montant hors plage) ;
  - avec une dette de 60 000 € et une trésorerie de 30 000 €, `offrePret(s,'mollet',20000,8).refus` est défini (ratio 1,5), alors que `offrePret(s,'benali',20000,8).ok === true` ;
  - Castelnau : prêt de 100 000 €, trésorerie ramenée à 10 000 €, puis `tickPrets`. Attendu : le capital restant est exigé, et c'est un impayé s'il ne peut pas être payé ;
  - Moreau : `taux === 0`. Après 4 trimestres sans embauche, la trésorerie baisse de 5 000 € et le taux du prêt n'est plus 0 ;
  - Valdez : avec un chiffre d'affaires de 50 000 € au trimestre, le remboursement vaut 4 000 €, et le prêt se clôt quand le cumul atteint `montant × 1,35` ;
  - Lazare : absent de `banquiersVisibles` quand la trésorerie vaut 50 000 €, présent quand elle vaut 10 000 € ;
  - Lazare impayé : la notoriété baisse de 8 000 et `s.proces_a_ouvrir` contient `'recouvrement_lazare'` ;
  - Review Focus 2 : une échéance de Lazare qui rend la trésorerie négative donne `s.fin.gagne === false` et une trésorerie qui n'est pas `NaN` ;
  - Review Focus 4 : avec tous les banquiers honnêtes fâchés, chacun de ces 5 banquiers renvoie un `refus` non vide (`'refus'` présent pour chacun).
- [ ] **Step 2 :** Lancer `npx vitest run tests/prets.test.js`. Attendu : FAIL.
- [ ] **Step 3 :** Implémenter `prets.js`. Le taux d'un banquier vaut `calculerTauxPret(s, montant, duree) + delta_taux`. Un banquier fâché refuse avec le motif « {nom} ne veut plus travailler avec vous ».
- [ ] **Step 4 :** Lancer `npm test`. Attendu : PASS.
- [ ] **Step 5 :** Commit : `feat: prêts par banquier avec règles propres`.

### Task 7 : Levées par investisseur

**Files:**
- Modify: `src/game/moteur/levees.js`, `src/game/moteur/partie.js` (appel de `tickInvestisseurs` après `tickPrets`), `src/game/moteur/rachats.js` et l'action de prix (veto de Stahl)
- Test: `tests/levees.test.js`

**Interfaces:**
- Produces :
  - `offreLevee(s, investisseurId, pourcent): { ok, montant?, pre_money?, refus?, conditions?: string[] }`. Elle réutilise le calcul actuel `conditionsLevee` avec la `prime_valo` du personnage.
  - `signerLeveeAvec(s, investisseurId, pourcent, ajustement = 0): { ok, refus? }`
  - `tickInvestisseurs(s, log): void`. Elle gère :
    - le bonus de qualité de Dumas ;
    - l'objectif de Haddad ;
    - le retrait de Diallo si `s.scandales` a augmenté ;
    - la demande d'Orsini, puis son offre de rachat (`s.offre_orsini = { score }`) ;
    - l'enquête sur Kessel (`s.proces_a_ouvrir.push('enquete_kessel')`, et la trésorerie baisse de `gel_pct × montant`).
  - `vetoStahl(s, action: 'baisse_prix'|'rachat'): boolean`
  - `accepterOffreOrsini(s): void` termine la partie (`s.fin = { gagne: true, score }`).
  - Tout scandale (pub trompeuse perdue, Lazare, Kessel) fait `s.scandales++`.

- [ ] **Step 1 :** Écrire `tests/levees.test.js`, un `test` par investisseur :
  - Dumas : la qualité augmente de 8 à la signature ;
  - Haddad : sans gain de part de marché pendant 8 trimestres, `part_detenue` baisse de 5 ;
  - Stahl : avec `setSeed` fixé, `vetoStahl` renvoie `true` au moins une fois sur 20 et `false` au moins une fois sur 20 ;
  - Diallo : après `s.scandales++` et un `tick`, elle n'est plus dans `s.investisseurs` et la notoriété a baissé de 4 000 ;
  - Orsini : la demande est ×1,08, puis `s.offre_orsini` est défini 8 trimestres après la levée ;
  - Kessel : avec une graine qui déclenche l'enquête, la trésorerie baisse de la moitié du montant levé et `'enquete_kessel'` est en attente ;
  - `offreLevee(s,'dumas',20).refus` est défini (au-delà de `max_part`).
- [ ] **Step 2 :** Lancer le test. Attendu : FAIL.
- [ ] **Step 3 :** Implémenter.
- [ ] **Step 4 :** Lancer `npm test`. Attendu : PASS.
- [ ] **Step 5 :** Commit : `feat: levées par investisseur avec règles propres`.

### Task 8 : Négociation

**Files:**
- Create: `src/game/moteur/negociation.js`
- Test: `tests/negociation.test.js`

**Interfaces:**
- Produces :
  - `ouvrirNegociation(s, personnageId, demande: { montant, duree } | { pourcent }): { replique: string, options: [{ id: 'accepter'|'contre'|'partir', label }], offre }`. Elle stocke dans l'état `s.negociation = { personnageId, demande, offre, etape: 'ouverte' }` (données sérialisables uniquement).
  - `repondreNegociation(s, optionId): { message: string, signe: boolean }`.
  - `probaContre(s, personnageId): number`, qui applique la formule ci-dessous.
- Règle de la contre-proposition :
  ```
  p = clamp(0.2 + (confiance-50)/100 + (benefice des 4 derniers trimestres > 0 ? 0.2 : 0), 0.05, 0.9)
  ```
  - En cas de succès : `ajustement` de −0,003 de taux trimestriel (banquier) ou de +0,1 de `prime_valo` (investisseur), puis signature.
  - En cas d'échec : −5 de confiance et l'offre initiale reste proposée ; Castelnau, lui, met fin à la discussion.
  - Benali : succès garanti, mais l'ajustement est divisé par deux.
- Répliques : 3 par personnage (ouverture, succès, échec) dans `personnages.js`, au ton de la maquette (`vue-ensemble.html`).

- [ ] **Step 1 :** Écrire `tests/negociation.test.js` :
  - « accepter » signe l'offre affichée ;
  - avec Benali, « contre » réussit toujours ;
  - avec une confiance à 0, la probabilité est bornée à 0,05 (tester la fonction exportée `probaContre(s, id)`) ;
  - Review Focus 1 : `ouvrirNegociation`, puis `sauver`, puis `charger`, puis `repondreNegociation(s2,'accepter')` doit signer.
- [ ] **Step 2 :** Lancer le test. Attendu : FAIL.
- [ ] **Step 3 :** Implémenter.
- [ ] **Step 4 :** Lancer `npm test`. Attendu : PASS.
- [ ] **Step 5 :** Commit : `feat: négociation par dialogue`.

### Task 9 : Portraits et onglet Argent

**Files:**
- Create: `public/portraits/*.svg` (16 fichiers), `src/game/ui/argent.js` (réécriture)
- Modify: `src/game/main.js` (actions `MB.negocier(id, demande)`, `MB.repondre(optionId)`, `MB.accepterOrsini()`)
- Test: `tests/ui.test.js` (ajouts)

**Interfaces:**
- Consumes: `banquiersVisibles`, `offrePret`, `offreLevee`, `ouvrirNegociation`, `repondreNegociation`.

- [ ] **Step 1 :** Dessiner les 16 portraits en SVG plat, `viewBox="0 0 100 100"`, dans le style de `vue-ensemble.html`, avec le fond de couleur propre à chacun. Les véreux se reconnaissent au dessin (lunettes noires, or). Aucun texte dans les SVG.
- [ ] **Step 2 :** Ajouter à `tests/ui.test.js` :
  - l'onglet Argent affiche 5 banquiers quand la trésorerie est ≥ 15 000 € et 6 quand elle est en dessous ;
  - un clic sur « Négocier » chez Mollet affiche une bulle `.bulle` et 3 boutons `.choix`.
- [ ] **Step 3 :** Lancer le test. Attendu : FAIL.
- [ ] **Step 4 :** Implémenter `argent.js` :
  - liste des banquiers et des investisseurs, avec portrait, caractère et confiance en mots (« bonne », « moyenne », « fâché ») ;
  - réglage du montant ou du pourcentage ;
  - scène de dialogue, comme l'étape 3 de la maquette.
  
  Une offre refusée affiche son motif.
- [ ] **Step 5 :** Lancer `npm test`, puis vérifier à l'œil à 1 440 px et à 375 px (Review Focus 5). Attendu : PASS, et les trois choix sont cliquables sans défilement horizontal.
- [ ] **Step 6 :** Commit : `feat: onglet Argent avec personnages et portraits`.

### Task 10 : Moteur des procès

**Files:**
- Create: `src/game/donnees/proces.js`, `src/game/moteur/proces.js`
- Modify:
  - `src/game/moteur/partie.js` : appel de `tickProces` après `tickInvestisseurs`, déclencheurs, ouverture des `s.proces_a_ouvrir` ;
  - `src/game/donnees/dilemmes.js` : `greenwash` et `qualite_cout` posent `s.fautes` ;
  - `src/game/donnees/config.js` : l'événement « Procès class-action US » appelle `declencherProces(s,'class_action_us')`.
- Test: `tests/proces.test.js`

**Interfaces:**
- Produces :
  - `TYPES_PROCES`, de la forme `{ id, titre, procedure, juridiction, contre_joueur: boolean, duree: [min,max], chances_base, sanction: [min,max], gain: [min,max], notoriete: number, droit: string, source: string }`.
  - `declencherProces(s, typeId, ctx = {}): Proces`
  - `choisirAvocat(s, procesId, avocatId): { ok }`
  - `tickProces(s, log): void` : frais d'avocat, un trimestre de plus, puis verdict.
  - `probaGagner(s, proces): number`, qui applique la formule ci-dessous.
  - `proposerAmiable(s, procesId): { accepte, cout }`
  - `faireAppel(s, procesId): { ok, raison? }`
  - `alertesConcurrence(s): Alerte[]`
  - `envoyerMiseEnDemeure(s, alerteId): { succes }`
  - `assigner(s, alerteId): Proces`
  - `ignorerAlerte(s, alerteId)`
  - `Proces` = `{ id, typeId, statut: 'choix_avocat'|'en_cours'|'verdict'|'appel'|'clos', avocatId, duree, ecoule, preuves, verdict?: { gagne, montant } }`, entièrement sérialisable.
- Valeurs pinées :
  - `p_gagner = clamp(chances_base + bonus_avocat + preuves × 0,25, 0,05, 0,95)`, où `preuves` va de −1 à +1 ;
  - accord à l'amiable : coût de 60 % du milieu de `sanction`, accepté avec une probabilité de 0,6 ;
  - appel : 6 000 €, 2 trimestres, `chances_base − 0,05`, possible une seule fois ;
  - mise en demeure : 800 €, réussit avec une probabilité de 0,5, et la pub du concurrent est ×0,7 pendant 4 trimestres ;
  - verdict : notoriété de ±3 000 selon l'issue, `s.scandales++` si un procès contre le joueur est perdu ;
  - procès sans fondement contre un joueur honnête (`concurrence_deloyale_abusive`) : `chances_base 0.85` pour le joueur, et s'il gagne, il récupère 50 % de ses frais d'avocat (article 700 du code de procédure civile).
- Déclencheurs et types (chaque procès n'est déclenché qu'une fois par faute) :

| typeId | déclencheur | preuves |
|---|---|---|
| `pub_trompeuse` | `s.fautes.greenwash` posé, probabilité de 0,25 par trimestre | −0,6 |
| `produit_defectueux` | tant que `compo_eco` est actif, probabilité de 0,15 par trimestre | −0,5 |
| `prudhommes` | ≥ 2 licenciements dans le trimestre (probabilité de 0,3), ou départ du talent dans le dilemme `chasse_tete` (probabilité de 0,15) | −0,3 (0 pour le talent) |
| `concurrence_deloyale_abusive` | la part de marché du joueur gagne > 8 points en un trimestre, probabilité de 0,1 | +0,6 |
| `recouvrement_lazare` | impayé chez Lazare (Task 6) | −0,4 |
| `enquete_kessel` | enquête (Task 7) | −0,3 |
| `class_action_us` | événement local des États-Unis | −0,2 |
| `contrefacon` / `denigrement` / `prix_predateurs` | lancés par le joueur via `assigner` | +0,3 |

  `alertesConcurrence` crée une alerte « copie » quand l'écart de prix du concurrent `copieur` est < 5 % et que sa qualité est ≥ 90 % de celle du joueur. Elle crée une alerte « prix_predateurs » quand le `prix_facteur` du concurrent `casseur` est < 0,6. L'alerte « denigrement » vient d'un nouvel événement (probabilité de 0,05).

- [ ] **Step 1 :** Écrire `tests/proces.test.js` :
  - un procès passe de `choix_avocat` à `en_cours` après `choisirAvocat`, puis à `verdict` au bout de sa `duree` ;
  - les frais trimestriels de la star valent 12 000 € ;
  - avec une graine fixée, la fonction `probaGagner(s, proces)` vaut `clamp(...)` selon la formule ;
  - un procès abusif contre un joueur honnête est gagné dans au moins 80 % de 200 cas (graines de 1 à 200) ;
  - `greenwash` adopté entraîne un procès `pub_trompeuse` au bout d'un nombre fini de trimestres, et un seul ;
  - Review Focus 3 : deux procès ouverts avancent chacun d'un trimestre par `tickProces` ;
  - Review Focus 2 : des frais qui rendent la trésorerie négative remplissent `s.fin`, sans `NaN` ;
  - Review Focus 1 : un procès en `choix_avocat`, sauvé puis rechargé, accepte encore `choisirAvocat` ;
  - un procès ouvert à la fin de la partie n'empêche pas l'écran de fin.
- [ ] **Step 2 :** Lancer le test. Attendu : FAIL.
- [ ] **Step 3 :** Implémenter. Pour chaque type, rédiger `droit` (2 ou 3 phrases simples) et `source` (URL Légifrance ou service-public.fr) **après vérification en ligne** des textes. Points à vérifier :
  - pratiques commerciales trompeuses (code de la consommation) ;
  - régime actuel de l'action de groupe ;
  - contestation d'un licenciement et barème d'indemnités (code du travail) ;
  - concurrence déloyale (responsabilité civile, code civil) ;
  - mise en demeure (code civil) ;
  - article 700 du code de procédure civile ;
  - juridiction compétente (tribunal de commerce, et les tribunaux des activités économiques à l'essai).
  
  En cas de doute sur une règle, on la retire au lieu de l'approximer.
- [ ] **Step 4 :** Lancer `npm test`. Attendu : PASS.
- [ ] **Step 5 :** Commit : `feat: procès réalistes simplifiés`.

### Task 11 : Onglet Tribunal

**Files:**
- Create: `src/game/ui/tribunal.js` (réécriture)
- Modify: `src/game/main.js` (actions `MB.avocat(procesId, avocatId)`, `MB.amiable(procesId)`, `MB.appel(procesId)`, `MB.miseEnDemeure(alerteId)`, `MB.assigner(alerteId)`, `MB.ignorer(alerteId)`), `src/game/ui/app.js` (badge de l'onglet avec le nombre de procès non `clos`)
- Test: `tests/ui.test.js` (ajouts)

- [ ] **Step 1 :** Ajouter à `tests/ui.test.js` :
  - avec deux procès ouverts, l'onglet Tribunal affiche le badge « 2 » ;
  - un procès en `choix_avocat` affiche 3 portraits d'avocats avec leurs frais ;
  - un verdict affiche `.encart-droit` avec le texte `droit` du type.
- [ ] **Step 2 :** Lancer le test. Attendu : FAIL.
- [ ] **Step 3 :** Implémenter, comme l'étape 5 de la maquette : juge et avocat côte à côte, verdict, appel possible, encart « Le droit, en bref » et lien vers la source. Les alertes de concurrence s'affichent avec leurs 3 choix.
- [ ] **Step 4 :** Lancer `npm test`, puis jouer une partie en adoptant la pub verte jusqu'au verdict. Attendu : PASS, et la scène est lisible à 375 px.
- [ ] **Step 5 :** Commit : `feat: onglet Tribunal`.

### Task 12 : Stratégies, rééquilibrage et nettoyage

**Files:**
- Modify: `scripts/strategies.js`, `scripts/sim.mjs`, `src/game/donnees/personnages.js` et `proces.js` (valeurs)
- Create: `docs/equilibrage/resultats.md`
- Delete: `ancien/`, `tests/fixtures/golden-v2.json`, `tests/golden.test.js`

**Interfaces:**
- Consumes: `docs/equilibrage/base.json` (Task 1).
- Correspondance des stratégies (spec 6.5) :
  - `equilibre` reste identique ;
  - `endette` passe par le banquier non véreux de meilleur taux parmi ceux qui acceptent ;
  - `intl_global` garde son prêt par la même règle, et ses levées vont à l'investisseur non véreux de meilleure valorisation ;
  - les autres stratégies suivent les mêmes règles ;
  - la nouvelle stratégie `vereux` accepte Lazare dès qu'il apparaît et lève 20 % chez Kessel au trimestre 3.
- Face à un procès, les stratégies prennent le cabinet solide, n'acceptent jamais l'accord à l'amiable et ignorent les alertes, sauf `vereux` qui prend l'avocate junior.
- `sim.mjs` écrit aussi un tableau « personnage choisi par stratégie », qui sert au critère « aucun personnage n'est toujours le meilleur ».

- [ ] **Step 1 :** Implémenter les stratégies, puis lancer `node scripts/sim.mjs --n 300 --seed 1000 --strategies equilibre,endette,intl_global,vereux --json docs/equilibrage/apres.json`.
- [ ] **Step 2 :** Comparer avec `base.json`. Les critères sont ceux des Global Constraints :
  - survie des stratégies honnêtes à ± 5 points ;
  - `vereux` moins bon que `equilibre` en survie **et** en score moyen ;
  - le meilleur personnage diffère d'au moins une stratégie à l'autre.
  
  Tant qu'un critère échoue, ajuster les `regles` et les valeurs de `proces.js`, puis relancer la simulation.
- [ ] **Step 3 :** Écrire `docs/equilibrage/resultats.md` : tableau avant et après, valeurs modifiées, et une phrase par critère avec son résultat.
- [ ] **Step 4 :** Supprimer `ancien/`, la fixture golden et son test. Lancer `npm test` et `npm run build`. Attendu : tout passe et le build se termine sans erreur.
- [ ] **Step 5 :** Relancer le scanner anti-vibecode sur `src/` et noter le nombre de signes avant et après dans `resultats.md`.
- [ ] **Step 6 :** Commit : `feat: équilibrage avec personnages et procès, nettoyage`.
