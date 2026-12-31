export const connectionRequired='Connectez-vous et sélectionnez un projet pour continuer.';
export const moduleMessages={
 tasks:{idle:'Actualisez les tâches pour consulter le projet.',loading:'Chargement des tâches…',success:'Tâches actualisées.',unavailable:'Les tâches sont momentanément indisponibles. Réessayez.'},
 anomalies:{idle:'Actualisez le registre pour consulter le projet.',loading:'Chargement des anomalies…',success:'Registre actualisé.',unavailable:'Registre momentanément indisponible. Réessayez.'},
 recovery:{idle:'',loading:'Diagnostic en cours…',success:'Diagnostic disponible.',unavailable:'Diagnostic indisponible. Réessayez.'}
} as const;
export function requestError(error:unknown,module:keyof typeof moduleMessages):string {
 const code=error instanceof Error?error.message:'';
 if(code==='FORBIDDEN')return 'Accès refusé. Vérifiez vos droits.';
 if(code==='INVALID_REQUEST')return connectionRequired;
 if(code==='SCOPE')return 'Réponse non conforme au contexte. Actualisez le projet.';
 return moduleMessages[module].unavailable;
}
