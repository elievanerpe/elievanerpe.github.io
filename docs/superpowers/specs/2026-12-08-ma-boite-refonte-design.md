# Ma Boîte : refonte, site et monétisation

Date : 8 décembre 2026
Statut : en attente de validation

## 1. Intention

« Ma Boîte » est un jeu de gestion de startup au tour par tour (un tour = un trimestre), dans le navigateur. On part de 50 000 € et on fixe ses prix, sa pub, son équipe et ses prêts. On peut aussi lever des fonds, racheter des concurrents et s'étendre à l'international.

Aujourd'hui le jeu tient dans un seul fichier, `C:\Users\eliev\ma-boite\index.html` (3 700 lignes). Le script `sim.js` y joue des centaines de parties automatiques pour vérifier l'équilibrage.

Le propriétaire veut trois choses, et veut de l'effort sur les trois :

1. **Un meilleur jeu.** Le fond lui plaît, mais le design donne envie d'arrêter : la police n'est pas agréable et le texte est trop petit (14 px de base, beaucoup d'éléments à 11-12 px). Il veut aussi plus de vie, avec des personnages et des procès.
2. **Un site autour du jeu**, avec du contenu qui attire des visiteurs depuis Google.
3. **Des revenus publicitaires** avec Google AdSense.

Le propriétaire a 20 ans et étudie le droit. Les procès doivent donc sonner juste.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Un jeu agréable à lire et à regarder, dans le style choisi (section 5).
- 12 personnages financiers qui ont chacun un vrai effet sur la partie, et une négociation par dialogue.
- Des procès réalistes mais simplifiés, dans les deux sens : contre le joueur et lancés par le joueur.
- Un site public sur un nom de domaine à soi, avec des guides originaux, prêt à être validé par AdSense.

**Non-objectifs (pour cette version)**
- Comptes joueurs, classements en ligne, multijoueur.
- Application mobile. Le site doit marcher sur téléphone, mais aucune application ne sera publiée sur les stores.
- Version anglaise.
- Diffusion sur CrazyGames ou itch.io. C'est prévu après la mise en ligne, sans rien casser (section 9).

**Anti-objectifs (échecs même si « ça marche »)**
- Un site qui « fait IA » : violet, dégradés sur les titres, effets de verre, lueurs, emojis dans les titres. On suit les 43 règles du skill anti-vibecode.
- De la pub pendant qu'on joue, ou placée de façon à provoquer des clics par erreur. C'est interdit par AdSense et ça fait fuir les joueurs.
- Du contenu copié, des faux avis ou des faux chiffres (« 10 000 joueurs »).
- Des personnages ou des entreprises qui imitent de vraies banques, de vrais fonds ou de vraies personnes.
- Des règles de droit fausses dans les encarts et les guides.
- Une partie qui devient injouable ou triviale à cause des nouveautés (équilibrage, section 6.5).

## 3. Contraintes

- **AdSense** demande :
  - un nom de domaine à soi, ce qu'une page claude.ai ne permet pas ;
  - assez de contenu original : une page de jeu seule risque un refus pour « contenu à faible valeur » ;
  - des pages À propos, Contact, Mentions légales et Confidentialité ;
  - un bandeau de consentement aux cookies **certifié par Google** (obligatoire dans l'Union européenne) ;
  - un fichier `ads.txt` à la racine du site.
- **Les droits.** Toutes les illustrations sont créées pour le projet, sans photos ni images récupérées sur internet. Les polices doivent avoir une licence libre (OFL) et être hébergées avec le site.
- **Les mentions légales** sont celles d'une personne physique éditrice d'un site, selon la loi pour la confiance dans l'économie numérique (LCEN). Les informations personnelles (nom, adresse ou statut, email de contact) sont fournies par le propriétaire. On ne les invente jamais : elles restent marquées `À COMPLÉTER` tant qu'on ne les a pas.
- **Le site est entièrement statique**, sans serveur à faire tourner. Le jeu tourne dans le navigateur et sauvegarde la partie en local (`localStorage`), comme aujourd'hui.

## 4. Approches envisagées

| Approche | Pour | Contre |
|---|---|---|
| A. Tout garder dans le fichier unique `index.html` | Démarrage le plus rapide | Le fichier passerait à plus de 6 000 lignes, chaque modification risque de casser autre chose, et l'intégration au site est maladroite |
| **B. Découper le jeu en modules dans un site Astro** (retenue) | Ajouter un personnage ou un procès revient à remplir une fiche de données. Le jeu devient la page « Jouer » du site. Les guides s'écrivent en Markdown avec un menu et un plan du site générés automatiquement | Il faut installer Node et Astro une fois |
| C. Réécrire en React ou Svelte | Outils modernes | Réécriture complète sans bénéfice réel pour ce jeu |

**Choix : B.** Le propriétaire a délégué le choix technique et a approuvé B. Le contenu actuel du jeu est conservé et réorganisé, pas réécrit de zéro.

## 5. Direction visuelle (validée sur maquettes)

Style **C, « plateau de jeu »**, choisi par le propriétaire :
- **Fond** bleu nuit `#16202b`, surfaces `#1d2a38`, bordures `#2c3b4b`.
- **Accent unique** orange doré `#ffb547`. Positif `#5fd38d`, négatif `#ff7a6b`. Aucun violet, aucun dégradé sur le texte, aucun flou ni aucune lueur.
- **Police** : Bricolage Grotesque (licence OFL), hébergée avec le site. Texte de base 17-18 px, aucun texte de lecture sous 14 px. Les chiffres clés sont en très gros (44-56 px).
- **Rayons** : 8 px pour les contrôles, 10-12 px pour les cartes. Pas d'ombre sous les cartes.
- **Emojis** : on retire ceux des titres et des onglets. On en garde le moins possible ailleurs.
- **Portraits** : illustrations vectorielles (SVG) dans un même style plat, avec un fond de couleur propre à chaque personnage. Les esquisses de la maquette donnent l'esprit ; la version finale est plus soignée.

Les maquettes validées sont dans `C:\Users\eliev\ma-boite\.superpowers\brainstorm\415-1796724671\content\` : `style-jeu.html` et `vue-ensemble.html`.

## 6. Le jeu

### 6.1 Ce qui reste

Tout le cœur actuel reste en place : secteurs, segments de clients, saisons, durées, difficultés, pub par canal, équipe, collaborations, dilemmes, événements, presse, international, rachats, jalons, score (valorisation × parts détenues) et écran de fin.

### 6.2 Les onglets

Tableau · Décisions · **Argent** (prêts et levées, avec les personnages) · **Tribunal** (procès en cours, avec un badge quand il y en a un) · Journal. Croissance, international et rachats restent accessibles comme aujourd'hui.

### 6.3 Les personnages financiers

Chaque personnage :
- a un nom inventé, un portrait, une ligne de description et un caractère ;
- a sa propre règle de jeu ;
- garde une **relation** avec le joueur : sa confiance monte quand le joueur rembourse et tient parole, et baisse en cas de retard, de trahison ou de scandale. Si elle tombe trop bas, il refuse de revenir, ou revient pour se venger (c'est le cas des véreux).

**Banquiers (prêts).** Ils remplacent le formulaire de prêt unique.

| Personnage | Règle de jeu |
|---|---|
| Gérard Mollet, banque mutualiste, prudent | Taux le plus bas. Refuse dès que l'endettement dépasse un seuil plus strict que les autres |
| Sofia Benali, banque en ligne, rapide | Accord immédiat, petits montants seulement, taux moyen |
| Henri de Castelnau, banque d'affaires | Gros montants seulement. Clause : si la trésorerie passe sous un seuil, remboursement anticipé exigé |
| Lina Moreau, fonds régional public | Prêt à 0 % à condition d'embaucher dans les N trimestres, sinon pénalité |
| Marc Valdez, prêteur « à la croissance » | Remboursement en pourcentage du chiffre d'affaires de chaque trimestre |
| Tony Lazare, prêteur privé (véreux) | N'apparaît que si la trésorerie est presque vide. Prête à tout le monde, à un coût énorme. Une échéance ratée entraîne menaces, scandale de presse, puis procès |

**Investisseurs (levées de fonds).** Ils remplacent les trois types actuels (Business Angel, VC early, VC growth).

| Personnage | Règle de jeu |
|---|---|
| Claire Dumas, ancienne fondatrice | Prend peu de parts et donne un bonus de qualité produit |
| Yanis Haddad, fonds de démarrage | Fixe un objectif de part de marché. S'il n'est pas atteint, il récupère des parts supplémentaires |
| Victoria Stahl, gros fonds | Gros montants. Siège au conseil : peut bloquer une décision du joueur (par exemple une baisse de prix ou un rachat) |
| Amara Diallo, fonds éthique | Bonne valorisation. Se retire en cas de scandale ou de pub trompeuse |
| Groupe Orsini, grande entreprise | Ouvre sa distribution (bonus de demande), puis tente un rachat plus tard |
| Dimitri Kessel, fonds opaque (véreux) | Valorisation incroyable, aucune question. À chaque trimestre, une enquête peut tomber : fonds gelés et procès |

**Négociation.** Chaque demande de prêt ou de levée ouvre un dialogue : le portrait, une réplique, puis trois réponses (accepter, contre-proposer, partir). La contre-proposition réussit selon la confiance du personnage et la santé de l'entreprise.

### 6.4 Les procès

**Réalistes mais simplifiés** : on emploie les vrais noms et chaque procès a un encart « Le droit, en bref » de deux ou trois phrases simples.

**Procès contre le joueur.** Ils découlent de ses choix :

| Déclencheur | Procédure | Juridiction |
|---|---|---|
| Composant moins cher puis produit défectueux | Action de groupe d'une association de consommateurs | Tribunal judiciaire |
| Pub « verte » trompeuse | Pratique commerciale trompeuse, action de groupe | Tribunal judiciaire |
| Licenciement trop rapide, talent débauché mécontent | Contestation du licenciement | Conseil de prud'hommes |
| Forte prise de parts de marché sur un concurrent | Concurrence déloyale | Tribunal de commerce (dans 12 villes, « tribunal des activités économiques », à l'essai depuis 2025) |
| Échéance ratée chez Tony, enquête sur Dimitri | Recouvrement, poursuites | Selon le cas |

*Choix du constructeur (fait pendant la conception)* : gagner des clients loyalement n'est pas de la concurrence déloyale en droit français. Un concurrent peut quand même attaquer un joueur honnête, mais c'est alors un procès sans fondement :
- le joueur gagne dans la grande majorité des cas ;
- il récupère une partie de ses frais d'avocat, comme le prévoit l'article 700 du code de procédure civile ;
- l'encart « Le droit, en bref » explique pourquoi.

Un procès coûteux vient donc toujours d'une faute du joueur : un composant défectueux, une pub trompeuse, un licenciement bâclé ou un passage chez les véreux. La clause d'Henri de Castelnau est une condition du prêt, pas un procès.

**Procès lancés par le joueur.** Quand un concurrent le copie, le dénigre ou casse ses prix de façon anormale, une alerte apparaît avec trois choix :
- envoyer une mise en demeure, peu chère, qui marche une fois sur deux ;
- assigner devant le tribunal ;
- laisser passer.

**Déroulé d'un procès** (sur plusieurs trimestres) :
1. **Choisir son avocat** parmi trois personnages : une jeune avocate pas chère, un cabinet solide, et une star du barreau très chère. Le choix change les frais et les chances.
2. **À chaque trimestre** : continuer, proposer un accord à l'amiable, ou faire appel après un premier verdict.
3. **Les chances** dépendent de l'avocat et des « preuves », c'est-à-dire des choix passés du joueur. S'il a vraiment triché, c'est dur de gagner.
4. **Le verdict** s'affiche dans une scène au tribunal, avec un juge dessiné. Il donne des dommages et intérêts, une amende, ou de l'argent si le joueur gagne. La presse en parle et la notoriété bouge.

L'événement actuel « Procès class-action US » est remplacé par un vrai procès de ce système.

### 6.5 Équilibrage

- `sim.js` est adapté à la nouvelle structure et apprend à jouer avec les personnages et les procès.
- **Avant les changements**, on mesure la survie et le score par difficulté et par stratégie, pour avoir une base.
- *Choix du constructeur (fait pendant la conception)* :
  - **Moins de hasard dans les mesures.** `sim.js` passe à au moins 300 parties par combinaison, avec une graine aléatoire fixe. À 60 parties, le bruit (environ ± 6 points) cache l'écart de ± 5 qu'on veut mesurer.
  - **Correspondance entre anciennes et nouvelles stratégies.** Les stratégies actuelles sont transposées ainsi :
    - `equilibre` reste identique ;
    - `endette` emprunte au banquier non véreux qui offre le meilleur taux disponible ;
    - `intl_global` reste identique, et ses levées vont à l'investisseur non véreux qui offre la meilleure valorisation.
  - **Stratégies honnêtes et stratégie véreuse.** On ajoute la stratégie `vereux`, qui accepte systématiquement Tony et Dimitri. Toutes les autres sont « honnêtes ».
- **Après** :
  - la survie de chaque stratégie honnête doit rester à ± 5 points de la base ;
  - une stratégie qui accepte systématiquement les véreux doit finir en moyenne **moins bien** qu'une stratégie prudente ;
  - aucun personnage ne doit être toujours le meilleur choix.

### 6.6 Sauvegarde

Nouvelle clé de sauvegarde (`ma-boite-v3`). Les anciennes parties `ma-boite-v2` sont ignorées, puisque le jeu n'a pas encore de joueurs publics.

## 7. Le site

**Pages à la mise en ligne :**
- **Accueil** : une phrase d'accroche, un bouton « Lancer une partie », un aperçu du jeu et les derniers guides. Disposition validée sur la maquette.
- **Jouer** : le jeu en plein écran, sans pub pendant la partie.
- **Guides** : au moins 10 articles originaux au lancement, mêlant gestion et droit. Exemples :
  - fixer son prix ;
  - prêt ou levée de fonds ;
  - lire un bilan ;
  - l'action de groupe ;
  - les prud'hommes ;
  - la concurrence déloyale ;
  - la mise en demeure ;
  - choisir son secteur ;
  - la part de marché ;
  - l'international.
- **Personnages** : une fiche par personnage, avec son caractère et comment le convaincre.
- **À propos**, **Contact**, **Mentions légales**, **Confidentialité**, **Cookies**.

**Les guides** sont en français simple, sans mots creux de marketing, et utiles même sans jouer. Le constructeur (Claude) rédige tous les textes : guides, fiches personnages, encarts de droit et répliques. Le propriétaire relit ceux qui parlent de droit **après** publication. Sa relecture ne bloque ni la sortie ni la demande AdSense (décision du propriétaire). Le constructeur doit donc vérifier lui-même chaque règle de droit sur des sources officielles (Légifrance, service-public.fr) avant de l'écrire.

**Référencement** : une vraie balise `<title>` et une description par page, une image de partage (Open Graph) par page, un plan du site (`sitemap.xml`), un `robots.txt`, des pages rapides et un favicon propre au jeu.

## 8. Monétisation

1. **Le propriétaire achète un nom de domaine** (environ 10 € par an) et le choisit lui-même.
2. **Hébergement gratuit** d'un site statique. L'hébergeur est au choix du constructeur (voir section 10).
3. **Le bandeau de consentement** est celui proposé par Google dans AdSense (« Confidentialité et messages »), qui est certifié et gratuit.
4. **La demande AdSense** est faite par le propriétaire avec son propre compte, une fois les guides et les pages obligatoires en ligne. On ajoute ensuite `ads.txt`.
5. **Emplacements** : une bannière sur l'accueil, et dans les guides entre les sections. Rien sur la page Jouer pendant une partie.
6. **Ensuite** : demande du format Google pour les jeux (pub entre deux parties, « H5 Games Ads ») et, plus tard, diffusion sur des portails de jeux.

## 9. Ordre des chantiers

1. **Jeu.** Mesurer la base de `sim.js`. Migrer vers Astro sans changer le comportement. Appliquer le nouveau style. Ajouter les personnages et la négociation, puis les procès. Rééquilibrer.
2. **Site.** Pages, guides, personnages, pages légales, référencement.
3. **Mise en ligne et monétisation.** Domaine, hébergement, bandeau cookies, AdSense.

Chaque chantier se termine par une version jouable ou consultable que le propriétaire peut tester.

Le propriétaire n'a aucun compte GitHub, Cloudflare ou Netlify. Les chantiers 1 et 2 se testent donc **sur son ordinateur**, en lançant le site en local. Au chantier 3, il crée lui-même un compte d'hébergement, et le constructeur le guide pas à pas. Un envoi direct des fichiers du site (par exemple « Direct Upload » de Cloudflare Pages) évite d'avoir besoin de GitHub. Le projet est quand même suivi avec git en local, pour pouvoir revenir en arrière.

## 10. Laissé au constructeur

- L'organisation précise des fichiers et des modules dans le projet Astro.
- Les chiffres exacts de chaque personnage (seuils, taux, probabilités), tant que les objectifs d'équilibrage de 6.5 sont tenus.
- Le dessin final des portraits, dans le style décrit en 5. Au minimum un portrait neutre par personnage, et une expression de réaction si c'est utile.
- Les textes des répliques des personnages, sur le ton de la maquette.
- Le choix de l'hébergeur statique gratuit (Cloudflare Pages, Netlify ou équivalent) et des outils de test.
- Le comportement du jeu sur téléphone. Il doit rester jouable, mais la disposition exacte est libre.

## 11. À fournir par le propriétaire

- Le nom de domaine.
- Les informations des mentions légales et un email de contact.
- La relecture des guides et des encarts de droit, après publication.
- La création du compte d'hébergement, au chantier 3.
- La création du compte AdSense et la demande de validation, faites par lui-même.
