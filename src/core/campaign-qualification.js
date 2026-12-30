import {isDeepStrictEqual} from 'node:util';
// Pure qualification: explicit scope, no mutation, fail closed.
export function qualifyCampaign(scope, results) {
 const anomalies=[];
 const add=(code,id,severity='blocking')=>anomalies.push({code,id,severity});
 const validId=id=>typeof id==='string'&&id.trim().length>0;
 if(!Array.isArray(scope)||!scope.length||!Array.isArray(results)){
  add('INVALID_CAMPAIGN',null);
  return {qualified:false,passed:0,expected:0,anomalies};
 }
 const expected=new Set(), seen=new Set();let passed=0;
 for(const id of scope){
  if(!validId(id)||expected.has(id))add('INVALID_SCOPE_ID',id);
  else expected.add(id);
 }
 for(const row of results){
  if(!row||!validId(row.id)){add('INVALID_RESULT',null);continue;}
  const {id,status}=row;
  if(!expected.has(id)){add('ORPHAN_RESULT',id);continue;}
  if(seen.has(id)){add('DUPLICATE_RESULT',id);continue;}
  seen.add(id);
  if(!['passed','failed','blocked','pending'].includes(status)){add('INVALID_STATUS',id);continue;}
  if(status==='passed'){
   if(!Object.hasOwn(row,'expected')||!Object.hasOwn(row,'actual')||row.expected===undefined||row.actual===undefined||typeof row.matches!=='boolean'||!row.matches||!isDeepStrictEqual(row.expected,row.actual)){add('UNSUPPORTED_PASS',id);continue;}
   passed++;
  }else add(status==='failed'?'TEST_FAILED':'TEST_INCOMPLETE',id);
 }
 for(const id of expected)if(!seen.has(id))add('MISSING_RESULT',id);
 return {qualified:expected.size>0&&passed===expected.size&&anomalies.length===0,passed,expected:expected.size,anomalies};
}
