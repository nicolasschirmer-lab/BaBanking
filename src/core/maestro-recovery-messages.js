const entries={
 TERMINAL:['Traitement terminé','Aucune relance nécessaire. Consultez le résultat final.'],
 READY_FOR_AUTHORIZED_STEP:['Traitement prêt','Vérifiez les habilitations avant de poursuivre.'],
 RECONCILE_WITH_AUTHORIZATION:['Preuve disponible','Rapprochez le reçu après contrôle des habilitations.'],
 MANUAL_UNKNOWN_OUTCOME:['Résultat non confirmé','Vérifiez les preuves auprès du responsable technique. Ne relancez pas la tâche.'],
 MANUAL_STALE_CLAIM:['Dossier modifié','Faites vérifier la version courante avant toute reprise.'],
 MANUAL_RECEIPT_MISMATCH:['Preuve incohérente','Demandez une vérification du reçu. Ne relancez pas la tâche.'],
 INVALID:['Diagnostic indisponible','Faites vérifier les données par Architecte.']
};
export function recoveryMessage(status){
 const [title,action]=Object.hasOwn(entries,status)?entries[status]:entries.INVALID;
 return Object.freeze({title,action});
}
