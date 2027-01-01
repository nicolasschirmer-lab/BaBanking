import {Component,input,output} from '@angular/core';
@Component({selector:'baba-empty-state',standalone:true,template:`<section><h2>{{title()}}</h2><p>{{description()}}</p>@if(actionLabel()){<button type="button" (click)="activate.emit()">{{actionLabel()}}</button>}</section>`})
export class EmptyState {readonly title=input.required<string>();readonly description=input.required<string>();readonly actionLabel=input('');readonly activate=output<void>();}
