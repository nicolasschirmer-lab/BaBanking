# Convergence Angular — sécurité R86
Source: PR #65, candidat 363978447818c9db9a0075c29fefeb32458ba9b3. Qualification historique non transférable.
| Exigence | Transposition Angular | Preuve attendue |
|---|---|---|
| Editor DOM | interpolation et bindings, aucun HTML non fiable | charge utile HTML affichée littéralement; import/export inchangés |
| Finance UI | contrôles Angular typés, valeurs et labels échappés | tests formulaires, montants, base 360 si applicable |
| Toolbox résultat | tableaux et texte Angular, pas de parser HTML | tests PNS avec identifiants hostiles et résultats nominaux |
| Toolbox erreur | messages texte, aucune interprétation HTML | tests erreurs et charges utiles |
| Cache | inventaire des service workers historiques, isolation par application/version | test hors ligne et mise à jour sur navigateur réel; aucun effacement interapplication |
| CSV | neutralisation des formules et contrôle des montants | tests export PNS et ouverture contrôlée |
| Données | aucune donnée réelle dans les démonstrations; stockage local non assimilé à isolation tenant | tests de séparation après intégration Citadel |
Interdire bypassSecurityTrustHtml, innerHTML non fiable, eval et insertion HTML dynamique dans les nouveaux modules. Examiner les exceptions documentées, pas de remplacement mécanique des moteurs.
Les corrections historiques doivent être conservées lors de la convergence de leurs fichiers; aucune fusion automatique.
Contrôles: compilation stricte, suites historiques et nouvelles, Playwright, scan Architecte, qualification indépendante Sentinelle sur SHA exact. Authentification OIDC/MFA/TLS hors preuve R86; reste obligatoire avant production.
Statut: NOT_EXECUTED / NO_GO global. Aucun engagement financier, aucune fusion ni publication.
