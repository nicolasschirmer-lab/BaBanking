# BA Banking Assistant — v0.2

Application web autonome (HTML/CSS/JavaScript), installable comme PWA sur Android et utilisable hors ligne après le premier chargement.

## Fonctionnalités
- Projets et tâches : création, suivi des statuts, échéances.
- Calculateur TAEG indicatif : crédit immobilier et crédit à la consommation, mensualité, taux effectif annuel, frais initiaux, assurance et coût total.
- Tableau d'amortissement : échéancier mensuel, intérêts, capital amorti, CRD, différé d'amortissement, assurance et export CSV.
- Affacturage : avance théorique, réserve/fonds de garantie, financement net, DSO et coût de financement indicatif.
- Exigences fonctionnelles, règles de gestion, critères d'acceptation, décisions et actions.
- Modèles : compte rendu d'atelier, spécification fonctionnelle, recette, règle de gestion et note de cadrage.
- Export/import JSON ; données stockées localement dans le navigateur.
- PWA et cache hors ligne.

## Démarrage local
Ouvrir `index.html` dans un navigateur. Les fonctions principales marchent sans serveur. Pour tester l'installation PWA et le mode hors ligne, servir le dossier via un serveur HTTP(S), par exemple l'extension VS Code Live Server ou GitHub Pages.

## Intégration GitHub
1. Créer un dépôt GitHub (ou ouvrir le dépôt de votre boîte à outils BA Banking).
2. Ajouter les fichiers du dossier à la racine du dépôt, ou dans un sous-dossier dédié.
3. Si vous l'intégrez dans un site existant, copier `index.html`, `styles.css`, `app.js`, `manifest.webmanifest` et `service-worker.js` dans le même répertoire. Ajouter un lien vers `index.html` depuis la page d'accueil.
4. Activer GitHub Pages dans **Settings → Pages**, branche `main`, dossier `/root` (ou le dossier choisi).
5. Ouvrir l'URL HTTPS fournie par GitHub Pages.

## Points de vigilance métier
Le TAEG fourni est une estimation basée sur un flux unique à l'origine et des échéances mensuelles constantes. Ce n'est pas un moteur de calcul réglementaire certifié. Les règles exactes d'inclusion des frais, dates de flux, périodicité, assurance obligatoire, différés, déblocages multiples, taux variables et arrondis doivent être validées avant tout usage contractuel. Les plafonds d'usure doivent être vérifiés séparément et à la date applicable.
Le tableau d'amortissement utilise un différé partiel avec paiement des intérêts pendant la période de différé. Les frais annexes ne sont pas inclus dans cet échéancier.
L'indicateur DSO est calculé par : créances moyennes / chiffre d'affaires annuel × 365. L'estimation d'affacturage ne remplace pas l'analyse des créances éligibles ni les clauses du contrat.

## Architecture
- `index.html` : structure et écrans.
- `styles.css` : interface responsive.
- `app.js` : logique métier, calculs et stockage local.
- `manifest.webmanifest` : métadonnées PWA.
- `service-worker.js` : cache offline.
