# ADR-PQC-001 — Crypto-agilité et préparation post-quantique
Décision PO validée le 31/12/2026. Portée : portefeuille entier, priorité Maestro, Atlas, BA Assistant, agents et données sensibles. Socle mutualisé, bibliothèques maintenues, aucune cryptographie maison. OIDC/MFA, isolation, secrets et habilitations restent prioritaires. ML-KEM (FIPS 203), ML-DSA (FIPS 204), SLH-DSA (FIPS 205) à évaluer selon usages; hybridation via protocoles standardisés et compatibles, pas de composition improvisée. Vérifier les recommandations ANSSI/NIST actuelles avant choix de production; aucune certification revendiquée.
## Roadmap et DCT initial
- SEC-PQC-001 — Inventaire cryptographique (P1, sprint indicatif 1) : Inventorier algorithmes, clés, dépendances, flux et durée de confidentialité.
- SEC-PQC-002 — Architecture crypto-agile (P1, sprint indicatif 1) : Interfaces versionnées, politiques de migration, refus du downgrade.
- SEC-PQC-003 — Prototype TLS hybride (P1, sprint indicatif 2) : Interopérabilité et négociation hybride via bibliothèque maintenue.
- SEC-PQC-004 — Signature hybride des missions agents (P1, sprint indicatif 2) : Vérifier signatures, identité, rejeu, altération et révocation.
- SEC-PQC-005 — Gestion et rotation des clés (P1, sprint indicatif 1) : Coffre, séparation des usages, rotation et récupération testées.
- SEC-PQC-006 — Signature des mises à jour Atlas (P1, sprint indicatif 2) : Refuser paquet altéré, clé révoquée et retour de version non autorisé.
- SEC-PQC-007 — Qualification Sentinelle (P1, sprint indicatif 4) : Campagne indépendante, preuves et décision explicite.
- SEC-PQC-008 — Benchmark des performances (P2, sprint indicatif 4) : Mesurer latence, mémoire, taille et compatibilité.
- SEC-PQC-009 — Veille ANSSI et NIST via Regula (P2, sprint indicatif 1) : Sources officielles datées et suivi des changements.
- SEC-PQC-010 — Migration progressive du portefeuille (P2, sprint indicatif 5) : Pilote, compatibilité, retour arrière autorisé et critères de passage.
## Livrables attendus
Inventaire CBOM, analyse de risques, DCT détaillé, ADR de choix des bibliothèques, prototype TLS, politique de clés, contrats de signature, rapport benchmark, plan de migration et rollback, rapport indépendant Sentinelle, registre de veille Regula. Tests à écrire et exécuter : inventaire exhaustif, négociation et downgrade, signatures invalides, rejeu, rotation/révocation, isolation, compatibilité, charge, reprise et non-régression. Aucun test déclaré exécuté. Pas de dépense ni déploiement. Sprints indicatifs à réconcilier avec roadmap existante; priorité aux fondations P0.

## Extension sponsor 2027-01-01
P0 conception pour tous les services exposés et données sensibles. TLS 1.3 cible, hybride ECDHE/ML-KEM via stack standardisée après qualification; AES-256-GCM selon usage, nonces uniques. CITADEL porte politiques et adaptateurs interchangeables, sans dépendance runtime obligatoire. Contrôles locaux par service, accès direct équivalent à passerelle facultative. ATLAS suit maturité et risques, ARGOS surveillance, NEXUS dépendances blockchain, MERCURE contrôle financier. Aucun repli silencieux ni dépense sans accord explicite. Inventaire et non-applicabilité justifiée pour chaque projet. Voir DA-PQC-TARGET.md et DCT-PQC.md.
