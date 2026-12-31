# ADR — Identité OIDC et MFA Maestro

Statut: proposition Tech Lead, fournisseur non choisi. TECH-MAE-003/004/006.

Existant: maestro-identity.js délègue verifyIdentity, vérifie issuer/subject et utilisateur actif; maestro-security-runtime.js injecte ce vérificateur et utilise les registres locaux. Aucun fournisseur réel ni MFA démontré.

Cible: Authorization Code + PKCE S256, state et nonce uniques à usage unique, callback serveur HTTPS, fournisseur OIDC configuré par allowlist statique. Validation cryptographique par bibliothèque OIDC maintenue: signature, algorithme autorisé, issuer exact, audience, azp si applicable, exp/iat/nbf, nonce. JWKS via URL configurée, jamais issue du jeton. Refuser toute preuve MFA absente ou non conforme au contrat du fournisseur (acr/amr documentés, pas de déduction générique). Ne pas accepter un access token comme ID token. Aucun secret ni jeton dans les logs.

Session cible: identifiant opaque, rotation à connexion, expiration et révocation, cookie Secure HttpOnly SameSite adapté au flux, protection CSRF des mutations; transition explicite depuis bearer actuel, pas de stockage navigateur persistant. Autorisations serveur à chaque opération, tenant et projet issus des habilitations internes, jamais de confiance dans les claims de rôle non mappés. Refus par défaut.

Tests obligatoires: signature invalide, issuer/audience erronés, expiration, nonce/state rejoués, MFA absent, utilisateur désactivé, tenant étranger, révocation, rotation, CSRF, panne IdP, absence de fuite de secrets. Qualification avec IdP de test puis Sentinelle indépendante. Aucun coût ni déploiement sans autorisation. Choix IdP et contrat MFA restent ouverts; pas de prétention à une authentification réelle.
