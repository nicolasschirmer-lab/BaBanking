const messages=Object.freeze({
 LEGACY_ATTEMPT_UNVERIFIED:Object.freeze({title:'Historique d’exécution incomplet',description:'Maestro bloque la reprise pour éviter une double exécution.',action:'Faire vérifier les preuves d’exécution par Architecte.'}),
 SUBMISSION_UNCERTAIN:Object.freeze({title:'Soumission non confirmée',description:'La réception de la tâche par le service distant reste incertaine.',action:'Vérifier les preuves avant toute relance.'}),
 UNCLASSIFIED_ERROR:Object.freeze({title:'Incident technique à analyser',description:'La cause exacte n’a pas encore été identifiée.',action:'Consulter Architecte pour établir un diagnostic.'})
});
export function anomalyMessage(code){return Object.hasOwn(messages,code)?messages[code]:messages.UNCLASSIFIED_ERROR;}
