# DCT SHOWCASE — SHW02
## Architecture cible
Compilation Angular indépendante dans le dépôt existant du site professionnel, sans nouveau dépôt. Répertoire showcase autonome, routes publiques facultatives. Composants graphiques et tokens explicitement autorisés uniquement; aucun import des moteurs privés ni accès aux API internes. Fixtures fictives locales et fonctions de démonstration autonomes. Aucun compte, stockage de données personnelles, télémétrie de démonstration ou appel IA externe.
## Frontière de publication
Le site public ne reçoit que les artefacts compilés autorisés. Aucun secret, fichier de configuration privé, source map de production, historique privé ou asset client. La séparation du build ne rend pas confidentiel le code déjà présent dans un dépôt public : vérifier visibilité et historique avant publication. Les algorithmes distribués au navigateur sont inspectables; ne publier que les exemples destinés à être publics.
## Contrôles bloquants
1. Inventaire des dépendances directes et transitives, allowlist revue; interdiction des imports et liens symboliques vers modules privés.
2. Inspection du répertoire final, bundles, assets et sourcemaps; scan secrets et chaînes d'endpoints internes; contrôle des licences.
3. Tests navigateur des trois parcours avec capture réseau : aucune requête privée ni transfert de données de démonstration. Tester navigation directe et erreurs.
4. CSP adaptée à l'hébergement, scripts et connexions limités au strict nécessaire; vérifier les en-têtes réellement servis, ne pas supposer leur disponibilité.
5. Vérifier responsive, clavier, reset et données fictives; preuves liées au commit et au digest de build.
## Qualification
Éclaireur exécute la recette; Sentinelle vérifie indépendamment les preuves et prononce GO/NO_GO. Échec ou preuve absente bloque la publication. Autorisation sponsor distincte. Aucun engagement financier.
## Statut
Architecture proposée par le Tech Lead, inventaire réel des sources et capacités de l'hébergeur à vérifier. Aucun build, test ou déploiement exécuté par cette modification documentaire.