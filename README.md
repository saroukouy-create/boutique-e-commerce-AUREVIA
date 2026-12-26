# AUREVIA — Boutique en ligne

Vitrine React/Vite avec API PHP, base MySQL et paiement hébergé par Stripe Checkout. Le site peut gérer les stocks et les commandes; le paiement reste volontairement désactivé tant que la configuration légale et commerciale n’est pas terminée.

## Prérequis

- Node.js compatible avec Vite 8 et npm
- PHP 8.2+ avec `curl`, `mbstring`, `pdo_mysql`
- MySQL/MariaDB
- Compte Stripe avec accès au mode test

## Démarrer en local

L’assistant de mise en service crée la configuration privée, prépare la base et exécute les contrôles :

```powershell
npm run setup:local
```

Il demande les paramètres MySQL et les secrets Stripe **dans le terminal** (les champs sensibles sont masqués), génère un jeton administrateur aléatoire, crée les tables et les lignes de stock initialisées à zéro, puis construit le site. Il n’active jamais le checkout ni les paiements live. Si MySQL n’est pas encore accessible :

```powershell
npm run setup:local -- -SkipDatabase
```

Le fichier `config.local.php` reste à la racine du projet, hors dossier public et exclu de Git. Pour afficher le jeton nécessaire à `/admin` uniquement dans ton terminal local :

```powershell
php -r '$config = require "config.local.php"; echo $config["admin_token"], PHP_EOL;'
```

Pour vérifier les dépendances, les tests et le build sans modifier la configuration ni la base :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup-local.ps1 -ValidateOnly
```

### Démarrage manuel

1. Installer les dépendances JavaScript :

   ```powershell
   npm install
   ```

2. Créer la configuration PHP privée à la racine du projet. Elle n’est pas publiée par Git :

   ```powershell
   Copy-Item public\api\config.example.php config.local.php
   ```

   Renseigner la base MySQL, les clés Stripe de test, une origine locale `http://localhost:5173`, les frais de livraison et un jeton administrateur aléatoire. `allow_http_localhost` ne doit être activé que pour un test local.

3. Créer une base et importer `public/api/schema.sql` dans MySQL/MariaDB.

4. Lancer les deux serveurs dans deux terminaux :

   ```powershell
   php -S 127.0.0.1:8001 -t public
   ```

   ```powershell
   npm run dev
   ```

   Vite transmet `/api` au serveur PHP. Pour recevoir les événements Stripe en local, utiliser Stripe CLI et configurer le `whsec_...` fourni par `stripe listen --forward-to http://localhost:8001/api/stripe-webhook.php`.

## Tests et build

```powershell
npm run lint
npm run test:php
npm run build
```

Le build exporte le catalogue courant de 192 produits dans `public/api/catalog.json`, puis Vite le copie dans `dist/api`. Les quatre anciennes fiches de démonstration non vérifiées ont été retirées. Les prix de commande sont recalculés côté serveur à partir de ce catalogue; le navigateur ne peut pas imposer un prix.

Chaque produit reçoit une illustration vectorielle originale distincte, stockée dans `public/images/products` et servie localement. Les visuels sont générés par référence au build, sans dépendance à un CDN ; ils illustrent la catégorie et ne remplacent pas les photos exactes des modèles.

Les photos produits téléchargées depuis les pages sources sont conservées dans `public/images/sources` et le manifeste `public/images/source-product-map.json` associe les correspondances exactes aux produits du catalogue. Les droits d’utilisation commerciale des visuels doivent être vérifiés auprès des marques ou fournisseurs avant mise en ligne.

Pour les références sans photo source vérifiée, le script `scripts/export-catalog.mjs` génère une illustration SVG locale originale, adaptée à la catégorie du produit et unique par référence.

## Gestion de la boutique

- `/admin` : saisir le jeton `admin_token` pour consulter les commandes et régler les stocks.
- Les stocks sont initialisés à zéro; renseigner les quantités disponibles avant d’activer les commandes. Une commande en attente réserve le stock jusqu’à expiration de la session Stripe.
- Les produits, prix, frais de livraison et modalités fiscales doivent être contrôlés avant la vente. Les montants catalogue sont envoyés à Stripe comme prix TTC (`inclusive`).
- L’e-mail de confirmation et les comptes clients ne sont pas inclus dans cette version.

## Déploiement Hostinger

1. Publier le contenu de `dist` dans le document root (`public_html`) et activer PHP 8.2+ avec `curl`, `mbstring` et `pdo_mysql`.
2. Créer la base MySQL dans hPanel, puis importer `api/schema.sql` depuis le build.
3. Déposer `config.local.php` **un niveau au-dessus de `public_html`**. Le fichier est exclu de Git et ne doit jamais contenir de clés dans le dépôt. Utiliser les clés Stripe de test d’abord.
4. Renseigner `store_url`, `allowed_origins`, `shipping_fee_cents`, `shipping_label`, `terms_url`, `privacy_url` et `admin_token`. Les URL de production doivent être en HTTPS.
5. Dans Stripe, activer les paiements carte/Klarna souhaités et configurer l’endpoint `https://votre-domaine/api/stripe-webhook.php` pour `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` et `checkout.session.expired`. Copier son secret `whsec_...` dans la configuration privée.
6. Vérifier `/admin`, saisir les stocks réels et tester un achat en mode test. Passer `checkout_enabled` à `true` uniquement après validation des CGV, mentions légales, politique de confidentialité, livraison, retours, taxes et compte Stripe.
7. Basculer vers les clés Stripe live seulement après les tests; ne pas pousser de secrets ni activer la vente réelle depuis un build incomplet.

Stripe Checkout propose les moyens de paiement dynamiquement : les cartes sont prévues; Apple Pay, Google Pay et Klarna apparaissent uniquement si le compte, le navigateur, le pays et la commande sont éligibles.
