# AUTH01 — DCT / ADR proposé : raccordement BABA à CITADEL et frontière HTTPS
Date 02/01/2027. Références métier : BaBanking #58 (AUTH01–08), #59 (appId stable), #43 (isolation multiclient). Base BA #65 : 363978447818c9db9a0075c29fefeb32458ba9b3. Base Citadelle #25 : 85c3c69b01da37682077a290a9045738dd2bd636. **CONCEPTION / NON_IMPLÉMENTÉ / NO_GO.** Aucune identité opérationnelle, aucun nom de domaine, message, certificat public, serveur, abonnement ou connexion externe provisionnés.

## Écart constaté sur les dépôts réels
- [API BA](https://github.com/nicolasschirmer-lab/BaBanking/blob/363978447818c9db9a0075c29fefeb32458ba9b3/portfolio_server/api.py) : GET loopback 127.0.0.1, bearer opaque préconfiguré dont l'empreinte lie un workspace et un client (« ba », « maestro », « atlas »), lecture seule, sans session utilisateur, OIDC, MFA ou TLS. Le token local n'est ni identité humaine ni preuve MFA. Ne pas exposer le port, ni élever ce credential en identité utilisateur.
- [CITADEL ADR-007](https://github.com/nicolasschirmer-lab/citadel/blob/85c3c69b01da37682077a290a9045738dd2bd636/docs/ADR-007.md) : vérification RS256, nonce unique, ACR approuvé, permissions côté serveur, sessions opaques et audit. [ADR-008](https://github.com/nicolasschirmer-lab/citadel/blob/85c3c69b01da37682077a290a9045738dd2bd636/docs/ADR-008.md) : adaptateur PostgreSQL, révocation, audit transactionnel. Candidats non fusionnés ; code flow PKCE, fournisseur OIDC réel, BFF et routes métier restent non réalisés.
- [Transport et SDK](https://github.com/nicolasschirmer-lab/citadel/blob/85c3c69b01da37682077a290a9045738dd2bd636/src/identity-introspection-http.ts) : introspection POST interne réservée à atlas/maestro, principal central spécifique. BA ne doit pas obtenir atlas:central ni réutiliser leurs identifiants. Le transport loopback ne suffit pas à une architecture distribuée.

## Décision de conception proposée (Tech Lead)
Réutiliser l'autorité d'identité Citadelle et sa persistance, pas de nouveau moteur JWT, mots de passe, MFA ni sessions distribuées côté BA. BFF serveur de confiance, futur frontend Angular conservant la politique cible. La migration des données localStorage existantes est une opération distincte, opt-in, contrôlée et auditée.

Flux cible :
1. Navigateur → HTTPS même origine → BFF. Le BFF lance authorization code OIDC avec PKCE S256, state et nonce transactionnels, une seule utilisation et durée bornée. Redirection enregistrée exactement, aucun redirect libre. Citadelle valide signature/issuer/audience/azp/exp/iat/nonce/auth_time et niveau ACR exigé selon fournisseur de confiance ; clés JWKS et rotation à qualifier.
2. Inscription AUTH02 : nom/prénom/email, mobile seulement si nécessaire au canal choisi, vérification et rattachement autorisés. Aucune attribution automatique de rôle privilégié ou association de données locales au compte. Fournisseur et canaux à sélectionner ; aucun envoi email/SMS ni engagement financier.
3. Session côté serveur, opaque, révocable, rotation après authentification/élévation et sélection tenant, TTL et inactivité bornées. Cookie hôte seul avec Secure, HttpOnly, SameSite adapté au flow (Lax pour callback GET si nécessaire), Path=/, aucun Domain ; pas de JWT, credential service ou session en stockage navigateur ni URL. CSRF sur tout changement d'état, Origin vérifié, aucune opération d'état par GET.
4. Appel serveur authentifié à Citadelle : nouvelle capacité dédiée BABA, séparée des clients Atlas/Maestro, audience appId stable à résoudre par #59, grant de lecture portefeuille distinct (nom proposé : baba:portfolio:read). Autorisation par tenant et workspace recalculée côté serveur sur chaque requête, à partir de la session/adhésion active et d'une table de correspondance explicite tenant/app/workspace. Jamais de confiance dans un tenant, rôle, ACR, propriétaire ou MFA venu d'un header/corps navigateur. En cas d'échec/panne/expiration/révocation/audit indisponible : refus, aucun cache de secours.
5. Le backend BA ne reçoit qu'un contexte vérifié via canal interne authentifié/isolé (adaptateur à réaliser après AUTH01), contrôle workspace et permission côté serveur. Les services existants à bearer local restent locaux et non exposés ; ne pas créer un super-token traversant les tenants ni un pont qui accepte un header libre. La sélection du mécanisme interne (introspection directe sur réseau privé avec TLS authentifié, ou passerelle BFF et liaison de délégation) est un ADR d'implémentation à qualifier.
6. Journal de décision : sujet opaque, tenant/app/workspace, action, résultat, raison normalisée, correlationId, horodatage. Jamais de token, OTP, secret, mot de passe, cookie, claims bruts ou données personnelles inutiles.

## Frontière TLS à qualifier
- HTTPS en entrée, certificat valide et hostname vérifié, TLS 1.2+ (1.3 préféré) avec réglages du reverse proxy éprouvé, ports et accès réseau minimaux.
- Terminaison TLS au proxy approuvé, liaison privée authenticable et chiffrée hors loopback ; port API BA non routable depuis internet. Aucun fallback HTTP contenant des credentials ; HSTS uniquement après validation du domaine et de la politique. Proxy nettoie les headers d'identité et forwarding non fiables ; confiance exclusivement aux proxies configurés.
- Certificats/clefs hors Git, rotation, expiration, possibilité de rollback applicatif sans réouverture non sécurisée. Aucun achat ni ouverture réseau avant accord sponsor. Ne pas écrire de proxy artisanal de production.
- Recette TLS synthétique locale éventuelle : certificat éphémère, vérification CA/nom et refus des connexions invalides. Elle ne qualifie ni CA publique, proxy réel, firewall, OIDC ni production.

## Contrat AUTH01 à valider avec Citadelle (proposition non runtime)
Demande via un canal authentifié exclusivement serveur ; contexte session opaque, application stable, opération et workspace souhaité sans valeur d'autorisation par eux-mêmes. Réponse serveur : version du contrat, subjectId opaque, appId canonique, tenantId vérifié, workspaceId mappé, permissions autorisées, assurance MFA validée par politique, sessionRevision, expiresAt. Données minimales ; refuser champ inconnu/format invalide/absence de grant/mapping, audience différente et identité incomplète. Les codes 401 (absence/expiration), 403 ou 404 non discriminant (inter-tenant/permission), 503 (dépendance indisponible) ne divulguent pas d'existence de ressource. Aucune décision basée sur le seul booléen mfaVerified fourni par un client.

## Plan d'exécution par dépendances
| PBI | Preuve de sortie |
| --- | --- |
| AUTH01-A (CITADEL) | client BA distinct, aucun privilège Atlas, grant app/tenant/workspace explicite, introspection versionnée et revue indépendante |
| AUTH01-B (Atlas/BA) | appId stable #59, mapping explicite des workspaces ; migration/retrait/collision/tenant switch qualifiés |
| AUTH01-C (Tech Lead) | BFF OIDC code/PKCE, state/nonce, JWKS/rotation, session/CSRF, IdP de recette approuvé |
| AUTH01-D (TLS) | proxy et réseau REC, certificat/nom, TLS obsolète refusé, aucune exposition du backend ; preuve Sentinelle |
| AUTH02–08 | inscription, connexion, MFA/récupération, RBAC, accès responsable, UI accessible et tests d'intégration/isolement ; revue sponsor pour coûts et décisions métier |
| AUTH-GATE | totalité des cas P0 pertinents en environnement réel REC, preuve immuable, aucun secret en clair, aucun contournement, aucun GO production implicite |

Le fichier voisin AUTH01-acceptance-matrix.json est un plan de test à exécuter, **pas** des tests passés. La dépendance Citadelle est actuellement bloquante ; la qualification DOM de BA #65 n'est pas une qualification d'identité.

## Références techniques (normes et pratiques)
- IETF RFC 9700, OAuth 2.0 Security Best Current Practice : https://www.rfc-editor.org/rfc/rfc9700.html
- OpenID Connect Core 1.0, ID Token validation : https://openid.net/specs/openid-connect-core-1_0.html
- OWASP Session Management Cheat Sheet : https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
