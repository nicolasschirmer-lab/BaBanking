import {Component} from '@angular/core';
import {FormsModule} from '@angular/forms';
@Component({standalone:true,imports:[FormsModule],selector:'pns-workbench',template:`
<h2>Frottement et lettrage PNS</h2>
<p>Préparation locale des fichiers. Aucun traitement serveur ni export à ce stade.</p>
<label>Nature des fichiers <select [(ngModel)]="mode" (ngModelChange)="reset()"><option value="open-items">Photographies des postes non soldés</option><option value="cumulative">Historique cumulatif complet</option></select></label>
@if(mode==='open-items'){<p>Une disparition de poste ne prouve pas un règlement.</p>}
<label>Fichier J-1 <input type="file" accept=".csv,text/csv" (change)="choose($event,'opening')"></label>
<label>Fichier J <input type="file" accept=".csv,text/csv" (change)="choose($event,'closing')"></label>
<p aria-live="polite">{{error}}</p>
<p>J-1 : {{opening?.name || 'Non sélectionné'}} — J : {{closing?.name || 'Non sélectionné'}}</p>
<button type="button" (click)="reset()">Réinitialiser</button>
<p>Le mapping, le frottement et le lettrage seront activés après intégration du moteur.</p>
`,styles:[`label{display:block;margin:1rem 0}input,select{max-width:100%;font:inherit}`]})
export class PnsWorkbench {
 mode='open-items';opening:File|null=null;closing:File|null=null;error='';
 choose(event:Event,slot:'opening'|'closing'){const input=event.target as HTMLInputElement;const file=input.files?.[0]??null;this[slot]=null;this.error='';if(!file)return;if(!/\.csv$/i.test(file.name)||file.size>5*1024*1024||file.size===0){this.error='CSV non vide de 5 Mio maximum requis.';input.value='';return}this[slot]=file}
 reset(){this.opening=null;this.closing=null;this.error=''}
}
