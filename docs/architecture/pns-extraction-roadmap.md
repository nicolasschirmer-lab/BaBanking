# Extraction progressive du moteur de rapprochement

Décision : BA Banking Assistant porte le premier usage PNS ; Mercure valide le second usage avant création d'un dépôt autonome.

## Frontières
- Le noyau de comparaison manipule des clés et valeurs canoniques, indépendamment des écrans.
- Les profils métier définissent les clés, types, règles de signes et références. Le profil PNS conserve adhérent, débiteur, devise et facture.
- Le lettrage financier reste distinct du frottement générique. Aucun rapprochement ambigu automatique.
- Adaptateurs CSV et Angular séparés du noyau ; API REST future et bibliothèque locale partageant les mêmes contrats versionnés.

## Jalons
1. Qualifier les tests PNS existants, compilation Angular et intégration au menu.
2. Figer les contrats et fixtures de non-régression PNS ; vérifier les affectations réellement comptabilisées avant tout usage réel.
3. Valider un profil Mercure sur données fictives factures/règlements/avoirs.
4. Extraire seulement après qualification des deux usages ; conserver un adaptateur compatible PNS et une stratégie de rollback.
5. API sécurisée Citadel : tenant issu de la session, autorisation serveur, quotas et audit sans données sensibles. Traitement local maintenu.

## Gouvernance
Architecte #8, Mercure #7, Sentinelle #25, BA Banking #67/#70. Atlas pilote la convergence. Aucun dépôt supplémentaire avant validation des deux usages, aucune fusion ni dépense sans autorisation applicable. Statut : conception, qualification non exécutée.
