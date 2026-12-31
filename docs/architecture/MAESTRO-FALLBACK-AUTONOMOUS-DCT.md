# DCT — Maestro : bascule autonome (#29)
Date : 2026-12-31. Branche fix/29-blocker-fallback. Statut : prototype intégré, non qualifié pour production.
## Architecture
Le host compose le déclencheur périodique, le scheduler, le runtime SQLite de temporisation et le service authentifié. Les identifiants d'accès sont fournis par le host par périmètre et ne sont pas persistés dans le journal. Le service vérifie le périmètre tenant/projet/run. La sélection privilégie la dernière tentative la plus ancienne ; les suspensions et délais persistants sont respectés. Un verrou global SQLite exclut les cycles concurrents partageant la même base. Une erreur incertaine conserve le verrou.
## Récupération
Le service exige une autorisation globale, un fournisseur de preuve attestant l'arrêt de l'ancienne instance et la réconciliation des travaux, puis revérifie l'identité. La libération conditionnelle et l'audit sont atomiques. Aucun délai d'expiration automatique. Le fournisseur de preuve et l'identité globale sont injectés, pas encore intégrés à un système réel.
## Preuves CI
- 53028155762 et 53028155857 : succès, panne du fournisseur d'habilitation et bascule simulée.
- 53028526963 : succès, rotation persistante.
- 53028812896 et 53028812877 : succès, deux runtimes SQLite et conservation du verrou.
- 53029997176 : succès, récupération avec fournisseurs simulés. Seconde campagne 53029997225 encore en cours lors de la consultation.
## Réserves
Pas de démarrage réel, identité de service réelle, agents externes ni vérificateur de preuve opérationnel. Pas de garantie distribuée multi-hôte. Les refus d'autorisation sans tentative peuvent affamer les projets au-delà de maxScopes ; une stratégie de pagination/rotation est requise. Les contrôles d'autorisation injectés ne sont pas atomiques avec les effets externes. Prévoir qualification multiprocessus, reprise après arrêt brutal, intégrité des journaux, supervision, intégration Sentinelle indépendante et synchronisation du registre BA. Ne pas fermer #29 ni fusionner ou déployer sur ces seules preuves.

## Refactoring de pagination — 31/12/2026
Le curseur numérique et le tri par dernière tentative ont provoqué une régression (CI 53031055020). Remplacement par un ancrage canonique tenant/projet/run, ordre naturel avec départage lexical, reprise au successeur même si le projet a disparu. Le runtime utilise SQLite sous verrou exclusif. L'ancien stockage numérique n'est plus créé ni exposé ; les anciennes tables ne sont pas supprimées. Les historiques restent inchangés. La première migration repart sans ancre.
Preuves : CI 53032157774 succès (mutation du portefeuille), 53032239511 succès (validation mutualisée), 53032318833 succès (algorithme unifié). Le nettoyage final b2075d88 reste soumis à qualification. La réserve de pagination initiale est traitée au niveau prototype ; les changements continus de portefeuille et les garanties multi-hôte restent hors qualification. Aucun IQC global recalculé sans audit complet.


## Durcissement de la récupération — #29
La récupération valide les identifiants de demande après authentification et avant toute sollicitation du fournisseur de preuve ; le condensat validé est capturé avant la revérification asynchrone d'autorisation, afin de ne pas auditer une valeur mutable non validée. Aucun relâchement du verrou sur demande invalide. Correctif 3647337da99772e1ec3decf0e49640f3d5d409c9 ; tests 804ebb4564d99995a7ae99a6644ad47474bef5e1. Résultat local : 16/16 tests ciblés, dont deux nouveaux (échecs reproduits avant correctif). Le sous-processus de test, la persistance SQLite et la reprise après réconciliation synthétique sont testés ; fournisseur d'identité et preuve opérationnels, CI globale et qualification indépendante restent à confirmer. GO technique local ; NO-GO exploitation/clôture.


## Service opérateur de récupération local — #29
Nouveau composant `openFallbackRecoveryOperator` : composition SQLite de confiance, inspection du verrou global et lecture d'un reçu durable sur compétence globale distincte `fallback:inspect-global-cycle` ; revalidation du principal avant restitution, récupération par `fallback:recover-global-cycle`, fermeture interdite pendant une opération. Le reçu expose seulement au host autorisé owner, condensat, acteur, heure. Aucun endpoint HTTP ni droit projet étendu ; aucune preuve acceptée d'un navigateur. Commits ca076b8b008e1da7cb31a4e17f6df10f364bd949, 166bbc15805c3b83997394f94899e550ee32ecfd et f4790e51fc336956a3e2327266af0298e064a9e9. Résultat local : 18/18 tests ciblés Node 24.24.0, dont deux nouveaux : récupération/consultation SQLite après réouverture et révocation entre lecture et restitution. Fournisseurs d'identité/preuve injectés, pas de raccordement à un environnement réel ni qualification indépendante. CI globale non vérifiée à cette étape. GO local, NO-GO exploitation/clôture.
