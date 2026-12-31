# Projet PRO-NS — Site professionnel Nicolas Schirmer

Date : 30/12/2026 • Version : V1 publique — code versionné • Qualification : **PARTIELLE / NON QUALIFIÉ GLOBAL** (Pages et recette navigateur à valider).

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

- **PBI-10 / EXG-10 — L'entreprise autrement (rubrique publique)** : En tant que visiteur ou recruteur, je veux découvrir une sélection de fables originales sur le monde du travail afin de comprendre l'état d'esprit de Nicolas Schirmer : recul, esprit critique constructif, pragmatisme et humour. Priorité : P2, après la vitrine de base. Statut : développé V2 en aperçu ; publication non effectuée.

### User stories et critères d'acceptation — PBI-10

- **US-10.1 — Accès à la rubrique** : rendre « L'entreprise autrement » accessible depuis la navigation publique, avec la signature « Observer les organisations, comprendre leurs mécanismes et sourire de leurs contradictions. » La rubrique reste secondaire par rapport au profil professionnel ; navigation clavier et mobile.
- **US-10.2 — Sélection éditoriale** : présenter des fables de Nicolas sur le management, la bureaucratie, l'agilité, les réunions et la Business Analysis. Sélection à valider avant publication ; humour subtil, critique des mécanismes plutôt que des personnes, aucun règlement de comptes, client identifiable ou information confidentielle. Ne publier que les textes autorisés pour cet usage.
- **US-10.3 — Passerelle littéraire** : identifier le recueil « Fables des vanités humaines » et prévoir un lien vers ARCANA uniquement quand sa destination publique est vérifiée. Ne pas inventer de lien ou de disponibilité commerciale.
- **US-10.4 — Séparation public / privé** : la rubrique ne doit contenir ni prompt privé de recherche d'emploi, ni objectifs salariaux, candidatures ou autres données du bureau numérique Atlas. Aucun accès privé dissimulé dans les fichiers publics.

### Incrément V2 — développements et évolutions

- **PBI-11 / EXG-11 — Navigation multipage** : Le visiteur accède à neuf pages, onglets actifs, menu mobile, liens statiques de repli, historique et continuité audio si navigation HTTP améliorée. Statut : V2 : développé, recette navigateur à faire.
- **PBI-12 / EXG-12 — Fable de la semaine** : Une seule fable mise en avant, rotation hebdomadaire déterministe à compter du 28/12/2026 parmi trois textes sélectionnés ; publication conditionnée à validation éditoriale. Statut : V2 : développé, recette et validation à faire.
- **PBI-13 / EXG-13 — Jazz facultatif** : Composition originale Blue Note for Atlas ; démarrage à la demande, bouton pause, volume discret, fichier MP3, lecture continue entre onglets en HTTP si possible. Statut : V2 : audio et lecteur intégrés ; écoute et recette à faire.
- **PBI-14 / EXG-14 — Philosophie du métier** : Présenter les cinq convictions de Nicolas telles que proposées, puis validées avant publication. Statut : V2 : développé, validation éditoriale à faire.
- **PBI-15 / EXG-15 — Études de cas et confidentialité** : Cas d’école explicitement fictifs, synthétiques, aucune donnée ou règle interne ; revue de confidentialité obligatoire avant publication. Statut : V2 : un cas d’école tarifaire, deux sujets à enrichir.
- **PBI-16 / EXG-16 — Laboratoire bancaire** : Deux simulateurs indicatifs testés : financement brut et DSO ; validation des bornes et aucun résultat pour paramètres invalides. Statut : V2 : implémenté et tests de calcul réussis ; recette UI à faire.
- **PBI-17 / EXG-17 — Atlas public — ambassadeur professionnel** : FAQ locale fondée sur le CV public, puis véritable IA côté serveur avec base validée, confidentialité, limitation de requêtes et test de résistance aux injections. Refuser données privées et non vérifiées. Statut : V2 : FAQ déterministe uniquement, IA réelle à développer.
- **PBI-18 / EXG-18 — Bureau numérique Atlas — espace privé** : Authentification serveur et stockage protégé ; aucune donnée de candidatures, prompt ou rémunération dans la vitrine publique ; accès non autorisé refusé réellement. Statut : V2 : espace non activé ; architecture sécurisée à concevoir.
- **PBI-19 / EXG-19 — Passerelle ARCANA** : Présenter la dimension auteur et l’univers littéraire, lien seulement après vérification de l’URL publique et sélection autorisée. Statut : V2 : présentation sans lien non vérifié ; destination à confirmer.

- **PBI-20 / EXG-20 — Référencement naturel Google (SEO)** : En tant que recruteur, je veux trouver le profil professionnel de Nicolas Schirmer via des recherches métiers pertinentes en français. Priorité P1 ; statut : planifié, dépend de la publication PBI-08. Étend PBI-07 (socle SEO).

### User stories et critères d'acceptation — PBI-20
- **US-20.1 — Sémantique métier** : titres, descriptions et contenus uniques et naturels ciblant Business Analyst crédit, consultant MOA bancaire, Business Analyst affacturage, administrateur fonctionnel IMX/CODIX, crédit immobilier, crédit corporate, reverse factoring, Paris/Île-de-France. Pas de bourrage de mots-clés ni de noms clients non validés.
- **US-20.2 — Pages indexables** : HTML directement lisible, une URL canonique publiquement accessible par page, H1 pertinent, liens internes descriptifs, sitemap.xml contenant uniquement les URLs publiques validées ; retirer la directive noindex des pages publiques au moment de la publication validée, la conserver sur le bureau non activé et les prévisualisations. Aucune donnée privée dans les fichiers publics ; noindex n'est pas une protection d'accès.
- **US-20.3 — Données structurées** : Person / ProfilePage et BreadcrumbList si appropriées, informations publiques vérifiées, cohérentes avec les contenus visibles, sans promesse de résultat enrichi.
- **US-20.4 — Google Search Console** : après disponibilité du site, créer/vérifier la propriété préfixe d'URL avec le propriétaire si nécessaire, soumettre le sitemap, inspecter l'URL d'accueil et les pages métiers, relever l'état réel d'exploration/indexation et les éventuelles erreurs ; l'indexation et le classement ne sont pas garantis.
- **US-20.5 — Visibilité continue** : prévoir suivi des impressions, clics et requêtes métier dans Search Console ; enrichissement éditorial régulier via études de cas, méthodes, chroniques BA et contenu pertinent. Lien depuis le profil LinkedIn avec accord du propriétaire.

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
| TC-08 | PBI-08 | Vérifier push et réponse HTTP du site | Push confirmé ; HTTP public à vérifier |
| TC-09 | PBI-09 | Vérifier couverture, résultats, anomalies et décision | À exécuter |

| TC-10.1 | PBI-10 / US-10.1 | Vérifier navigation, titre, signature, clavier et mobile | À exécuter |
| TC-10.2 | PBI-10 / US-10.2 | Vérifier sélection éditoriale validée, attribution et absence d'informations confidentielles | À exécuter |
| TC-10.3 | PBI-10 / US-10.3 | Vérifier attribution au recueil et destination ARCANA si publiée | À exécuter |
| TC-10.4 | PBI-10 / US-10.4 | Contrôler absence des données privées dans le HTML, les ressources et le dépôt public | À exécuter |

| TC-11 | PBI-11 | 9 pages, un H1 par page, ancres/ressources internes existantes ; navigation/historique/menu mobile en navigateur | Réussi (statique), navigateur à exécuter |
| TC-12 | PBI-12 | Cycle de rotation hebdomadaire à 0,1,2 puis 0 ; rendu une seule fable mise en avant | Réussi (4 assertions), navigateur à exécuter |
| TC-13 | PBI-13 | MP3 32,04 s, pas d’autoplay ; commande lecture/pause, continuité et écoute | Réussi (format et statique), écoute et navigateur à exécuter |
| TC-14 | PBI-14 | Cinq convictions présentes et validées pour publication | À valider |
| TC-15 | PBI-15 | Vérifier cas d’école et revue de confidentialité ; aucune donnée client réelle | Réussi (revue source), validation finale à faire |
| TC-16 | PBI-16 | Calculs de financement et DSO, bornes, valeurs invalides | Réussi (10 assertions JS) ; recette UI à faire |
| TC-17 | PBI-17 | FAQ IMX, refus salaire, repli question inconnue ; IA et sécurité serveur | Réussi (3 assertions FAQ), IA non implémentée |
| TC-18 | PBI-18 | Aucun secret, prompt, données privées ni fausse connexion ; auth serveur et refus accès non autorisé | Réussi (revue source), auth non implémentée |
| TC-19 | PBI-19 | Attribution ARCANA et URL vérifiée avant lien | Attribution intégrée ; URL à confirmer |

| TC-20.1 | PBI-20 / US-20.1 | Titres et descriptions uniques, contenu métier naturel et pertinent | À exécuter |
| TC-20.2 | PBI-20 / US-20.2 | URL canonique, sitemap public, HTTP 200, robots meta adaptée à chaque page, aucune donnée privée | À exécuter |
| TC-20.3 | PBI-20 / US-20.3 | Validation données structurées et cohérence avec contenu visible | À exécuter |
| TC-20.4 | PBI-20 / US-20.4 | Propriété Search Console vérifiée, sitemap soumis, inspection pages | Bloqué avant déploiement |
| TC-20.5 | PBI-20 / US-20.5 | Suivi impressions/clics/requêtes et contrôle de la cohérence éditoriale | À exécuter après indexation |

## Anomalies / obstacles
- ANO-01 (résolue) : initialisation GitHub désormais effectuée ; code présent sur main, preuve commit a545eeba9db7824a0c9f039b1b0c0b290e5efadf.
- ANO-02 (ouverte) : lien de démonstration Copro Optimizer non confirmé ; contact LinkedIn utilisé à la place.

- ANO-03 (partiellement résolue) : Chromium opérationnel en CI (4/4 tests navigateur) ; revue visuelle, clavier, contraste et audio encore à faire.
- ANO-04 (résolue pour lecture du dépôt) : fichiers et exécutions CI visibles via le connecteur. Réglages Pages non accessibles sans session administrateur.

## Sentinelle
Décision : **NON QUALIFIÉ**. V2 : neuf pages, dix-sept assertions JS réussies sur les calculs, rotation et FAQ, liens/ancres et ressources contrôlés ; MP3 original vérifié techniquement. Les tests statiques et unitaires ne valent pas une recette navigateur ni une preuve de déploiement. Requalifier après correction des obstacles, validation des textes, recette complète et contrôle de confidentialité. L'espace privé et l'IA conversationnelle restent hors périmètre de la V2 fonctionnelle, non implémentés. Aucun changement de code d'application BA requis.


## Requalification V1 — 31/12/2026
- Révision contrôlée : [a545eeb](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/commit/a545eeba9db7824a0c9f039b1b0c0b290e5efadf). Les neuf HTML, CSS, JS, MP3 et tests correspondent byte pour byte à l'archive V3 qualifiée (empreintes Git).
- 5/5 tests Node et 3/3 tests Python réexécutés avec succès. CI GitHub : [run 52881330386](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52881330386), résultat success sur cette révision.
- Correspondance des registres : PBI-01/02 → PRO-01 ; PBI-03/04 → PRO-03 ; PBI-05 → PRO-07 ; PBI-06/11/13 → PRO-08 ; PBI-07/20 → PRO-06/12 ; PBI-08 → PRO-09 ; PBI-09 → PRO-10/13 ; PBI-15 → PRO-02 ; PBI-16 → PRO-04 ; PBI-17 → PRO-05. Les PBI éditoriales et privées conservent leurs décisions et limites ci-dessus.
- Registre opérationnel : [BACKLOG.md](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/blob/main/BACKLOG.md), [issue #1](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/issues/1).
- ANO-05 : GitHub Pages à activer/vérifier ; la page des réglages renvoie HTTP 404 dans une session non connectée. ANO-03 demeure ouverte (Chromium local incomplet).
- Sentinelle : qualification partielle seulement, aucun verdict global avant recette navigateur, contact confirmé et smoke test public. Ce suivi documentaire est versionné dans le dépôt BA Banking Assistant ; il ne constitue pas un import de données dans l'interface applicative.


### Incrément recette navigateur — 31/12/2026
- TC-06, TC-11, TC-13 (absence d’autoplay), TC-16 et TC-17 : [suite Chromium](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/blob/main/tests/test_browser.py) ajoutée pour couvrir 9 pages à 360/768/1280 px, navigation mobile et historique, simulateurs et FAQ Atlas.
- Pipeline : [exécution 52883165903](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52883165903) sur d3ea670 ; tests Node (5/5) et Python (3/3) réussis ; installation Chromium échouée (Ubuntu 26.04 incompatible avec Playwright 1.51). Le correctif CI fixe Ubuntu 24.04 ; [relance 52883241532](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52883241532) sur aa71858 : **SUCCESS**, 4/4 tests navigateur exécutés et réussis (Atlas, calculs, navigation mobile/historique, 27 contrôles page/largeur). Total : 12/12 tests. Anomalie CI résolue. Reste notamment la revue clavier/contraste, lecture et continuité audio.
- ANO-05 : activation Pages toujours en attente d'une connexion administrateur. Les tests de CI restent indépendants de la publication.


### Incident Pages 404 — 31/12/2026 (ANO-05 / PRO-09 / PBI-08)
- **Bloquant / ouvert** : réponse HTTP 404 réellement observée sur l’URL publique (GitHub Pages : « There isn't a GitHub Pages site here. »). Le dépôt est public, branche main et index.html présents ; le workflow existant ne faisait que la qualification, aucune publication personnalisée. La source Pages n’est pas lisible via le connecteur ni la session navigateur non authentifiée ; sa configuration demeure à confirmer.
- **Correctif versionné** : [commit 4912624](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/commit/4912624fabf8983850692d0898ad99a63b12c95b) ; workflow de qualification suivi d’un job Pages sur main seulement, permissions minimales par job, artefact limité aux fichiers de la vitrine, comparaison du contenu public et du contenu de référence, échec bloquant si HTTP différent de 200 ou contenu différent. Lancement [52884748689](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52884748689) demandé par le push, résultat final à confirmer.
- TC-08 : **ÉCHEC en production** (404 initial) ; recontrôler l’accueil, les neuf fichiers HTML, deux fichiers SEO et trois ressources après publication. TC-06/11/13/16/17 : CI précédente verte, 12/12 tests (5 Node, 3 structure, 4 Chromium) ; revue clavier, contraste et audio non exhaustive. TC-09 : décision **NON QUALIFIÉ GLOBAL / NO GO PUBLICATION** tant que le déploiement et le smoke test public ne sont pas prouvés ; ne pas fermer ANO-05 sur le seul commit ni sur les tests locaux.
- Action restante si Pages non activé : Settings → Pages → Source → GitHub Actions (et non branche main/root pour ce nouveau workflow), puis relancer le workflow. L’activation de la source est une opération administrative distincte. Ce registre est versionné dans BA Banking Assistant ; aucun import dans son interface ni qualification automatique dans une instance Sentinelle n’est attesté.

#### Résultat du correctif CI/CD
- Run [52884748689](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52884748689) : qualification **12/12 OK**, publication **ÉCHEC** à configure-pages. [Journal](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52884748689/job/163722249255) : Get Pages site failed / Not Found. Les étapes de packaging, de déploiement et du smoke test sont ignorées ; Pages non activé ou configuration inaccessible. L’action attendue est Settings > Pages > Source : GitHub Actions, puis relance et tests réels.
- ANO-05 reste bloquante ; TC-08 = échec public ; TC-09 = NO GO. Documentation site mise à jour dans [5141d2b](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/commit/5141d2b3f1790279a138c081a57bc8ba1372ddfc). Aucune validation globale ni import UI revendiqué.


### Nouveau diagnostic — 31/12/2026
- Contrôle du dépôt via API authentifiée : public, droits admin/push/pull, branche main, index.html et .nojekyll présents, neuf HTML et trois ressources. Pas de correction du code nécessaire pour l’erreur 404 observée.
- Dernier run [52884960627](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52884960627), commit 5141d2b : qualification 12/12 OK (5 Node, 3 Python, 4 Chromium), publication échouée à configure-pages (`Get Pages site failed / Not Found`), étapes suivantes ignorées. Relance du job qualification acceptée via API ; résultat final de relance non encore attesté.
- Contrôle direct du navigateur : URL publique HTTP 404 (There isn't a GitHub Pages site here.) ; réglages `/settings/pages` HTTP 404 dans une session non connectée (Sign in visible). Le connecteur ne permet pas l'administration Pages. Activation de la source GitHub Actions par session propriétaire requise ; ne pas élargir les permissions ni modifier artificiellement la qualification.
- Sentinelle : ANO-05 / PRO-09 / PBI-08 = P1 ouverte, TC-08 = ÉCHEC, TC-09 = NO GO PUBLICATION. Prochaine preuve obligatoire : job de publication réussi, HTTP 200 et identité des 15 réponses attendues (racine + 9 HTML + 2 SEO + 3 ressources). Import dans l’interface BA non vérifié.

- Résultat de la relance (tentative 2 du run 52884960627) : [qualification](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52884960627/job/163724536684) 12/12 OK ; [publication](https://github.com/nicolasschirmer-lab/nicolas-schirmer-pro/actions/runs/52884960627/job/163724844127) en échec au même configure-pages. Aucun déploiement ni smoke test exécuté. Authentification propriétaire non finalisée ; ANO-05 ouverte, NO GO confirmé.
