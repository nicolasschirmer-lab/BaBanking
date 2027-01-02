import {Component} from '@angular/core';
import {PnsMapping} from './pns-mapping';
import {allocateDifferential} from '../differential.mjs';
import {exportAllocations} from '../export.mjs';
import {allocateCumulative} from '../allocate.mjs';
import {compareSnapshots} from '../compare.mjs';
import {FormsModule} from '@angular/forms';
@Component({standalone:true,imports:[FormsModule,PnsMapping],selector:'pns-workbench',template:`
<h2>Frottement et lettrage PNS</h2>
<p>Préparation locale des fichiers. Aucun traitement serveur ni export à ce stade.</p>
<label>Nature des fichiers <select [(ngModel)]="mode" (ngModelChange)="reset()"><option value="open-items">Photographies des postes non soldés</option><option value="cumulative">Historique cumulatif complet</option></select></label>
@if(mode==='open-items'){<p>Une disparition de poste ne prouve pas un règlement.</p>}
<label>Fichier J-1 <input type="file" accept=".csv,text/csv" (change)="choose($event,'opening')"></label>
<label>Fichier J <input type="file" accept=".csv,text/csv" (change)="choose($event,'closing')"></label>
<p aria-live="polite">{{error}}</p>
<p>J-1 : {{opening?.name || 'Non sélectionné'}} — J : {{closing?.name || 'Non sélectionné'}}</p>
<button type="button" (click)="reset()">Réinitialiser</button>
@if(opening){<h3>Mapping J-1</h3><pns-mapping [file]="opening" (mapped)="setRows('opening',$event)"/>}
@if(closing){<h3>Mapping J</h3><pns-mapping [file]="closing" (mapped)="setRows('closing',$event)"/>}
<button type="button" [disabled]="!openingRows || !closingRows" (click)="compare()">Comparer les fichiers</button>
@if(result){<h3>Résultat du frottement local</h3><p>Montants en unités monétaires mineures. Aucune preuve de règlement déduite.</p>
@for(t of result.totals;track t.currency){<p>{{t.currency}} : J-1 {{t.opening}} ; J {{t.closing}} ; contrôle {{t.balanced?'OK':'KO'}}</p>}
@for(r of result.rows.slice(0,100);track r.key){<p>{{r.after?.entryId || r.before?.entryId}} — {{r.status}} — {{r.deltaMinor}} — {{r.anomaly || ''}}</p>}
<p>{{result.rows.length}} lignes comparées, aperçu limité à 100.</p>
@if(mode==='cumulative'){<label><input type="checkbox" [ngModel]="completeHistory" (ngModelChange)="confirmHistory($event)"> Je confirme que J contient tout l’historique des écritures, sans solde initial omis.</label><button type="button" [disabled]="!completeHistory" (click)="allocate()">Simuler le lettrage cumulatif</button><button type="button" [disabled]="!completeHistory" (click)="simulateDelta()">Simuler les nouvelles affectations</button>}
@if(delta){<h3>Nouvelles affectations simulées</h3><p>Vérifier les affectations réellement comptabilisées à J-1 avant toute utilisation. Montants en unités mineures.</p>@for(a of delta.allocations.slice(0,100);track $index){<p>{{a.sourceId}} → {{a.targetId}} : {{a.amountMinor}} {{a.currency}}</p>}<p>{{delta.allocations.length}} affectations ; aperçu limité à 100.</p><button type="button" (click)="downloadDelta()">Exporter la simulation différentielle CSV</button>}
@if(allocation){<h3>Lettrage simulé — historique complet, non différentiel</h3><p>Montants en unités mineures.</p>@for(b of allocation.balances.slice(0,100);track $index){<p>{{b.entryId}} — {{b.currency}} — {{b.residualMinor==='0'?'Soldée':'Reste à solder'}} : {{b.residualMinor}}</p>}@for(a of allocation.anomalies.slice(0,100);track $index){<p>{{a.sourceId}} — {{a.code}}</p>}<p>{{allocation.allocations.length}} affectations ; {{allocation.anomalies.length}} anomalies ; aperçu limité à 100 par catégorie.</p><p>Export cumulatif de simulation uniquement, ne pas réinjecter en production.</p><button type="button" (click)="downloadSimulation()">Exporter la simulation CSV</button>}}
`,styles:[`label{display:block;margin:1rem 0}input,select{max-width:100%;font:inherit}`]})
export class PnsWorkbench {
 downloadSimulation(){if(!this.allocation||!this.completeHistory||this.mode!=='cumulative')return;try{const csv=exportAllocations(this.allocation.allocations);const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='SIMULATION_CUMULATIVE_NON_PRODUCTION.csv';try{a.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}catch{this.error='Export impossible.'}}
 delta:ReturnType<typeof allocateDifferential>|null=null;
 simulateDelta(){this.delta=null;this.error='';if(this.mode!=='cumulative'||!this.completeHistory||!this.result||!this.openingRows||!this.closingRows)return;try{this.delta=allocateDifferential(this.openingRows,this.closingRows,{tenantId:'local-preview',completeHistory:true})}catch{this.error='Simulation différentielle refusée : historique incohérent.'}}
 downloadDelta(){if(!this.delta||!this.completeHistory||this.mode!=='cumulative')return;try{const url=URL.createObjectURL(new Blob([exportAllocations(this.delta.allocations)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='SIMULATION_DIFFERENTIELLE_NON_PRODUCTION.csv';try{a.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}catch{this.error='Export impossible.'}}
 completeHistory=false;allocation:ReturnType<typeof allocateCumulative>|null=null;
 confirmHistory(value:boolean){this.completeHistory=value;this.allocation=null;this.delta=null}
 allocate(){this.allocation=null;this.error='';if(this.mode!=='cumulative'||!this.completeHistory||!this.result||!this.closingRows)return;if(this.result.rows.some(r=>r.status==='removed'||r.status==='modified')){this.error='Historique cumulatif incohérent : vérifier les écritures disparues ou modifiées.';return}try{this.allocation=allocateCumulative(this.closingRows,{tenantId:'local-preview',completeHistory:true})}catch{this.error='Lettrage refusé : vérifier les dates et les écritures.'}}
 openingRows:Record<string,string>[]|null=null;closingRows:Record<string,string>[]|null=null;result:ReturnType<typeof compareSnapshots>|null=null;
 setRows(slot:'opening'|'closing',rows:Record<string,string>[]|null){if(slot==='opening')this.openingRows=rows;else this.closingRows=rows;this.result=null;this.confirmHistory(false)}
 compare(){this.result=null;this.confirmHistory(false);this.error='';if(!this.openingRows||!this.closingRows)return;try{this.result=compareSnapshots(this.openingRows,this.closingRows,{mode:this.mode,tenantId:'local-preview'})}catch{this.error='Comparaison refusée : vérifier les clés, montants et types.'}}
 mode='open-items';opening:File|null=null;closing:File|null=null;error='';
 choose(event:Event,slot:'opening'|'closing'){const input=event.target as HTMLInputElement;const file=input.files?.[0]??null;this[slot]=null;this.setRows(slot,null);this.error='';if(!file)return;if(!/\.csv$/i.test(file.name)||file.size>5*1024*1024||file.size===0){this.error='CSV non vide de 5 Mio maximum requis.';input.value='';return}this[slot]=file}
 reset(){this.opening=null;this.closing=null;this.setRows('opening',null);this.setRows('closing',null);this.error=''}
}
