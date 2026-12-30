const rules={
 INVALID_CAMPAIGN:['technical','Validate campaign input'],
 INVALID_SCOPE_ID:['configuration','Review scenario scope'],
 ORPHAN_RESULT:['data','Reconcile scenario references'],
 DUPLICATE_RESULT:['data','Inspect duplicate execution records'],
 INVALID_RESULT:['technical','Validate executor output'],
 INVALID_STATUS:['technical','Validate status mapping'],
 UNSUPPORTED_PASS:['technical','Reproduce and inspect assertion evidence'],
 MISSING_RESULT:['undetermined','Inspect execution logs and scope'],
 TEST_INCOMPLETE:['undetermined','Inspect blockers and execution environment'],
 TEST_FAILED:['undetermined','Reproduce failure and compare independent business reference']
};
export function diagnoseAnomaly(anomaly){
 if(!anomaly||typeof anomaly.code!=='string')throw new Error('Anomaly code required');
 const [category,nextAction]=Object.hasOwn(rules,anomaly.code)?rules[anomaly.code]:['undetermined','Collect evidence and investigate'];
 return {...anomaly,diagnosis:{category,nextAction,confirmed:false,rootCause:null,automaticFixAllowed:false}};
}
export function diagnoseReport(report){
 if(!report||!Array.isArray(report.anomalies))throw new Error('Invalid report');
 return {...report,anomalies:report.anomalies.map(diagnoseAnomaly)};
}
