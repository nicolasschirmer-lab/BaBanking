import {Component,input} from '@angular/core';
@Component({selector:'baba-metric-card',standalone:true,template:`<section><h2>{{label()}}</h2><strong>{{value() ?? 'Non disponible'}}</strong>@if(detail()){<p>{{detail()}}</p>}</section>`,styles:[`:host{display:block;min-width:0}section{overflow-wrap:anywhere}h2{font-size:1rem;margin:0 0 8px}strong{font-size:clamp(1.25rem,3vw,2rem);font-variant-numeric:tabular-nums}p{color:var(--muted);margin:8px 0 0}`]})
export class MetricCard {readonly label=input.required<string>();readonly value=input<string|number|null>(null);readonly detail=input('');}
