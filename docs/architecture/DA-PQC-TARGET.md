# Architecture cible PQC-READY v1.0
Cible approuvée, non déployée.
```mermaid
flowchart TD
 C[Clients externes] --> T[HTTPS TLS 1.3 hybride après qualification]
 T --> A[API autonomes versionnées]
 A --> I[Identité scopes tenant quotas anti-rejeu]
 I --> M[Moteurs métier modulaires]
 M --> K[Adaptateurs crypto interchangeables]
 K --> V[Fournisseur de clés compatible CITADEL]
 M --> D[Données chiffrées]
 CIT[CITADEL politiques] -.-> I
 CIT -.-> K
 M --> N[NEXUS connecteurs externes]
 A -. preuves .-> S[SENTINELLE]
 S --> AT[ATLAS risques]
 AR[ARGOS surveillance] --> AT
 R[REGULA normes] --> AT
 E[ÉCLAIREUR veille] --> AT
 H[ARCHITECTE conformité] --> AT
 AT --> BA[BA backlog]
 BA --> MA[MAESTRO migration]
 MA --> ME[MERCURE contrôle financier]
```
Passerelle facultative, mêmes contrôles en accès direct. Chaque service reste autonome avec fournisseur compatible. Monolithe modulaire par défaut, microservices justifiés. Frontières tenant/environnement et liens internes protégés. P0 inventaire et politique; P1 prototype; P2 qualification; P3 migration par vagues; P4 surveillance. Aucun rollback silencieux.

## Extension v1.1 — CITADEL Quantum Gateway
Passerelle autonome facultative, plan de contrôle séparé, TLS externe et interne, routage allowlist, politiques versionnées, quotas, anti-rejeu, protection downgrade et SSRF. Accès direct équivalent conservé. Architecture détaillée : https://github.com/nicolasschirmer-lab/citadel/blob/5c59af52fe2d17d2ca7d1bfcf486a01cdc9347fb/docs/architecture/DA-QUANTUM-GATEWAY.md
