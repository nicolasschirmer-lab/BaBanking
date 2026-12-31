export function jsonReply(status,data){
 return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
export function readProjectId(url){
 const projects=url.searchParams.getAll('projectId');
 return projects.length===1&&projects[0].trim()&&projects[0].length<=256?projects[0]:null;
}

export function auditedReply(operation,onDenied){
 return (status,data)=>{
  if(status===401||status===403){try{Promise.resolve(onDenied({operation,status,reason:status===401?'UNAUTHENTICATED':'FORBIDDEN'})).catch(()=>{});}catch{ /* Denial remains effective. */ }}
  return jsonReply(status,data);
 };
}
