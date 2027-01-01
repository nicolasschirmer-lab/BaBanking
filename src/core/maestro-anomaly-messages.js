import {classifyMaestroError} from './maestro-error-policy.js';
const messages=Object.freeze({
 LEGACY_ATTEMPT_UNVERIFIED:Object.freeze({title:'Historique d’exécution incomplet',description:'Maestro bloque la reprise pour éviter une double exécution.',action:'Faire vérifier les preuves d’exécution par Architecte.'}),
 SUBMISSION_UNCERTAIN:Object.freeze({title:'Soumission non confirmée',description:'La réception de la tâche par le service distant reste incertaine.',action:'Vérifier les preuves avant toute relance.'}),
 UNCLASSIFIED_ERROR:Object.freeze({title:'Incident technique à analyser',description:'La cause exacte n’a pas encore été identifiée.',action:'Consulter Architecte pour établir un diagnostic.'})
});
const categories=Object.freeze({
 configuration:Object.freeze({title:'Configuration à vérifier',description:'Un paramètre ou un service nécessaire manque ou est invalide.',action:'Faire contrôler la configuration par Architecte.'}),
 security:Object.freeze({title:'Contrôle de sécurité non satisfait',description:'Maestro refuse une opération dont les garanties sont insuffisantes.',action:'Vérifier les habilitations et le périmètre autorisé.'}),
 evidence:Object.freeze({title:'Preuve d’exécution non exploitable',description:'Les éléments disponibles ne permettent pas de confirmer le résultat.',action:'Vérifier les preuves sans relancer la tâche.'}),
 external:Object.freeze({title:'Service distant indisponible ou incertain',description:'Le résultat de la communication distante ne peut pas être confirmé.',action:'Contrôler le service et rapprocher les preuves avant toute relance.'})
});
export function anomalyMessage(code){
 if(Object.hasOwn(messages,code))return messages[code];
 const {category}=classifyMaestroError(code);
 return Object.hasOwn(categories,category)?categories[category]:messages.UNCLASSIFIED_ERROR;
}
