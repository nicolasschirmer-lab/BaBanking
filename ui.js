export const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const $=(id,root=document)=>root.querySelector('#'+id);
export const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n);
export const fmt=(n,d=2)=>Number(n).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
export function header(kicker,title,sub,action=''){return `<div class="page-head"><div><div class="eyebrow">${esc(kicker)}</div><h1>${esc(title)}</h1><p class="lead">${esc(sub)}</p></div>${action}</div>`}
export const empty=s=>`<div class="empty">${esc(s)}</div>`;
export const notice=(s,warn=false)=>`<div class="notice ${warn?'warn':''}">${esc(s)}</div>`;
export const button=(s,id,kind='primary',type='button')=>`<button class="button ${kind}" id="${id}" type="${type}">${esc(s)}</button>`;
export const tabs=(base,current,arr)=>`<nav class="tabs" aria-label="Sous-modules">${arr.map(([id,label])=>`<a href="#${base}/${id}" class="${id===current?'active':''}" ${id===current?'aria-current="page"':''}>${esc(label)}</a>`).join('')}</nav>`;
export const field=(label,name,val='',type='text',extra='')=>`<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;
export const area=(label,name,val='',rows=4,extra='')=>`<label class="wide">${esc(label)}<textarea name="${name}" rows="${rows}" ${extra}>${esc(val)}</textarea></label>`;
export const select=(label,name,opts,val='',extra='')=>`<label>${esc(label)}<select name="${name}" ${extra}>${opts.map(o=>{const [key,label]=Array.isArray(o)?o:[o,o];return `<option value="${esc(key)}" ${key===val?'selected':''}>${esc(label)}</option>`}).join('')}</select></label>`;
export const formData=form=>Object.fromEntries(new FormData(form));
export const metric=(label,value)=>`<div class="result"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div></div>`;
export const table=(headers,rows)=>`<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
export function download(name,text,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
export function csv(rows){const clean=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};return '\uFEFF'+rows.map(r=>r.map(clean).join(';')).join('\r\n')}
export async function copy(text){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);const t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('Copie indisponible')}
export const slug=s=>String(s||'projet').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'projet';
export function bindForm(id,fn,root=document){const el=$(id,root);if(el)el.addEventListener('submit',e=>{e.preventDefault();fn(formData(el),el)})}
export function bindClick(id,fn,root=document){$(id,root)?.addEventListener('click',fn)}
export function setText(id,text){const el=$(id);if(el)el.textContent=text}
