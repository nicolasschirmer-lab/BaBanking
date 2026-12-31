import {selectSources} from './sources.mjs';
import {collectSource,loadState,saveState,summarize,withLock} from './watch.mjs';
let args=process.argv.slice(2),statePath='.regula/watch-state.json',ids=[],statusOnly=false;
try{
  while(args.length){const a=args.shift();
    if(a==='--state'){if(!args.length)throw Error('Chemin manquant');statePath=args.shift();}
    else if(a==='--source'){if(!args.length)throw Error('Identifiant manquant');ids.push(args.shift());}
    else if(a==='--status')statusOnly=true;
    else throw Error('Option inconnue : '+a);
  }
  const sources=selectSources(ids);
  await withLock(statePath,async()=>{
    const state=await loadState(statePath),events=[];
    if(!statusOnly)for(const source of sources){
      const event=await collectSource(state,source);
      await saveState(statePath,state);
      events.push(event);
    }
    const report={notice:'Veille documentaire uniquement ; aucune activation de règle ni interprétation juridique automatique.',events,health:summarize(state,sources)};
    console.log(JSON.stringify(report,null,2));
    if(report.health.some(s=>s.health!=='OK')) process.exitCode=2;
  });
}catch(e){console.error('Regula : '+e.message);process.exitCode=1;}
