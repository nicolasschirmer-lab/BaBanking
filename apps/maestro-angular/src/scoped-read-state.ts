import {signal} from '@angular/core';
import {ScopedRequest} from './scoped-request.js';
import type {RequestScope} from './scoped-request.js';
import type {MaestroReadCredential} from './maestro-transport.js';
import {connectionRequired,moduleMessages,requestError} from './user-messages.js';
type Module=keyof typeof moduleMessages;
type ActiveScope={tenantId:string;projectId:string;credential:MaestroReadCredential};
// One lifecycle for the read-only modules. Each instance has its own request ownership.
export class ScopedReadState<T>{
 private readonly requests=new ScopedRequest();
 private readonly value=signal<T|null>(null);
 private readonly working=signal(false);
 private readonly status=signal<string>(connectionRequired);
 readonly data=this.value.asReadonly();
 readonly busy=this.working.asReadonly();
 readonly message=this.status.asReadonly();
 constructor(private readonly scope:()=>RequestScope,private readonly module:Module){}
 reset():void{
  this.requests.cancel();this.value.set(null);this.working.set(false);
  const scope=this.scope();
  this.status.set(scope.tenantId&&scope.projectId&&scope.credential?moduleMessages[this.module].idle:connectionRequired);
 }
 validationError(message:string):void{this.reset();this.status.set(message);}
 async read(operation:(scope:ActiveScope,signal:AbortSignal)=>Promise<T>,describe?:(value:T)=>string):Promise<void>{
  this.reset();
  const initial={...this.scope()};
  if(!initial.tenantId||!initial.projectId||!initial.credential){this.status.set(connectionRequired);return;}
  const active:ActiveScope={...initial,credential:initial.credential};
  const controller=this.requests.begin();this.working.set(true);this.status.set(moduleMessages[this.module].loading);
  try{
   const data=await operation(active,controller.signal);
   if(!this.requests.accepts(controller,initial,this.scope()))return;
   const message=describe?describe(data):moduleMessages[this.module].success;
   this.value.set(data);this.status.set(message);
  }catch(error){
   if(this.requests.accepts(controller,initial,this.scope()))this.status.set(requestError(error,this.module));
  }finally{
   if(this.requests.finish(controller))this.working.set(false);
  }
 }
}
