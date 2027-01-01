import type {MaestroReadCredential} from './maestro-transport.js';
export interface RequestScope {tenantId:string;projectId:string;credential:MaestroReadCredential|null}
export class ScopedRequest {
 private current?:AbortController;
 cancel():void {this.current?.abort();this.current=undefined;}
 begin():AbortController {this.cancel();const controller=new AbortController();this.current=controller;return controller;}
 owns(controller:AbortController):boolean {return this.current===controller&&!controller.signal.aborted;}
 accepts(controller:AbortController,initial:RequestScope,current:RequestScope):boolean {
  return this.owns(controller)&&initial.tenantId===current.tenantId&&initial.projectId===current.projectId&&initial.credential===current.credential;
 }
 finish(controller:AbortController):boolean {
  if(this.current!==controller)return false;
  this.current=undefined;return true;
 }
}
