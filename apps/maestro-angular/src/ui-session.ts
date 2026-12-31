import {InjectionToken} from '@angular/core';
import type {MaestroReadCredential} from './maestro-transport.js';
import type {MaestroSession} from './session.service.js';
import type {CookieProjectSession} from './cookie-auth-coordinator.service.js';
export type MaestroAuthMode='cookie'|'bearer';
export const MAESTRO_AUTH_MODE=new InjectionToken<MaestroAuthMode>('MAESTRO_AUTH_MODE',{providedIn:'root',factory:()=> 'cookie'});
export interface UiScope {tenantId:string;projectId:string;credential:MaestroReadCredential}
const valid=(s:Readonly<CookieProjectSession>|null,now:number)=>!!s&&typeof s.tenantId==='string'&&!!s.tenantId.trim()&&typeof s.projectId==='string'&&!!s.projectId.trim()&&Number.isSafeInteger(s.expiresAt)&&s.expiresAt>now;
// Call from an Angular computed so the cookie-mode marker remains stable until a session change.
// Marker identity distinguishes a new login to the same project; it is not a credential or secret.
export function deriveUiScope(mode:MaestroAuthMode,bearer:Readonly<MaestroSession>|null,cookie:Readonly<CookieProjectSession>|null,now=Date.now()):Readonly<UiScope>|null{
 if(mode==='cookie'&&cookie&&valid(cookie,now))return Object.freeze({tenantId:cookie.tenantId,projectId:cookie.projectId,credential:Object.freeze({mode:'cookie' as const})});
 if(mode==='bearer'&&bearer&&valid(bearer,now)&&typeof bearer.credential==='string'&&bearer.credential.trim())return Object.freeze({tenantId:bearer.tenantId,projectId:bearer.projectId,credential:bearer.credential});
 return null;
}
