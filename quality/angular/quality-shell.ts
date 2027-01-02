import {Component} from '@angular/core';
import {RouterLink,RouterLinkActive,RouterOutlet} from '@angular/router';
@Component({standalone:true,selector:'qua-shell',imports:[RouterLink,RouterLinkActive,RouterOutlet],template:`
<section class="qua"><h1>Qualité &amp; Gouvernance</h1>
<nav aria-label="Navigation qualité">
@for (item of items; track item.path) {<a [routerLink]="item.path" routerLinkActive="active" ariaCurrentWhenActive="page">{{item.label}}</a>}
</nav><main><router-outlet /></main></section>`,styles:[`
.qua{max-width:76rem;margin:auto;padding:1rem}nav{display:flex;flex-wrap:wrap;gap:.5rem}a{padding:.65rem;border:1px solid currentColor;border-radius:.4rem;color:inherit}a.active{background:#dcebf7;color:#173b59}a:focus-visible{outline:3px solid currentColor;outline-offset:3px}main{margin-top:1rem}
`]})
export class QualityShell {readonly items=[{path:'dashboard',label:'Tableau de bord'},{path:'references',label:'Référentiels DoR / DoD'},{path:'assessments',label:'Évaluations et preuves'},{path:'exceptions',label:'Dérogations'},{path:'audit',label:'Journal d’audit'},{path:'methodology',label:'Référentiels & méthodologies'}]}
