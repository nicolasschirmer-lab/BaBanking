# TECH-IND-006 — correction de l'épingle des actions CI
01/01/2027. Branche corrective à partir du candidat BABA PR #37 (cdc124fea340cb77215323d973970d2683f01bcf), sans modifier son SHA ni la recette R84.
Le contrôle local Architecte a identifié 6 occurrences d'actions référencées par un tag majeur mutable dans les deux workflows BA. Le correctif conserve les versions majeures existantes et remplace les références par les commits résolus via l'API GitHub des dépôts officiels au 01/01/2027. Métadonnée de vérification GitHub vraie pour les quatre commits ; ceci ne constitue pas un audit de sécurité des actions.

| Action | SHA v5 résolu |
|---|---|
| actions/checkout | [fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09](https://github.com/actions/checkout/commit/fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09) |
| actions/setup-node | [a0853c24544627f65ddf259abe73b1d18a591444](https://github.com/actions/setup-node/commit/a0853c24544627f65ddf259abe73b1d18a591444) |
| actions/setup-python | [a26af69be951a213d495a4c3e4e4022e16d87065](https://github.com/actions/setup-python/commit/a26af69be951a213d495a4c3e4e4022e16d87065) |
| actions/upload-artifact | [330a01c490aca151604b8cf639adc76d48f6c5d4](https://github.com/actions/upload-artifact/commit/330a01c490aca151604b8cf639adc76d48f6c5d4) |

Les deux checkouts utilisent désormais persist-credentials:false. Permissions contents:read conservées. Aucune modification du code métier, registre, lockfile ou SBOM. La lecture YAML locale confirme les 6 références SHA complètes. Régression locale : 174/174 JS et 61/61 Python/SQLite.
Les contrôles CI réels, navigateur et SCA doivent être exécutés sur **ce nouveau SHA** ; le profil Sentinelle du candidat précédent ne doit pas être réutilisé sans nouvelle preuve et révision explicite. Aucun déclenchement CI intentionnel (skip ci), aucune fusion ni dépense. GO correctif local ; NO-GO exploitation.
