# Maestro — Cartographie API existante
| Route | Méthode | Entrée | Sortie |
|---|---|---|---|
| /api/maestro/login | POST | JSON assertion | session |
| /api/maestro/logout | POST | Bearer | {ok:true} |
| /api/maestro/dashboard | GET | Bearer, projectId | tableau de bord |
| /api/maestro/anomalies | GET | Bearer, projectId | tenantId, projectId, entries |
| /api/maestro/supervision | GET | Bearer, projectId | status, history, agents/telemetry optionnels |
| /api/maestro/supervision/start | POST | Bearer, projectId | scope, changed, status |
| /api/maestro/supervision/stop | POST | Bearer, projectId | scope, changed, status |

Erreurs JSON {error:string}, 400/401/403/404/405/500 selon route; login également 413/415. Cache no-store. projectId unique, non vide, maximum 256 caractères. Le tenant est dérivé de la session côté serveur. Les formats Bearer diffèrent selon les gestionnaires; ne pas les harmoniser sans qualification. Les routes anomalies et supervision dépendent de la configuration du serveur.
## Typage futur
DTO distincts par route, erreurs discriminées, validation runtime des réponses, client Angular sans logique d'autorisation de confiance, tests de contrat et non-régression. Les schémas détaillés des réponses et leur versionnement restent à établir. Aucun changement de comportement ni migration effective.
