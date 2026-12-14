# Trimestre guidé Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Jouer chaque trimestre en 6 écrans guidés, avec la vue complète en option.

**Architecture:** `src/game/ui/parcours.js` rend les écrans à partir de `jeu.s` et réutilise les identifiants de champs du plateau (`i-prix`, `i-pub-total`, `.pub-slider`, `i-inv`, `[data-emb]`) pour que `bindDecisionInputs()` les câble sans changement. `renderJeu` choisit entre guide et plateau.

**Tech Stack:** JS modules, Vitest + jsdom.

**Spec:** docs/superpowers/specs/2026-12-14-trimestre-guide-design.md

## Global Constraints

- Moteur inchangé (src/game/moteur/*).
- Pas de tiret cadratin, pas d'emoji, textes en français simple.
- Les tests existants passent ; ceux qui lisent le plateau passent en vue complète.

## Review Focus

- Dilemme en attente : Suivant et « Comme le trimestre dernier » bloqués.
- Recharger la page : la vue choisie est gardée, l'étape repart à 0.
- Embaucher (+/−) re-rend la page : l'étape Équipe doit rester affichée.
- Trimestre 1 sans historique : l'écran 1 ne plante pas.
- Défi du jour et mode libre : pas d'histoire, le conseil s'affiche quand même.

### Task 1: État et actions

**Files:** Modify `src/game/ui/etat-ui.js`, `src/game/main.js`. Test: `tests/parcours.test.js`.

- `jeu.etape = 0`, `jeu.vue = localStorage['ma-boite-vue'] || 'guide'`.
- MB : `etapeSuivante()`, `etapePrecedente()`, `allerEtape(n)`, `commeAvant()` (étape 5), `vue(v)` ('guide'|'complete', sauvé).
- `valider`, `demarrer`, `defiDuJour`, `nouvellePartie` remettent `etape` à 0 et l'onglet à 'dashboard'.
- Tests : démarrer montre « Étape 1 sur 6 » ; Suivant ×5 arrive au récap ; Retour ; commeAvant ; bornes 0 et 5 ; valider remet à 0 et passe au tour 2.

### Task 2: Les 6 écrans

**Files:** Create `src/game/ui/parcours.js` (`renderParcours(sec): string`), modify `vues.js` (`renderJeu` branche, extraire `renderEquipeGrille()` et `renderPrevision(prev)`, `refreshPreview` met aussi à jour `#tresorerie-prevue`).

- Tests : écran Prix contient `#i-prix` et « Moins cher » ; écran Pub a `#i-pub-total` et un `details` « Réglages avancés » avec 4 `.pub-slider` ; écran Équipe a 8 `[data-emb]` et un clic + garde l'étape ; écran Produit a `#i-inv` ; récap montre la prévision et un bouton qui valide ; dilemme bloque Suivant ; « Besoin d'argent ? » si trésorerie < 30 000 ; rappel Tribunal si affaire en attente ; `MB.vue('complete')` affiche `.grid-plateau`.

### Task 3: Style et tests existants

**Files:** `src/styles/jeu.css`, tests du plateau (`plateau.test.js` passe `MB.vue('complete')`).

- Carte centrée (max 680px), points d'étape, pied collant sur téléphone.
- Suite complète verte, puis vérification navigateur ordi (1366×768) et téléphone (375×812).
