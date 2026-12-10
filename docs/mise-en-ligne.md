# Mettre Ma Boîte en ligne et activer la publicité

Ce guide suit l'ordre à respecter : d'abord le site en ligne, ensuite la demande AdSense, enfin la publicité.
Les comptes sont à ton nom : c'est toi qui les crées, avec ton propre mot de passe.

## 1. Choisir et acheter un nom de domaine

- Choisis un nom court et facile à épeler, par exemple `ma-boite-jeu.fr` ou `maboite-jeu.com`.
- Achète-le chez un bureau d'enregistrement (registrar). Pour un `.com`, Cloudflare en vend aussi, ce qui simplifie l'étape 3. Pour un `.fr`, prends un registrar français accrédité par l'Afnic.
- Compte une dizaine d'euros par an selon l'extension.

## 2. Créer le compte d'hébergement et mettre le site en ligne

On utilise Cloudflare Pages, gratuit pour un site comme celui-ci.

1. Crée un compte sur cloudflare.com.
2. Sur ton ordinateur, dans le dossier `ma-boite`, ouvre `reglages.mjs` et remplace `https://ma-boite.example` par ton adresse, par exemple `https://www.ma-boite-jeu.fr`.
3. Construis le site :

   ```powershell
   npm run build
   ```

   Le site complet se trouve alors dans le dossier `dist` (moins de 100 fichiers).
4. Dans le tableau de bord Cloudflare : **Workers & Pages** → **Create application** → **Get started** à la ligne Pages → **Drag and drop your files**. Donne un nom au projet (par exemple `ma-boite`), glisse le dossier `dist`, puis **Deploy site**.
5. Le site répond tout de suite à une adresse provisoire `ma-boite.pages.dev`.

Pour publier une nouvelle version plus tard : `npm run build`, puis dans le projet Cloudflare, **Create new deployment** et glisse à nouveau `dist`.

Documentation officielle : <https://developers.cloudflare.com/pages/get-started/direct-upload/>

## 3. Brancher ton nom de domaine

Dans le projet Cloudflare Pages : **Custom domains** → **Set up a custom domain**, puis suis les instructions.

- Pour une adresse avec `www` (recommandé), Cloudflare te donne un enregistrement à ajouter chez ton registrar.
- Pour l'adresse sans `www`, le domaine doit être géré par Cloudflare (changement des serveurs de noms chez ton registrar).
- Ajoute le domaine dans Cloudflare **avant** de créer l'enregistrement chez ton registrar, sinon le site affiche une erreur 522.

Documentation officielle : <https://developers.cloudflare.com/pages/configuration/custom-domains/>

## 4. Compléter les pages légales

Avant de demander AdSense, remplace tous les « À COMPLÉTER » du site :

- `src/pages/mentions-legales.astro` : ton nom, ton adresse, ton téléphone, ton email, le directeur de la publication, et l'hébergeur (raison sociale, adresse et téléphone de Cloudflare, que tu trouves dans les conditions d'utilisation de Cloudflare).
- `src/pages/contact.astro` : ton email de contact.
- `src/pages/confidentialite.astro` : ton nom, ton email, l'hébergeur et la durée de conservation de ses journaux.

Puis reconstruis et republie le site (étape 2).

## 5. Déclarer le site à Google (Search Console)

Google ne trouve pas un site tout neuf tout seul, et AdSense le refuse s'il ne peut pas le visiter. La Search Console (gratuite) dit à Google que le site existe et montre comment il le voit.

1. Va sur search.google.com/search-console avec ton compte Google, puis **Ajouter une propriété** → **Domaine**, et tape ton nom de domaine sans `https://`.
2. Google te donne un enregistrement **TXT** à ajouter dans la gestion DNS de ton domaine (chez Cloudflare si ton domaine y est). Ajoute-le, puis clique sur **Valider**. La validation peut prendre quelques heures.
3. Dans **Sitemaps**, envoie l'adresse `sitemap-index.xml` (par exemple `https://www.ma-boite-jeu.fr/sitemap-index.xml`). Le site la fabrique tout seul à chaque construction.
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
