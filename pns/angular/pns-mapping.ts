import {Component,Input,Output,EventEmitter,OnChanges} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {parseCsv,mapRows} from '../import.mjs';
@Component({standalone:true,imports:[FormsModule],selector:'pns-mapping',template:`
<h3>Correspondance des colonnes</h3>
<label>Séparateur <select [(ngModel)]="delimiter" (ngModelChange)="load()"><option value=";">Point-virgule</option><option value=",">Virgule</option></select></label>
@for(key of fields;track key){<label>{{key}} <select [(ngModel)]="mapping[key]" (ngModelChange)="invalidate()"><option value="">Non associé</option>@for(h of headers;track h){<option [value]="h">{{h}}</option>}</select></label>}
<button type="button" (click)="validate()" [disabled]="!headers.length">Valider le mapping</button>
<p aria-live="polite">{{message}}</p>
`})
export class PnsMapping implements OnChanges{
 @Input() file:File|null=null;
 @Output() mapped=new EventEmitter<Record<string,string>[]|null>();
 readonly fields=['adherentId','debtorId','currency','entryId','kind','signedAmountMinor','invoiceReference','entryDate'];
 delimiter=';';headers:string[]=[];mapping:Record<string,string>={};message='';private parsed:ReturnType<typeof parseCsv>|null=null;private generation=0;
 ngOnChanges(){void this.load()}
 invalidate(){this.mapped.emit(null);this.message=''}
 async load(){const generation=++this.generation;this.invalidate();this.parsed=null;this.headers=[];this.mapping={};const file=this.file;if(!file)return;try{if(file.size===0||file.size>5*1024*1024)throw new Error('FILE_SIZE');const bytes=await file.arrayBuffer();const parsed=parseCsv(new TextDecoder('utf-8',{fatal:true}).decode(bytes),{delimiter:this.delimiter});if(generation!==this.generation)return;this.parsed=parsed;this.headers=parsed.headers;this.mapping=Object.fromEntries(this.fields.map(k=>[k,this.headers.includes(k)?k:'']));this.message=parsed.rows.length+' lignes détectées'}catch{if(generation===this.generation)this.message='CSV invalide ou encodage non pris en charge.'}}
 validate(){this.invalidate();if(!this.parsed)return;try{const mapping=Object.fromEntries(Object.entries(this.mapping).filter(([,v])=>v!==''));const rows=mapRows(this.parsed,mapping);this.mapped.emit(rows);this.message=rows.length+' lignes associées ; contrôles métier à suivre.'}catch{this.message='Mapping incomplet ou ambigu.'}}
}
