// Minimal tree-based test double; deliberately refuses HTML parser APIs.
export class Element {
 constructor(tag,namespaceURI=null){this.tag=tag;this.namespaceURI=namespaceURI;this.children=[];this.attrs={};this.style={};this._text='';this._value='';this.events={};this.parent=null;}
 get id(){return this.attrs.id||'';}set id(v){this.attrs.id=String(v);}
 get className(){return this.attrs.class||'';}set className(v){this.attrs.class=String(v);}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 set textContent(v){this.replaceChildren();this._text=String(v);}
 get value(){return this.tag==='select'&&!this._value&&this.children.length?this.children[0].value:this._value;}
 set value(v){this._value=String(v);}
 setAttribute(name,value){this.attrs[name]=String(value);}
 append(...nodes){for(const node of nodes){const e=typeof node==='string'?new Element('#text'):node;if(typeof node==='string')e.textContent=node;e.remove();e.parent=this;this.children.push(e);}}
 replaceChildren(...nodes){for(const node of this.children)node.parent=null;this.children=[];this._text='';this.append(...nodes);}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
 addEventListener(type,fn){this.events[type]=fn;}
 set innerHTML(_){throw Error('HTML parser forbidden');}
 set outerHTML(_){throw Error('HTML parser forbidden');}
 insertAdjacentHTML(){throw Error('HTML parser forbidden');}
}
export const flatten=node=>[node,...node.children.flatMap(flatten)];
export function fixture(){
 const root=new Element('root');
 const doc={createElement:tag=>new Element(tag),createElementNS:(ns,tag)=>new Element(tag,ns),getElementById:id=>flatten(root).find(e=>e.id===id)||null,querySelector:s=>doc.getElementById(s.slice(1))};
 const add=(tag,id,parent=root)=>{const node=doc.createElement(tag);node.id=id;parent.append(node);return node;};
 class Option extends Element{constructor(text,value){super('option');this.textContent=text;this.value=value;}}
 return {root,doc,add,Option,get:doc.getElementById};
}
