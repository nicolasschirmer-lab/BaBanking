# Capitalisation recette

## QA-001 — incompatibilité système
Preuve : run 52831980702, Ubuntu 26.04 non supporté par Playwright 1.58.2. Correction : runner ubuntu-24.04. Validation en attente.

## QA-002 — succès à vide
Preuve : même run, npm test retourne 0 tests et un code succès. Correction : garde bloquante sur le nombre de tests. Validation en attente. Retrouver la suite de 10 tests montrée par le propriétaire et vérifier sa présence sur la branche principale.

Règles transversales : épingler les environnements compatibles, interdire les qualifications sans test exécuté, conserver les preuves, ne pas fusionner avant validation.

## QA-003 — YAML invalide
Run 52832152648 sans jobs. Correction : réécriture complète du workflow, jobs unit et browser indépendants. Validation : run 52832286524 exécuté.

## Validation du run 52832286524
QA-001 : corrigée, Chromium installé. 15/15 tests navigateur réussis en 8,8 s. QA-002 : garde validée, zéro test unitaire entraîne un échec. La suite unitaire reste à restaurer ou développer. Qualification globale refusée, aucune fusion.

## QA-004 — Découverte et imports des tests
Les 10 tests existaient à la racine, mais npm ciblait tests/*.test.js et les imports pointaient vers des dossiers src absents. Correction des chemins dans huit fichiers, sans supprimer de tests. Prévention : vérifier arborescence, résolution des imports et nombre de tests exécutés. Run 52833174251 : 10/10 unitaires, 15/15 navigateur, zéro échec. Périmètre : Chromium, trois tailles d'écran ; ne constitue pas une qualification exhaustive de tous les modules.

## Consolidation
PR 2 en conflit avec main (46 commits supplémentaires au diagnostic). Nouvelle branche issue de main, conservation des workflows existants, ajout de la garde de suite vide et de quatre scénarios complémentaires sur trois tailles. Qualification à confirmer.

## QA-005 — séparation frontend actif / modules non raccordés
L'entrée index.html charge app.js et editor.js, stockage ba-v2 (docs). Les modules store/dashboard/testing ont un autre contrat et leurs tests de rendu ne prouvent pas leur activation. Correction incrémentale : raccorder Sentinelle à la page réellement testée, préserver les données ba-v2 et éviter une migration globale non maîtrisée. Tests navigateur pilotage ajoutés.
## QA-006 — fuite visuelle lors du changement de projet
editor.js rechargeait le diagramme mais conservait le texte des spécifications, les champs sélectionnés et le mode de liaison. Réinitialisation de ces états lors du changement. Test E2E Banque A → Projet B → Banque A.
## QA-007 — garde de qualification
Backlog projet : refus des doublons locaux, références orphelines, cycles et collections invalides ; garde suite vide, preuve obligatoire pour un test réussi, qualification recalculée après changement. Aucun GO sur simple absence d'échec. La preuve reste déclarative et ne constitue pas un contrôle indépendant.

## QA-008 — clôture sans rejeu et preuve obsolète
Une anomalie doit passer Ouverte → À rejouer → Clôturée, avec correction non vide et résultat déclaré réussi postérieur à la correction. Un échec rouvre une anomalie clôturée ou à rejouer ; un échec/bloqué crée une anomalie automatique unique par exigence. Les campagnes restent historisées, mais deviennent obsolètes après changement de révision. Contrôles Node et navigateur ajoutés.

## QA-009 — rejeu partiel et qualification globale
Un rejeu ciblé exécute uniquement les identifiants explicitement sélectionnés. Il n'est jamais assimilé à une campagne Frottement complète. Un échec ciblé postérieur à une campagne complète réussie impose son rejeu intégral, même si le cas ciblé est ensuite réussi. L'orchestration refuse une preuve sans campagne liée ou de révision différente ; un changement concurrent bloque le résultat combiné. Tests Node et E2E ajoutés.
