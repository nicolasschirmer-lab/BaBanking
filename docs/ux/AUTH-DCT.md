# DCT — Authentification mutualisée CITADEL
Statut : proposition technique P0, non implémentée. Référence #58.
## Architecture
Angular responsive : connexion, inscription, MFA, récupération. BFF serveur OIDC Authorization Code + PKCE, cookies Secure HttpOnly SameSite, protection CSRF, validation issuer/audience/state/nonce. CITADEL délègue les secrets à un fournisseur d'identité éprouvé ; aucun stockage navigateur de secrets. Autorisations serveur et isolation tenant, refus par défaut. Inscription nom/prénom/email/mobile conditionnel, email vérifié, invitation ou rattachement tenant autorisé. Aucun privilège automatique.
## MFA
TOTP privilégié ; email et SMS de moindre assurance selon politique. Administrateurs : MFA forte. Codes uniques, expiration, limitation et anti-rejeu. Récupération MFA distincte. Fournisseurs et coûts soumis au sponsor.
## Mot de passe oublié
Réponse générique, lien HTTPS aléatoire à usage unique, empreinte du jeton côté serveur, expiration proposée 15 minutes, limitation des demandes, validation du nouveau mot de passe, révocation des sessions, notification sans secret. MFA inchangée.
## Backlog
AUTH01 contrat OIDC/BFF ; AUTH02 inscription ; AUTH03 connexion ; AUTH04 MFA ; AUTH05 récupération ; AUTH06 sessions/RBAC ; AUTH07 responsive/accessibilité ; AUTH08 qualification indépendante. Tous NOT_IMPLEMENTED.
## Qualification
Tests négatifs : compte inconnu, jeton expiré/rejoué, brute force, CSRF, session révoquée, accès intertenant, élévation de privilèges, récupération sans contournement MFA. Tests smartphone/tablette/ordinateur. Migration explicite des données historiques, aucune attribution automatique. Journaux sans secrets ni données personnelles inutiles.
## Gates
Contrat CITADEL, fournisseur identité, canaux de notification, RGPD, coûts et tests à vérifier. NO_GO. Aucun déploiement, fusion ou engagement financier.
