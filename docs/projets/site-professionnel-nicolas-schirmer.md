# Projet PRO-NS — Site professionnel Nicolas Schirmer

Date : 30/12/2026 • Version : 1.1-backlog • Qualification : **NON QUALIFIÉ** (publication et recette navigateur non réalisées).

Dépôt cible : https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro
URL Pages attendue : https://nicolasschirmer-lab.github.io/nicolas-schirmer-pro/

## Backlog et exigences

- **PBI-01 / EXG-01 — Profil et proposition de valeur** : En tant que recruteur ou visiteur, je veux profil et proposition de valeur afin d'évaluer le profil et les projets. Critère : Le recruteur identifie le rôle, la spécialisation et la zone géographique en moins de 10 secondes.
- **PBI-02 / EXG-02 — Parcours bancaire** : En tant que recruteur ou visiteur, je veux parcours bancaire afin d'évaluer le profil et les projets. Critère : Les sept expériences et trois certifications correspondent au CV de référence.
- **PBI-03 / EXG-03 — Portfolio BA Banking Assistant** : En tant que recruteur ou visiteur, je veux portfolio ba banking assistant afin d'évaluer le profil et les projets. Critère : Le projet et son état prototype sont présentés ; le lien pointe vers le dépôt vérifié.
- **PBI-04 / EXG-04 — Portfolio Copro Optimizer** : En tant que recruteur ou visiteur, je veux portfolio copro optimizer afin d'évaluer le profil et les projets. Critère : Le projet est décrit sans promesse de fonctionnalité non vérifiée ; contact opérationnel via LinkedIn.
- **PBI-05 / EXG-05 — Contact professionnel** : En tant que recruteur ou visiteur, je veux contact professionnel afin d'évaluer le profil et les projets. Critère : Accès au profil LinkedIn ; aucune coordonnée privée publiée.
- **PBI-06 / EXG-06 — Responsive et accessibilité** : En tant que recruteur ou visiteur, je veux responsive et accessibilité afin d'évaluer le profil et les projets. Critère : Navigation clavier, focus visible, contraste lisible, absence de débordement à 360 et 1280 px.
- **PBI-07 / EXG-07 — SEO et performance** : En tant que recruteur ou visiteur, je veux seo et performance afin d'évaluer le profil et les projets. Critère : Titre, description, langue française, canonical, HTML statique sans dépendance externe.
- **PBI-08 / EXG-08 — Publication GitHub Pages** : En tant que recruteur ou visiteur, je veux publication github pages afin d'évaluer le profil et les projets. Critère : index.html versionné sur main ; Pages main/root ; URL publique répond 200 et affiche le contenu attendu.
- **PBI-09 / EXG-09 — Qualification Sentinelle** : En tant que recruteur ou visiteur, je veux qualification sentinelle afin d'évaluer le profil et les projets. Critère : Traçabilité exigences/tests, aucune anomalie bloquante, recette exécutée non vide et réussite du smoke test public.

- **PBI-10 / EXG-10 — L'entreprise autrement (rubrique publique)** : En tant que visiteur ou recruteur, je veux découvrir une sélection de fables originales sur le monde du travail afin de comprendre l'état d'esprit de Nicolas Schirmer : recul, esprit critique constructif, pragmatisme et humour. Priorité : P2, après la vitrine de base. Statut : à réaliser.

### User stories et critères d'acceptation — PBI-10

- **US-10.1 — Accès à la rubrique** : rendre « L'entreprise autrement » accessible depuis la navigation publique, avec la signature « Observer les organisations, comprendre leurs mécanismes et sourire de leurs contradictions. » La rubrique reste secondaire par rapport au profil professionnel ; navigation clavier et mobile.
- **US-10.2 — Sélection éditoriale** : présenter des fables de Nicolas sur le management, la bureaucratie, l'agilité, les réunions et la Business Analysis. Sélection à valider avant publication ; humour subtil, critique des mécanismes plutôt que des personnes, aucun règlement de comptes, client identifiable ou information confidentielle. Ne publier que les textes autorisés pour cet usage.
- **US-10.3 — Passerelle littéraire** : identifier le recueil « Fables des vanités humaines » et prévoir un lien vers ARCANA uniquement quand sa destination publique est vérifiée. Ne pas inventer de lien ou de disponibilité commerciale.
- **US-10.4 — Séparation public / privé** : la rubrique ne doit contenir ni prompt privé de recherche d'emploi, ni objectifs salariaux, candidatures ou autres données du bureau numérique Atlas. Aucun accès privé dissimulé dans les fichiers publics.

## Recette et traçabilité

| Test | PBI | Contrôle | Résultat |
|---|---|---|---|
| TC-01 | PBI-01 | Contrôler H1 unique et présence du rôle | Réussi (statique) |
| TC-02 | PBI-02 | Vérifier employeurs et dates contre CV | Réussi (revue documentaire) |
| TC-03 | PBI-03 | Vérifier existence du dépôt BA Banking | Réussi (API dépôt) |
| TC-04 | PBI-04 | Vérifier présentation et cible contact | Réussi (statique) |
| TC-05 | PBI-05 | Contrôler absence téléphone et email ; URL LinkedIn CV | Réussi (revue source) |
| TC-06 | PBI-06 | Tester à 360 / 768 / 1280 px et au clavier | À exécuter |
| TC-07 | PBI-07 | Contrôler meta et ancres, identifiants uniques | Réussi (statique) |
| TC-08 | PBI-08 | Vérifier push et réponse HTTP du site | Bloqué |
| TC-09 | PBI-09 | Vérifier couverture, résultats, anomalies et décision | À exécuter |

| TC-10.1 | PBI-10 / US-10.1 | Vérifier navigation, titre, signature, clavier et mobile | À exécuter |
| TC-10.2 | PBI-10 / US-10.2 | Vérifier sélection éditoriale validée, attribution et absence d'informations confidentielles | À exécuter |
| TC-10.3 | PBI-10 / US-10.3 | Vérifier attribution au recueil et destination ARCANA si publiée | À exécuter |
| TC-10.4 | PBI-10 / US-10.4 | Contrôler absence des données privées dans le HTML, les ressources et le dépôt public | À exécuter |

## Anomalies / obstacles
- ANO-01 (bloquante, ouverte) : initialisation GitHub refusée (403 « Resource not accessible by integration »). Dépôt cible confirmé vide ; résolution : autorisation adéquate ou publication manuelle.
- ANO-02 (ouverte) : lien de démonstration Copro Optimizer non confirmé ; contact LinkedIn utilisé à la place.

## Sentinelle
Décision : non qualifié ; tests statiques et documentaires ne valent pas recette navigateur ni preuve de déploiement. Requalifier après correction, exécution de TC-06/08/09 et TC-10.1 à TC-10.4 pour le périmètre enrichi et vérification de toutes les références et anomalies. Aucun changement de code d'application BA requis.
