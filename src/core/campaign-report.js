import {qualifyCampaign} from './campaign-qualification.js';
export function campaignReport({campaignId,version,scope,results}={}){
 if(typeof campaignId!=='string'||!campaignId.trim()||typeof version!=='string'||!version.trim())throw new Error('Campaign identity and version required');
 const qualification=qualifyCampaign(scope,results);
 const safe=v=>{try{return v===undefined?null:JSON.parse(JSON.stringify(v))}catch{return null}};
 const anomalies=qualification.anomalies.map((a,i)=>{
  const candidates=Array.isArray(results)?results.filter(r=>r&&r.id===a.id):[];
  const row=candidates.length===1?candidates[0]:null;
  return {id:campaignId+'-ANO-'+String(i+1).padStart(3,'0'),campaignId,version,scenarioId:typeof a.id==='string'?a.id:null,code:a.code,severity:a.severity,expected:safe(row?.expected),actual:safe(row?.actual),evidenceRefs:Array.isArray(row?.evidenceRefs)?row.evidenceRefs.filter(v=>typeof v==='string'&&v.trim()):[],status:'open',cause:null};
 });
 return {campaignId,version,qualified:qualification.qualified,passed:qualification.passed,expected:qualification.expected,anomalies};
}
