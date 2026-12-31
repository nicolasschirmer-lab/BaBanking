// Fixed public-source catalogue. No user-supplied URLs in the CLI.
// These are watch targets, not a complete or legally authoritative corpus.
export const SOURCES = Object.freeze([
  {id:'BDF-USURE',title:'Banque de France — publications des taux d’usure',url:'https://www.banque-france.fr/fr/publications-et-statistiques/statistiques/taux-et-cours/taux-d-usure',nature:'OFFICIAL_PARAMETERS_INDEX',applications:['Credit Expert','BA Banking Assistant'],freshHours:48},
  {id:'ACPR-ACTUS',title:'ACPR — actualités et publications',url:'https://acpr.banque-france.fr/fr/actualites-publications',nature:'SUPERVISORY_NEWS_INDEX',applications:['Credit Expert','Bank Fees Control','BA Banking Assistant','Factor Optimizer'],freshHours:48},
  {id:'DILA-MAJ',title:'Légifrance — informations sur les mises à jour',url:'https://www.legifrance.gouv.fr/Bases-de-donnees/Mises-a-jour',nature:'LEGAL_DATABASE_INFORMATION',applications:['Credit Expert','Bank Fees Control','Cash Control','BA Banking Assistant','Factor Optimizer'],freshHours:48},
  {id:'DGCCRF-FRAIS',title:'DGCCRF — transparence et limites des frais bancaires',url:'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/frais-bancaires-transparence-tarifaire-et-limites-imposees',nature:'OFFICIAL_GUIDANCE',applications:['Bank Fees Control','Cash Control'],freshHours:48},
  {id:'DGFIP-FACTURES',title:'Ministère de l’Économie — facturation électronique',url:'https://www.economie.gouv.fr/tout-savoir-sur-la-facturation-electronique-pour-les-entreprises',nature:'OFFICIAL_GUIDANCE',applications:['Cash Control','Factor Optimizer','Invoice Compliance','BA Banking Assistant'],freshHours:48},
  {id:'LFI-API',title:'Légifrance — documentation Open data et API',url:'https://www.legifrance.gouv.fr/contenu/pied-de-page/open-data-et-api',nature:'CONNECTOR_INFORMATION',applications:['Regula'],freshHours:168}
].map(s=>Object.freeze({...s,applications:Object.freeze(s.applications)})));
export function selectSources(ids) {
  if (!ids?.length) return [...SOURCES];
  if(new Set(ids).size!==ids.length) throw new Error('Source sélectionnée plusieurs fois');
  return ids.map(id=>{const s=SOURCES.find(x=>x.id===id);if(!s)throw new Error('Source inconnue : '+id);return s;});
}
