import {qualifyCampaign} from './campaign-qualification.js';
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
export function planRemediation(anomaly, confirmation){
 if(!anomaly||!nonempty(anomaly.id))throw new Error('Anomaly identity required');
 const valid=confirmation&&confirmation.anomalyId===anomaly.id&&confirmation.version===anomaly.version&&nonempty(anomaly.version)&&nonempty(confirmation.rootCause)&&nonempty(confirmation.reproductionRef)&&nonempty(confirmation.regressionTestId);
 return {anomalyId:anomaly.id,version:anomaly.version,status:valid?'ready_for_review':'investigation_required',rootCause:valid?confirmation.rootCause:null,regressionTestId:valid?confirmation.regressionTestId:null,reproductionRef:valid?confirmation.reproductionRef:null,automaticFixAllowed:false};
}
export function verifyRemediation(plan,{version,scope,results,fixRef}={}){
 if(!plan||plan.status!=='ready_for_review'||!nonempty(version)||version===plan.version||!nonempty(fixRef)||!Array.isArray(scope)||!scope.includes(plan.regressionTestId))return {status:'not_verified',capitalizable:false};
 const q=qualifyCampaign(scope,results);
 return {status:q.qualified?'tests_passed':'not_verified',capitalizable:false,qualification:q,fixRef,version};
}
