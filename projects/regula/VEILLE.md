# REGULA 0.2 — Veille documentaire
Statut : prototype de collecte ; aucune règle juridique activée.

## Exécuter
Node 20+, accès HTTPS sortant aux domaines du catalogue, aucune dépendance externe.
- `npm test` : suite complète (26 tests noyau + 23 tests veille).
- `npm run watch` : effectuer une collecte séquentielle des six cibles.
- `npm run watch -- --source BDF-USURE --source DGCCRF-FRAIS` : collecter une sélection.
- `npm run watch -- --status` : état de fraîcheur sans requête réseau.
- `npm run watch -- --state /chemin/prive/regula.json` : persistance dans un fichier choisi.
Par défaut, le registre `.regula/watch-state.json` est privé et exclu de Git. Ne pas publier les corps collectés. Exit code 0 : sources sélectionnées à jour ; 2 : source en erreur, non collectée ou obsolète ; 1 : erreur d'exécution/intégrité/verrou. Un échec ne prouve pas l'absence de changement.

## Collecte et conservation
Le catalogue fixe `sources.mjs` définit six URL officielles, la nature de la source, un délai indicatif de fraîcheur et les produits potentiellement impactés. Les pages sont téléchargées sous forme d'octets HTTP décodés, plafonnés à 2 Mio. Les empreintes SHA-256 sont calculées sur ces octets, puis stockées avec le contenu en Base64, sans rendre l'archive publique. Les requêtes conditionnelles utilisent ETag et Last-Modified lorsqu'ils existent, avec un résultat 304 possible. Les redirections ne sont pas suivies. La période affichée vient de l'heure de collecte, pas de la date de publication du texte. La première observation constitue une référence initiale : aucune réforme n'en est inférée.

| Événement | Signification |
|---|---|
| BASELINE | première observation réussie, à examiner si nécessaire |
| CHANGED | octets différents du dernier succès ; candidat à analyser |
| UNCHANGED | même contenu observé |
| NOT_MODIFIED | réponse conditionnelle 304 appuyée sur une preuve antérieure |
| ERROR | collecte échouée, ancien succès conservé mais source en erreur |

Le moteur de veille est séparé du moteur d'évaluation. Un candidat comporte une référence au journal, aux deux empreintes et une liste d'applications à examiner ; dates de publication et d'effet restent nulles jusqu'à étude. Un changement graphique, un bandeau, une page intermédiaire servie en HTTP 200 ou une mise à jour éditoriale peuvent produire un candidat. Il ne faut pas assimiler le différentiel binaire à un différentiel juridique. Les changements de page ne sont pas exhaustifs : un site index peut ne pas référencer toute modification de norme.

## Sources et évolution
- BDF : https://www.banque-france.fr/fr/publications-et-statistiques/statistiques/taux-et-cours/taux-d-usure (index).
- ACPR : https://acpr.banque-france.fr/fr/actualites-publications (index).
- DILA : https://www.legifrance.gouv.fr/Bases-de-donnees/Mises-a-jour (information sur la consolidation, pas un flux exhaustif du Journal officiel).
- DGCCRF : https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/frais-bancaires-transparence-tarifaire-et-limites-imposees (fiche d'information).
- Économie : https://www.economie.gouv.fr/tout-savoir-sur-la-facturation-electronique-pour-les-entreprises (fiche d'information).
- API Légifrance : https://www.legifrance.gouv.fr/contenu/pied-de-page/open-data-et-api (documentation).
Le raccordement à l'API PISTE nécessite une inscription/application autorisée et acceptation des conditions applicables ; aucun identifiant n'est stocké ni requis pour ce prototype. Prévoir un adaptateur API séparé avec quotas et conservation des identifiants officiels. Les sources pédagogiques et index servent à orienter l'analyse, pas à établir seuls une règle opposable.

## Gouvernance et robustesse
Les données de veille ne sont pas des données clients. Persistance par fichier JSON atomique et verrou mono-écrivain ; vérification de l'empreinte et de la structure au chargement. Après arrêt brutal, vérifier qu'aucune collecte n'est active avant de retirer manuellement un verrou résiduel. Cette méthode convient au prototype, pas à un registre probant : pas de signature, d'identité authentifiée, d'horodatage certifié, de sauvegardes, de politique de rétention ou de preuve immuable face à un administrateur. Les snapshots sont conservés sans purge en V0.2 ; la capacité et la rétention sont à traiter avant automatisation. Une source qui redirige nécessite une nouvelle URL documentée et une migration explicite. Le paramètre de fraîcheur est un choix de conception indicatif, non une fréquence réglementaire garantie.
Données transportées sous test par responses synthétiques : aucune validation juridique et aucune activation de règle. Le contrôle direct a réussi pour quatre cibles ; deux URL Légifrance ont retourné HTTP 403. Deux requêtes conditionnelles ultérieures ont retourné HTTP 304. Voir [rapport de qualification V0.2](QUALIFICATION_V02.md). Une collecte robuste et exhaustive reste un jalon de préproduction.

## Prochain incrément
Adopter un flux structuré de publications (API Légifrance/flux officiels, selon accès) et un différentiel par identifiant de publication/version ; éviter les faux positifs de présentation. Ajouter la file de revue des candidats, la validation humaine, l'export BA Assistant et les événements orchestrés par Maestro. Configurer ensuite la fréquence de collecte et la surveillance des échecs en environnement autorisé.
