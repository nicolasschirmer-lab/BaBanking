import {Component} from '@angular/core';
import {Routes,ActivatedRoute} from '@angular/router';
import {QualityAssessment} from './quality-assessment';
import {QualityReferences} from './quality-references';
import {QualityShell} from './quality-shell';
@Component({standalone:true,template:`<h2>{{title}}</h2><p>Écran en cours de développement. Aucune donnée réelle ni décision qualité disponible.</p>`})
export class QualityPlaceholder {readonly title:string;constructor(route:ActivatedRoute){this.title=route.snapshot.data['title']}}
@Component({standalone:true,selector:'qua-methodology',template:`<h2>Référentiels &amp; méthodologies</h2><p>Consulter le Scrum Guide officiel et choisir la traduction française.</p><a href="https://scrumguides.org/download.html" target="_blank" rel="noopener noreferrer">Scrum Guide — versions officielles</a><p>La Definition of Done est un engagement Scrum. La Definition of Ready est une pratique complémentaire, non imposée par le Scrum Guide.</p>`})
export class QualityMethodology {}
export const QUALITY_ROUTES:Routes=[{path:'',component:QualityShell,children:[{path:'',pathMatch:'full',redirectTo:'dashboard'},...[
['dashboard','Tableau de bord'],['exceptions','Dérogations'],['audit','Journal d’audit']
].map(([path,title])=>({path,component:QualityPlaceholder,data:{title}})),{path:'references',component:QualityReferences},{path:'assessments',component:QualityAssessment},{path:'methodology',component:QualityMethodology}]}];
