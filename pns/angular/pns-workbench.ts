import {Component} from '@angular/core';
import {PnsMapping} from './pns-mapping';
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
<p>{{result.rows.length}} lignes comparées, aperçu limité à 100.</p>}
`,styles:[`label{display:block;margin:1rem 0}input,select{max-width:100%;font:inherit}`]})
export class PnsWorkbench {
 openingRows:Record<string,string>[]|null=null;closingRows:Record<string,string>[]|null=null;result:ReturnType<typeof compareSnapshots>|null=null;
 setRows(slot:'opening'|'closing',rows:Record<string,string>[]|null){if(slot==='opening')this.openingRows=rows;else this.closingRows=rows;this.result=null}
 compare(){this.result=null;this.error='';if(!this.openingRows||!this.closingRows)return;try{this.result=compareSnapshots(this.openingRows,this.closingRows,{mode:this.mode,tenantId:'local-preview'})}catch{this.error='Comparaison refusée : vérifier les clés, montants et types.'}}
 mode='open-items';opening:File|null=null;closing:File|null=null;error='';
 choose(event:Event,slot:'opening'|'closing'){const input=event.target as HTMLInputElement;const file=input.files?.[0]??null;this[slot]=null;this.setRows(slot,null);this.error='';if(!file)return;if(!/\.csv$/i.test(file.name)||file.size>5*1024*1024||file.size===0){this.error='CSV non vide de 5 Mio maximum requis.';input.value='';return}this[slot]=file}
 reset(){this.opening=null;this.closing=null;this.setRows('opening',null);this.setRows('closing',null);this.error=''}
}
