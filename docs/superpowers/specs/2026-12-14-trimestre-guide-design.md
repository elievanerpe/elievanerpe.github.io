# Trimestre guidé en 6 écrans : conception courte

## Pourquoi

Alexis a testé le jeu : le plateau (4 colonnes, 7 onglets, une vingtaine de réglages visibles en même temps) est trop compliqué pour une première partie. Idée retenue : chaque trimestre se joue écran par écran, une décision à la fois.

## Objectifs

- Un trimestre = 6 écrans : 1. Ce qui s'est passé, 2. Prix, 3. Pub, 4. Équipe, 5. Produit, 6. Récap.
- Sur chaque écran : « Étape n sur 6 » avec des points, Retour et Suivant, la trésorerie prévue en fin de trimestre, un conseil.
- Chaque écran part des choix du trimestre dernier : Suivant marche sans rien toucher.
- « Comme le trimestre dernier » saute directement au récap.
- Argent et Tribunal ne s'imposent que quand ils comptent : encadré « Besoin d'argent ? » quand la trésorerie baisse, rappel du tribunal quand une affaire attend. Sinon, ils restent dans la petite barre du haut.
- « Vue complète » rend le plateau actuel aux joueurs habitués ; le choix est retenu sur l'appareil.

## Non-objectifs

- Le moteur ne change pas : mêmes décisions, même calcul, même sauvegarde.
- Pas de nouvelle mécanique, pas de nouvel écran pour les prêts, les rachats ou l'international (ils restent dans la vue complète et l'onglet Argent).

## Anti-objectifs

- Un écran qui oblige à toucher un réglage pour avancer.
- Perdre une fonction de la vue complète.
- Un dilemme qu'on peut sauter sans y répondre.

## Approches envisagées

1. **Parcours en écrans au-dessus du moteur actuel (retenue).** Un nouveau module de rendu réutilise les mêmes champs (mêmes identifiants) et le même câblage des réglages. Peu de risque, le plateau reste intact.
2. Refaire le plateau en accordéon. Moins de code neuf mais l'écran reste chargé : ne règle pas le problème d'Alexis.
3. Un assistant modal par-dessus le plateau. Deux interfaces visibles en même temps, plus déroutant.

## Décisions de construction (mes choix)

- Nouveau fichier `src/game/ui/parcours.js` pour les 6 écrans ; `jeu.etape` (0 à 5) et `jeu.vue` ('guide' par défaut, ou 'complete', gardé dans `localStorage['ma-boite-vue']`).
- Le dilemme se répond sur l'écran 1 ; Suivant et « Comme le trimestre dernier » restent bloqués tant qu'il attend.
- L'étape revient à 0 après chaque validation et à chaque nouvelle partie.
- Les onglets Argent et Tribunal gardent leur rendu actuel ; la barre du haut du mode guidé offre : Trimestre, Argent, Tribunal (avec son compteur), Vue complète.
- Les propositions de collaboration s'affichent sur l'écran 1 quand il y en a.
- Trésorerie prévue = trésorerie + bénéfice estimé − investissement produit, comme la prévision actuelle.
