# UX-07 — Design system transverse
Parent #46, politique Angular #22. Proposition Tech Lead : commencer dans BABA, extraire bibliothèque Angular versionnée après validation sur second consommateur; pas de nouveau dépôt imposé.
## Tokens
Dark: background #101827, surface #1e293b, text #f8fafc, muted #94a3b8, action #2563eb, focus #93c5fd. Light: background #f1f5f9, surface #ffffff, text #0f172a, muted #475569, action #1d4ed8, focus #1d4ed8. Espacement 4/8/12/16/24/32px, rayons 8/12/16px, police système, cibles 44px. États succès/alerte/erreur avec texte et icône, jamais couleur seule. Contrastes WCAG AA à mesurer.
## Composants Angular
AppShell, BottomNav, PageHeader, ActionCard, FormField, StatusMessage, EmptyState, ConfirmDialog, DataTable, MetricCard, ProjectPicker. API typée, contenu accessible, focus restauré, clavier, aria-live pour messages, reduced motion. Composants sans logique bancaire ni autorisation métier. Angular CDK si compatible et validé; pas de dépendance payante.
## Personnalisation
Thème clair/sombre/système, logo et accents client bornés P1, validation contraste, aucune injection CSS/HTML arbitraire, aucun contournement Citadel. Mobile 360/390/412px, tablette et desktop. Navigation basse mobile, latérale desktop. Tokens CSS et composants standalone; versionnement semver, changelog, tests visuels et a11y.
## Livraison
DS01 tokens; DS02 shell/navigation; DS03 formulaires/messages; DS04 cartes/tableaux; DS05 thèmes; DS06 documentation et tests; DS07 second consommateur et extraction. Critères: contraste AA, focus, clavier Android, cibles 44px, pas de débordement page, lecteurs écran, parité thèmes, isolation personnalisation, aucun changement moteur. Tous NOT_RUN. Aucun code Angular ni déploiement dans ce commit. NO_GO.