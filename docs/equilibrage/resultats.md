# Équilibrage après l'ajout des personnages et des procès

Simulation : 300 parties par combinaison, graine 1000, durée « Classique » (20 trimestres), les quatre secteurs en alternance.
Commande : `node scripts/sim.mjs --n 300 --seed 1000 --strategies equilibre,endette,intl_global,vereux --json docs/equilibrage/apres.json`.
Avant : `docs/equilibrage/base.json` (jeu d'origine, prêt unique et trois types d'investisseurs). Après : `docs/equilibrage/apres.json`.

## Survie et score moyen

| Difficulté | Stratégie | Survie avant | Survie après | Écart | Score moyen avant | Score moyen après |
|---|---|---|---|---|---|---|
| Facile | equilibre | 100 % | 100 % | 0 | 561 798 € | 555 555 € |
| Facile | endette | 99,7 % | 98,7 % | −1,0 | 683 729 € | 670 324 € |
| Facile | intl_global | 98,3 % | 97 % | −1,3 | 874 149 € | 841 274 € |
| Facile | vereux | (nouvelle) | 95,7 % | | | 294 210 € |
| Normal | equilibre | 92,7 % | 89,7 % | −3,0 | 393 193 € | 386 816 € |
| Normal | endette | 85,3 % | 84 % | −1,3 | 498 841 € | 484 578 € |
| Normal | intl_global | 68,7 % | 64,3 % | −4,4 | 645 659 € | 625 192 € |
| Normal | vereux | (nouvelle) | 68,7 % | | | 208 042 € |
| Difficile | equilibre | 39 % | 35 % | −4,0 | 297 516 € | 272 192 € |
| Difficile | endette | 50,3 % | 45,7 % | −4,6 | 373 471 € | 356 288 € |
| Difficile | intl_global | 22,3 % | 27 % | +4,7 | 514 120 € | 495 076 € |
| Difficile | vereux | (nouvelle) | 20,3 % | | | 162 312 € |

Les procès coûtent un peu de survie partout : les stratégies répondent au hasard aux dilemmes, donc commettent parfois des fautes (pub verte, composant moins cher, licenciements). En moyenne, 0,2 à 0,5 procès par partie pour les stratégies honnêtes, 1,3 à 1,7 pour la stratégie véreuse.

## Personnage choisi par stratégie

| Difficulté | endette (60 000 € sur 12 trimestres) | intl_global (80 000 € sur 16 trimestres) | vereux |
|---|---|---|---|
| Facile | Lina Moreau (300) | Gérard Mollet (300) | Kessel (300), Lazare (26) |
| Normal | Lina Moreau (300) | Marc Valdez (197), Gérard Mollet (103) | Kessel (300), Lazare (79) |
| Difficile | Lina Moreau (300) | Marc Valdez (300) | Kessel (300), Lazare (235) |

Règle de choix des stratégies : le banquier honnête qui fait rembourser le moins au total, parmi ceux qui acceptent.

## Valeurs modifiées pendant l'équilibrage

| Valeur | Avant | Après | Pourquoi |
|---|---|---|---|
| Lina Moreau, montant maximum | 80 000 € | 60 000 € | Son prêt à 0 % était choisi par toutes les stratégies. |
| Marc Valdez, part du chiffre d'affaires | 8 % | 12,5 % | Son remboursement souple rendait `intl_global` difficile 23 points plus sûre que le jeu d'origine. |
| Marc Valdez, total à rendre | 1,35 fois | 1,6 fois | Même raison. |
| Cabinet Ferrand & Associés, frais | 5 000 € par trimestre | 4 000 € par trimestre | Les procès faisaient sortir `endette` difficile de la marge de 5 points. |
| Pub trompeuse, condamnation | 15 000 à 60 000 € | 10 000 à 40 000 € | Même raison. |
| Produit défectueux, condamnation | 10 000 à 50 000 € | 8 000 à 35 000 € | Même raison. |

Valdez est très sensible : à 15 % et 1,8 fois, `intl_global` normal perdait 16 points de survie ; à 12 % et 1,6 fois, elle en gagnait 7 en difficile.

## Critères

- **Survie des stratégies honnêtes à ± 5 points de l'origine : réussi.** Le plus grand écart est +4,7 points (`intl_global`, difficile), puis −4,6 (`endette`, difficile).
- **La stratégie véreuse fait moins bien que `equilibre`, en survie et en score moyen : réussi.** Survie : 95,7 contre 100 % (facile), 68,7 contre 89,7 % (normal), 20,3 contre 35 % (difficile). Score moyen : environ la moitié de celui de `equilibre` à chaque difficulté.
- **Le meilleur personnage change d'une stratégie à l'autre : réussi.** `endette` prend Lina Moreau ; `intl_global` prend Gérard Mollet ou Marc Valdez selon la difficulté. Limite : pour un prêt de 60 000 € ou moins, Lina Moreau reste toujours la moins chère, car les stratégies ne regardent que le coût total et pas la condition d'embauche.

## Scanner anti-vibecode (`src/`)

- Avant ce chantier : 4 signes sur 43.
- Après : 4 signes sur 43, les mêmes. Le signe 27 (animations lentes) est une fausse alerte du scanner, qui lit « 0.2s » comme « 2s ». Les signes 37, 38 et 41 (mentions légales, confidentialité, image de partage) concernent le site et seront traités au chantier 2.
