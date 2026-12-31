import {Regula} from './engine.mjs';
export const scope={jurisdiction:'DEMO',domain:'CREDIT',product:'TEST_LOAN',segment:'TEST_CLIENT',event:'SIGNATURE'};
export function fixture({approved=true,kind='DEMO'}={}) {
  const r=new Regula();
  r.addEvidence({id:'E1',kind,url:kind==='DEMO'?null:'https://www.banque-france.fr/',title:'Données de démonstration — aucune règle légale',publishedOn:'2026-01-01',observedOn:'2026-01-02',content:'FICTIF: limite de 100 unités, sans signification juridique.'});
  const data={id:'DEMO-LIMIT',version:1,scope,start:'2026-02-01',end:'2026-05-01',evidenceId:'E1',description:'Seuil fictif',applications:['Credit Expert','BA Banking Assistant'],condition:{field:'rate',unit:'TEST_UNIT',op:'LTE',limit:100},author:'analyst'};
  r.draft(data);
  const propose=(version=1)=>r.transition({id:data.id,version,to:'PROPOSED',actor:'analyst',role:'ANALYST',on:'2026-01-03',note:'Proposition fictive'});
  const qualify=(version=1)=>r.transition({id:data.id,version,to:'QUALIFIED',actor:'tester',role:'QA',on:'2026-01-04',note:'Test fictif',tests:[{id:'TEST-1',result:'PASS'}]});
  const approve=(version=1)=>r.transition({id:data.id,version,to:'APPROVED',actor:'reviewer',role:'LEGAL_REVIEWER',on:'2026-01-05',note:'Approbation fictive'});
  if(approved){propose();qualify();approve();}
  const evaluate=(overrides={})=>r.evaluate({id:data.id,scope,eventDate:'2026-02-01',knownOn:'2026-02-02',values:{rate:{value:100,unit:'TEST_UNIT'}},mode:'DEMO',...overrides});
  return {r,data,propose,qualify,approve,evaluate};
}
