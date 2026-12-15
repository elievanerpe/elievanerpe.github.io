# Mettre Ma Boîte en ligne et activer la publicité

Ce guide suit l'ordre à respecter : d'abord le site en ligne, ensuite la demande AdSense, enfin la publicité.
Les comptes sont à ton nom : c'est toi qui les crées, avec ton propre mot de passe.

## 1. Le nom de domaine

Le domaine `maboite-game.fr` a été acheté chez Ionos le 15 décembre 2026. Il se renouvelle tout seul chaque année : pour l'arrêter, il faut le résilier chez Ionos avant la date de renouvellement.

## 2. L'hébergement

Le site est hébergé gratuitement par GitHub Pages, depuis le dépôt `elievanerpe/elievanerpe.github.io`. Chaque envoi sur la branche `main` reconstruit et republie le site tout seul (fichier `.github/workflows/deploy.yml`). L'adresse du site vient de `reglages.mjs`.

## 3. Le branchement du domaine

Dans la zone DNS de `maboite-game.fr` chez Ionos (**Domaines & SSL** → le domaine → **DNS**) :

| Type | Nom | Valeur |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | elievanerpe.github.io |

Les lignes A, AAAA et CNAME mises par Ionos par défaut sur `@` et `www` doivent être supprimées.

Puis, sur GitHub, dans le dépôt : **Settings** → **Pages** → **Custom domain**, taper `maboite-game.fr`, **Save**, et une fois le certificat prêt, cocher **Enforce HTTPS**. L'ancienne adresse `elievanerpe.github.io` renvoie alors vers le domaine.

Documentation officielle : <https://docs.github.com/fr/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site>

## 4. Compléter les pages légales

Avant de demander AdSense, remplace tous les « À COMPLÉTER » du site :

- `src/pages/mentions-legales.astro` : ton nom, ton adresse, ton téléphone, ton email, le directeur de la publication, et l'hébergeur (GitHub : raison sociale, adresse et téléphone, à reprendre des conditions d'utilisation de GitHub).
- `src/pages/contact.astro` : ton email de contact.
- `src/pages/confidentialite.astro` : ton nom, ton email, l'hébergeur et la durée de conservation de ses journaux.

Le site se republie tout seul après l'envoi sur GitHub (étape 2).

## 5. Déclarer le site à Google (Search Console)

Google ne trouve pas un site tout neuf tout seul, et AdSense le refuse s'il ne peut pas le visiter. La Search Console (gratuite) dit à Google que le site existe et montre comment il le voit.

1. Va sur search.google.com/search-console avec ton compte Google, puis **Ajouter une propriété** → **Domaine**, et tape ton nom de domaine sans `https://`.
2. Google te donne un enregistrement **TXT** à ajouter dans la gestion DNS de ton domaine (chez Ionos). Ajoute-le, puis clique sur **Valider**. La validation peut prendre quelques heures.
3. Dans **Sitemaps**, envoie l'adresse `sitemap-index.xml` (`https://maboite-game.fr/sitemap-index.xml`). Le site la fabrique tout seul à chaque construction.
4. Dans **Inspection de l'URL**, colle l'adresse de l'accueil puis clique sur **Demander une indexation**. Fais de même pour la page des guides.
5. Reviens une semaine plus tard dans **Pages** : la plupart des pages doivent être indexées. S'il y a des erreurs, envoie-moi une capture.

Documentation officielle : <https://support.google.com/webmasters/answer/9008080?hl=fr>

## 6. Demander AdSense

1. Crée ton compte sur adsense.google.com avec l'adresse de ton site.
2. Google affiche ton identifiant éditeur, de la forme `ca-pub-` suivi de 16 chiffres.
3. Ouvre `reglages.mjs` et colle-le à la place de `''` :

   ```js
   const ADSENSE = 'ca-pub-1234567890123456';
   ```

4. Reconstruis et republie le site. Le code AdSense s'ajoute alors **uniquement** à l'accueil et aux guides, jamais à la page du jeu. Le fichier `ads.txt` se remplit tout seul, et les pages Confidentialité et Cookies décrivent la publicité.
5. Dans AdSense, demande la vérification du site. La réponse de Google peut prendre de quelques jours à quelques semaines.

## 7. Régler le consentement et les annonces dans AdSense

- **Confidentialité et messages** → **Messages relatifs aux réglementations européennes** : crée et publie le message. C'est la bannière de consentement certifiée exigée par Google en Europe. AdSense ajoute de lui-même le lien qui permet aux visiteurs de changer d'avis.
- **Annonces** → active les **annonces automatiques** pour le site. Elles ne s'affichent que là où le code est présent, donc jamais pendant une partie.

Aides officielles :
- Exigences de consentement en Europe : <https://support.google.com/adsense/answer/13554116?hl=fr>
- Message relatif aux réglementations européennes : <https://support.google.com/adsense/answer/10960768?hl=fr>
- Fichier ads.txt : <https://support.google.com/adsense/answer/12171612?hl=fr>
