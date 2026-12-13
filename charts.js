'use strict';
// Display-only plots. Each trace keeps its original sample order and owns its x values.
// Data and fitting routines never consume chart settings or interpolated screen points.
const Charts=(()=>{
 const t=UI.t, node=(tag,cls='',text='')=>{
   const el=document.createElement(tag);if(cls)el.className=cls;if(text!=='')el.textContent=text;return el;
 };
 const label=x=>typeof x==='function'?x():t(x);
 const num=x=>Number(x.toPrecision(6)).toString();
 const dash={solid:[],dashed:[9,5],dotted:[1.4,4],dashdot:[10,4,2,4],longdash:[17,6],none:[]};
 const lines={solid:'Solid',dashed:'Dashed',dotted:'Dotted',dashdot:'Dash-dot',longdash:'Long dash',none:'No line'};
 const marks={none:'No markers',circle:'Circle',square:'Square',triangle:'Triangle',diamond:'Diamond',cross:'Cross',disc:'Disc'};
 const autoLines=['solid','dashed','dashdot','dotted','longdash'];
 const groupColor=i=>[0,2,3,4,5,6,7,1][i%8];
 const autoMarks=['circle','square','triangle','diamond','cross'];
 // Built-in swatches follow the theme. Literal custom colors stay in project data.
 const maps=[
   ['#4168f1','#cf610d','#008572','#8954cf','#cc3869','#0085b2','#a2790a','#53627b'],
   ['#8da9ff','#ffa961','#43d6ba','#c39eff','#fa809d','#68c9ff','#dfcb6e','#a8b7cc']
 ];
 const palette=()=>maps[document.documentElement.dataset.theme==='dark'?1:0];
 const rgb=hex=>{
   const full=hex.length===4?'#'+[...hex.slice(1)].map(x=>x+x).join(''):hex;
   return [1,3,5].map(i=>parseInt(full.slice(i,i+2),16));
 };
 function brightness(channels){
   const [r,g,b]=channels.map(n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});
   return .2126*r+.7152*g+.0722*b;
 }
 function readable(hex,bg,minimum=3.25){
   const base=rgb(hex),lum=brightness(rgb(bg)),end=lum>.179?0:255;
   const contrast=v=>Math.max((v+.05)/(lum+.05),(lum+.05)/(v+.05));
   if(contrast(brightness(base))>=minimum)return hex;
   for(let i=1;i<=40;i++){
     const next=base.map(x=>Math.round(x+(end-x)*i/40));
     if(contrast(brightness(next))>=minimum)return '#'+next.map(v=>v.toString(16).padStart(2,'0')).join('');
   }
   return end?'#ffffff':'#000000';
 }
 const cutoff=(v,min,max,def)=>Number.isFinite(v)&&v>=min&&v<=max?v:def;
 function defaultState(){
   return {picks:new Set(),hidden:new Set(),styles:new Map(),grid:true,zero:true,labels:true,shade:true,size:12,residual:false};
 }
 function restore(raw={}){
   const state=defaultState();
   if(!raw||typeof raw!=='object')return state;
   for(const key of ['picks','hidden'])if(Array.isArray(raw[key]))state[key]=new Set(raw[key].filter(k=>typeof k==='string'));
   for(const k of ['grid','zero','labels','shade','residual'])if(typeof raw[k]==='boolean')state[k]=raw[k];
   state.size=cutoff(raw.size,10,18,12);
   if(Array.isArray(raw.styles))for(const row of raw.styles){
     if(!Array.isArray(row)||typeof row[0]!=='string'||!row[1])continue;
     const [key,s]=row,out={};
     if(Number.isInteger(s.swatch)&&s.swatch>=0&&s.swatch<maps[0].length)out.swatch=s.swatch;
     else if(typeof s.color==='string'&&/^#[0-9a-f]{6}$/i.test(s.color)){
       const color=s.color.toLowerCase(),legacy=color==='#e57930'?1:Math.max(...maps.map(row=>row.indexOf(color)));
       if(!s.custom&&legacy>=0)out.swatch=legacy;
       else {out.color=color;out.custom=true}
     }
     if(typeof s.line==='string'&&Object.hasOwn(lines,s.line))out.line=s.line;
     if(typeof s.marker==='string'&&Object.hasOwn(marks,s.marker))out.marker=s.marker;
     if(typeof s.name==='string')out.name=s.name.slice(0,64);
     if(s.width!=null)out.width=cutoff(s.width,1,5,2);
     if(s.radius!=null)out.radius=cutoff(s.radius,2,7,3);
     if(out.line==='none'&&out.marker==='none')out.marker='circle';
     state.styles.set(key,out);
   }
   return state;
 }
 function symbol(ctx,shape,x,y,r,color,bg){
   if(shape==='none')return;
   ctx.beginPath();
   if(shape==='circle'||shape==='disc')ctx.arc(x,y,r,0,Math.PI*2);
   if(shape==='square')ctx.rect(x-r,y-r,2*r,2*r);
   if(shape==='diamond'){ctx.moveTo(x,y-r*1.3);ctx.lineTo(x+r*1.3,y);ctx.lineTo(x,y+r*1.3);ctx.lineTo(x-r*1.3,y);ctx.closePath()}
   if(shape==='triangle'){ctx.moveTo(x,y-r*1.35);ctx.lineTo(x+r*1.2,y+r);ctx.lineTo(x-r*1.2,y+r);ctx.closePath()}
   if(shape==='cross'){ctx.moveTo(x-r,y-r);ctx.lineTo(x+r,y+r);ctx.moveTo(x-r,y+r);ctx.lineTo(x+r,y-r)}
   if(shape!=='cross'){ctx.fillStyle=shape==='disc'?color:bg;ctx.fill()}
   ctx.strokeStyle=color;ctx.lineWidth=1.65;ctx.stroke();
 }
 function swatch(ctx,e,x,y,bg){
   e={...e,color:readable(e.color,bg)};
   ctx.lineCap='round';
   if(e.line!=='none'){
     ctx.strokeStyle=e.color;ctx.setLineDash(dash[e.line]);ctx.lineWidth=e.width;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+26,y);ctx.stroke();ctx.setLineDash([]);
   }
   symbol(ctx,e.marker,x+13,y,Math.min(e.radius,5),e.color,bg);
 }
 function ticks(start,span,count){
   const raw=span/count,base=10**Math.floor(Math.log10(raw));
   const step=([1,2,2.5,5,10].find(v=>base*v>=raw)||10)*base;
   if(!Number.isFinite(step)||step<=0)return [];
   const first=Math.ceil(start/step-1e-9);
   const out=[];
   for(let i=0;i<=count+2;i++){
     const x=(first+i)*step;if(x>start+span+step*1e-8)break;
     out.push([x,Number(x.toPrecision(13)).toString()]);
   }
   return out;
 }
 function validFrame(f){
   return Array.isArray(f)&&f.length===4&&f.every(Number.isFinite)&&[0,1].every(i=>f[i+2]>0&&Number.isFinite(f[i]+f[i+2])&&f[i]+f[i+2]>f[i]);
 }
 function bounds(visible,sym){
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(const tr of visible)for(const [x,y] of tr.data){
     if(!Number.isFinite(x)||!Number.isFinite(y))continue;
     x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
   }
   if(sym){const peak=Math.max(Math.abs(y0),Math.abs(y1));y0=-peak;y1=peak}
   const width=x1-x0||Math.max(1,Math.abs(x0)*.1),height=y1-y0||Math.max(1,Math.abs(y0)*.1);
   const frame=[x0-width*(x1===x0 ? .5 : .035),y0-height*(y1===y0 ? .5 : .08),width*(x1===x0?1:1.07),height*(y1===y0?1:1.16)];
   return validFrame(frame)?frame:[0,0,1,1];
 }
 function createButton(title,action,icon,onlyIcon=false){
   const b=node('button','rcTool');b.type='button';b.title=t(title);b.setAttribute('aria-label',t(title));
   if(icon)b.append(UI.icon(icon));
   if(!onlyIcon)b.append(node('span','',t(title)));
   b.onclick=action;return b;
 }
 function select(items,value,fn,raw=false){
   const el=node('select');
   for(const [id,name] of items)el.add(new Option(raw?name:t(name),id));
   el.value=value;el.onchange=()=>fn(el.value);return el;
 }
 function field(text,input){
   const l=node('label','rcField');l.append(node('span','',t(text)),input);return l;
 }
 function toggle(text,checked,fn){
   const l=node('label','rcFlag'),el=node('input');el.type='checkbox';el.checked=checked;
   el.onchange=()=>fn(el.checked);l.append(el,node('span','',text));return l;
 }
 function pair(key,name,pairs,order=0,kind='Fitted'){
   // triples are [x, measured, predicted], never inferred from adjacent curves.
   const group=()=>name?label(name)+' · ':'';
   const observed={key:key+'/data',name:()=>group()+t('Measured'),color:name?groupColor(order):1,marker:autoMarks[order%5],line:'none',data:pairs.map(p=>[p[0],p[1]])};
   const model=prediction(key+'/fit',()=>group()+label(kind),pairs,groupColor(order),order);
   model.sampleKey=observed.key;
   return [observed,model];
 }
 function prediction(key,name,points,color=0,pattern=0){
   return {key,name,color:color%8,line:autoLines[pattern%5],data:points.map(p=>[p[0],p[2]]),measured:points.map(p=>p[1])};
 }
 function pickLabel(opt){return opt.raw?opt.name:label(opt.name)}
 class Chart{
   constructor(canvas){
     this.canvas=canvas;this.states=new Map();this.pane='';this.range=null;
     const frame=node('div','rcSurface'),box=node('div','rcChart');
     box.dataset.raw='';box.dataset.chart=canvas.id;
     canvas.before(box);this.box=box;
     for(const k of ['tools','editor','legend','note']){
       this[k]=node('div','rc'+k[0].toUpperCase()+k.slice(1));
       box.append(this[k]);
     }
     this.editor.hidden=true;this.editor.id=canvas.id+'-settings';
     this.selection=node('div','rcSelection');this.tip=node('div','rcTip');this.guide=node('div','rcGuide');
     if(canvas.id==='chart')this.tip.id='readout';
     this.tip.hidden=this.selection.hidden=this.guide.hidden=true;
     frame.append(canvas,this.guide,this.selection,this.tip);box.append(frame);
     this.surface=frame;
     canvas.tabIndex=0;canvas.plotter=this;
     canvas.draw=()=>{
       if(!this.spec)return;
       if(this.language!==document.documentElement.lang||this.theme!==document.documentElement.dataset.theme)this.refresh();
       else this.draw();
     };
     this.observer=new ResizeObserver(()=>this.draw());this.observer.observe(canvas);
     this.bind();
   }
   save(){
     return Array.from(this.states,([k,s])=>[k,{...s,picks:[...s.picks],hidden:[...s.hidden],styles:[...s.styles]}]);
   }
   reset(saved){
     this.states.clear();this.range=null;this.pane='';this.editKey=null;
     if(Array.isArray(saved))for(const row of saved)if(Array.isArray(row)&&typeof row[0]==='string')this.states.set(row[0],restore(row[1]));
   }
   set(spec){
     const key=spec.scope||this.canvas.id;
     if(!this.states.has(key))this.states.set(key,defaultState());
     this.state=this.states.get(key);
     if(this.spec?.scope!==spec.scope||this.spec?.focus!==spec.focus)this.range=null;
     this.spec=spec;
     if(spec.frame!==undefined)this.range=validFrame(spec.frame)?spec.frame:null;
     if(!spec.residual)this.state.residual=false;
     if(!spec.sets?.length&&!spec.extra&&this.pane==='compare')this.pane='';
     this.refresh();
   }
   refresh(){
     const s=this.state,c=this.spec;
     this.language=document.documentElement.lang;this.theme=document.documentElement.dataset.theme;
     this.index=0;this.drag=null;this.highlight=null;
     const groups=(c.sets||[]).map(g=>g.items.filter(o=>o.base||(!o.blocked&&s.picks.has(o.key))).sort((a,b)=>Number(!!b.base)-Number(!!a.base)));
     this.count=groups.reduce((n,g)=>n+g.filter(o=>!o.base).length,0);
     let traces=c.make?c.make(...groups):c.traces;
     if(s.residual){
       traces=traces.filter(r=>r.measured).map(r=>({...r,data:r.data.map(([x,y],i)=>[x,y-r.measured[i]]),marker:r.data.length<80?'disc':'none',radius:2.5}));
     }
     this.traces=traces.map(r=>({...r,styleKey:(s.residual?'res/':'val/')+r.key}));
     if(!this.traces.some(r=>!s.hidden.has(r.styleKey)))s.hidden.delete(this.traces[0].styleKey);
     this.axes=[label(c.x),s.residual?t('Residual')+' · '+label(c.residual):label(c.y)];
     this.renderTools();this.styleTraces();this.panel();
   }
   styleTraces(){
     const colors=palette(),s=this.state;
     for(const r of this.traces){
       const base={line:r.line||'solid',color:colors[r.color??0],width:r.width||2.4,marker:r.marker||'none',radius:r.radius||3.4};
       const choice=s.styles.get(r.styleKey)||{};
       const {swatch:slot,custom,...overrides}=choice;
       r.style={...base,...overrides,name:choice.name||label(r.name)};
       if(slot!=null)r.style.color=colors[slot];
       r.ink=readable(r.style.color,this.spec.background||UI.colors().paper);
       if(r.style.marker==='none'&&r.style.line==='none')r.style.marker='circle';
     }
     this.visible=this.traces.filter(r=>!s.hidden.has(r.styleKey));
     this.highlight=null;
     this.legend.replaceChildren();
     for(const r of this.traces){
       const el=node('button','rcKey');el.type='button';el.dataset.key=r.styleKey;
       const on=this.visible.includes(r);
       el.setAttribute('aria-pressed',String(on));
       el.title=r.style.name+' · '+t(on?'Hide curve':'Show curve');
       el.disabled=on&&this.visible.length===1;
       const sample=node('canvas');sample.width=60;sample.height=36;sample.setAttribute('aria-hidden','true');
       const ctx=sample.getContext('2d');ctx.scale(2,2);
       swatch(ctx,r.style,2,9,UI.colors().paper);
       el.append(sample,node('span','',r.style.name));
       el.onpointerenter=e=>{if(on&&e.pointerType==='mouse'&&this.visible.length>1){this.highlight=r;this.draw()}};
       el.onpointerleave=()=>{if(this.highlight===r){this.highlight=null;this.draw()}};
       el.onfocus=()=>{if(on&&el.matches(':focus-visible')){this.highlight=r;this.draw()}};
       el.onblur=()=>{if(this.highlight===r){this.highlight=null;this.draw()}};
       el.onclick=()=>{
         if(on)s.hidden.add(r.styleKey);else s.hidden.delete(r.styleKey);
         this.styleTraces();if(this.pane==='axes')this.panel();[...this.legend.children].find(v=>v.dataset.key===r.styleKey)?.focus({preventScroll:true});
       };
       this.legend.append(el);
     }
     const notes=[];
     if(s.residual)notes.push(t('Residual = prediction − measurement'));
     if((this.count||this.visible.length!==this.traces.length)&&this.spec.note)notes.push(label(this.spec.note));
     if(this.visible.some(r=>r.style.color!==r.ink))notes.push(t('Contrast adjusted for this background'));
     if(this.spec.equal)notes.push(t('Equal axis scale'));
     this.note.textContent=notes.join('  ·  ');
     this.note.hidden=!notes.length;
     this.auto=bounds(this.visible,s.residual);
     this.draw();
   }
   resetView(){
     if(!this.spec.locked){this.range=null;this.spec.onRange?.(null)}
   }
   setRange(f){
     this.range=f;this.spec.onRange?.(f);this.draw();this.renderTools();
     if(this.pane==='axes')this.panel();
   }
   renderTools(){
     const c=this.spec,s=this.state;
     this.tools.replaceChildren();
     if(c.residual){
       const modes=node('div','rcModes');
       for(const [v,title] of [[false,'Curves'],[true,'Residuals']]){
         const b=createButton(title,()=>{if(s.residual!==v){s.residual=v;this.range=null;this.refresh()}});
         b.dataset.mode=v?'residual':'curve';b.setAttribute('aria-pressed',String(s.residual===v));modes.append(b);
       }
       this.tools.append(modes);
     }
     const tools=node('div','rcActions');this.tools.append(tools);
     if(this.range)tools.append(createButton('Fit axes',()=>this.setRange(null),'fit'));
     for(const [key,title,icon] of [['compare','Compare','layers'],['style','Style','brush'],['axes','Axes','axis']]){
       if(key==='compare'&&!c.sets?.length&&!c.extra)continue;
       const btn=createButton(title,()=>{
         this.pane=this.pane===key?'':key;this.panel();this.renderTools();
         this.tools.querySelector('[data-panel='+key+']').focus({preventScroll:true});
       },icon);
       btn.dataset.panel=key;btn.setAttribute('aria-controls',this.editor.id);
       btn.setAttribute('aria-expanded',String(this.pane===key));
       if(key==='compare'&&this.count)btn.append(node('b','rcCount','+'+this.count));
       tools.append(btn);
     }
     if(!c.externalPNG)tools.append(createButton('Save plot PNG',()=>this.download(),'download',true));
   }
   panel(){
     const box=this.editor;box.replaceChildren();box.hidden=!this.pane;
     if(!this.pane)return;
     const close=createButton('Close settings',()=>{const k=this.pane;this.pane='';this.renderTools();this.panel();this.tools.querySelector('[data-panel='+k+']')?.focus()},'close',true);
     close.classList.add('rcClose');box.append(close);
     if(this.pane==='compare')this.comparePanel();
     if(this.pane==='style')this.stylePanel();
     if(this.pane==='axes')this.axesPanel();
   }
   comparePanel(){
     const c=this.spec,s=this.state;
     const grid=node('div','rcCompare');
     let blocked=false;
     for(const g of c.sets||[]){
       const section=node('div','rcGroup'),title=node('div','rcGroupTitle');
       title.append(node('strong','',t(g.name)));
       const available=g.items.filter(o=>!o.base&&!o.blocked);
       if(available.length>1){
         const all=available.every(o=>s.picks.has(o.key));
         const b=createButton(all?'Clear':'All',()=>{
           for(const o of available)if(all)s.picks.delete(o.key);else s.picks.add(o.key);
           this.resetView();this.refresh();
         });title.append(b);
       }
       section.append(title);const list=node('div','rcOptions');
       for(const o of g.items){
         const item=toggle(pickLabel(o),o.base||(!o.blocked&&s.picks.has(o.key)),v=>{
           if(v)s.picks.add(o.key);else s.picks.delete(o.key);
           const pos=list.scrollTop;this.resetView();this.refresh();
           const el=[...this.editor.querySelectorAll('[data-option]')].find(x=>x.dataset.option===o.key);
           if(el){el.parentElement.scrollTop=pos;el.firstChild.focus({preventScroll:true})}
         });
         item.dataset.option=o.key;item.firstChild.disabled=!!(o.base||o.blocked);
         if(o.base)item.append(node('small','',t('Primary')));
         if(o.blocked){blocked=true;item.append(node('small','',t('Other axes')))}
         list.append(item);
       }
       section.append(list);grid.append(section);
     }
     this.editor.append(grid);
     if(c.extra)c.extra(this.editor,this);
     const help=blocked&&!c.extra?'Only matching axes can share a plot.':c.hint||'Compare adds curves only. Select the primary series or model outside this panel.';
     this.editor.append(node('p','rcHint',t(help)));
   }
   stylePanel(){
     const s=this.state;
     const current=this.traces.find(r=>r.styleKey===this.editKey)||this.traces[0];
     this.editKey=current.styleKey;
     const change=(k,v)=>{
       const opts=s.styles.get(this.editKey)||{};
       if(k==='color'||k==='swatch'){
         delete opts.color;delete opts.swatch;delete opts.custom;
         if(k==='color'&&v!==null)opts.custom=true;
       }
       if(v===null)delete opts[k];else opts[k]=v;
       if(k==='line'&&v==='none'&&current.style.marker==='none')opts.marker='circle';
       if(k==='marker'&&v==='none'&&current.style.line==='none')opts.line='solid';
       s.styles.set(this.editKey,opts);this.styleTraces();
     };
     const edit=(key,options,v)=>{
       const el=select(Object.entries(options),v,val=>{change(key,val);this.panel()});el.dataset.style=key;return el;
     };
     const row=node('div','rcFields'),name=node('input'),reset=createButton('Reset style',()=>{
       s.styles.delete(this.editKey);this.styleTraces();this.panel();
     },'refresh');
     const choose=select(this.traces.map(r=>[r.styleKey,r.style.name]),this.editKey,v=>{this.editKey=v;this.panel()},true);
     choose.dataset.style='curve';name.placeholder=label(current.name);name.value=s.styles.get(this.editKey)?.name||'';name.maxLength=64;
     name.dataset.style='name';name.oninput=()=>{change('name',name.value.trim());choose.selectedOptions[0].text=current.style.name};
     row.append(field('Curve',choose),field('Legend name',name),reset);
     const colorRow=node('div','rcColors');
     const picker=node('input');picker.type='color';picker.value=current.style.color;picker.dataset.style='color';
     picker.title=t('Custom color');picker.setAttribute('aria-label',picker.title);
     picker.oninput=()=>{change('color',picker.value);mark()};
     const mark=()=>{for(const x of colorRow.querySelectorAll('[data-color]'))x.setAttribute('aria-pressed',String(current.style.color.toLowerCase()===x.dataset.color))};
     colorRow.append(node('span','',t('Color')));
     for(const [slot,color] of palette().entries()){
       const b=node('button','rcSwatch');b.type='button';b.dataset.color=color;b.style.setProperty('--swatch',color);
       b.title=color;b.setAttribute('aria-label',color);b.onclick=()=>{change('swatch',slot);picker.value=color;mark()};colorRow.append(b);
     }
     colorRow.append(picker,createButton('Auto',()=>{change('color',null);this.panel()}));mark();
     const values=(key,opts)=>{
       const el=select(opts.map(v=>[v,v+' px']),String(current.style[key]),v=>change(key,+v),true);
       el.dataset.style=key;return el;
     };
     const styles=node('div','rcFields rcStyles');
     styles.append(field('Line type',edit('line',lines,current.style.line)),field('Weight',values('width',[1,1.5,2,2.4,3,4,5])),
       field('Marker',edit('marker',marks,current.style.marker)),field('Radius',values('radius',[2,2.5,3,3.4,4,5,6,7])));
     this.editor.append(row,colorRow,styles);
   }
   axesPanel(){
     const s=this.state,fields=node('div','rcFields rcBounds'),flags=node('div','rcFlags'),c=this.spec;
     const [x,y,w,h]=this.canvas.frame||this.auto;
     const inputs=[x,x+w,y,y+h].map((v,i)=>{
       const el=node('input');el.type='number';el.step='any';el.value=Number(v.toPrecision(12)).toString();el.dataset.bound=String(i);
       fields.append(field(['X min','X max','Y min','Y max'][i],el));
       el.onkeydown=e=>{if(e.key==='Enter')apply()};return el;
     });
     const error=node('p','rcError');error.setAttribute('role','alert');
     const apply=()=>{
       const [l,r,b,t0]=inputs.map(el=>el.valueAsNumber),f=[l,b,r-l,t0-b];
       if(!validFrame(f)){error.textContent=t('Enter finite limits with each minimum below its maximum.');return}
       this.setRange(f);
     };
     fields.append(createButton('Apply',apply),createButton('Auto',()=>this.setRange(null)));
     for(const [k,title] of [['grid','Grid'],['zero','Zero lines'],['labels','Point labels'],['shade','Area fill']]){
       if((k==='labels'&&!this.traces.some(r=>r.labels?.length))||(k==='shade'&&(!c.shade||s.residual||this.count)))continue;
       const el=toggle(t(title),s[k],v=>{s[k]=v;this.draw()});el.dataset.axis=k;flags.append(el);
     }
     const size=select([10,11,12,13,14,16,18].map(n=>[n,n+' px']),s.size,v=>{s.size=+v;this.draw()},true);
     size.setAttribute('aria-label',t('Label size'));flags.append(field('Label size',size));
     this.editor.append(fields,error,flags,node('p','rcHint',t(c.equal?'Limits expand to keep equal scales.':'Drag a rectangle to zoom. Double-click to fit all visible points.')));
   }
   paint(ctx,W,H,highlight=null){
     const c=this.spec,s=this.state,p=UI.colors(),bg=c.background||p.paper;
     const contrast=readable(p.muted,bg,5);
     ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
     const size=s.size,font=(c.font||'Inter')+',"Segoe UI","Yu Gothic UI",sans-serif';
     ctx.font=size+'px '+font;
     const l=Math.min(W*.31,Math.max(size*4.8,54)),r=W-Math.max(13,size*1.4),top=14,b=H-3*size-8;
     const w=r-l,h=b-top;if(w<4||h<4)return;
     let [x0,y0,dx,dy]=this.range||this.auto;
     if(c.equal){
       const pitch=Math.max(dx/w,dy/h);
       x0-=(w*pitch-dx)/2;y0-=(h*pitch-dy)/2;dx=pitch*w;dy=pitch*h;
     }
     const X=x=>l+(x-x0)/dx*w,Y=y=>b-(y-y0)/dy*h;
     const stroke=(x,y,u,v,color,width=1)=>{
       ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
     };
     const text=(str,x,y,align,width)=>{ctx.textAlign=align;ctx.fillStyle=contrast;ctx.fillText(str,x,y,Math.max(1,width))};
     const grid=c.background?contrast+'35':p.grid;
     ctx.setLineDash([3,4]);
     const yTicks=ticks(y0,dy,Math.max(2,Math.floor(h/(size*3.1))));
     for(const [v,x] of ticks(x0,dx,Math.max(2,Math.floor(w/(size*6))))){
       const xx=X(v);
       if(s.grid)stroke(xx,top,xx,b,grid);
       const last=W-xx<ctx.measureText(x).width/2+1;
       text(x,xx,b+size+7,last?'right':'center',size*5.6);
     }
     for(const [v,y] of yTicks){
       const yy=Y(v);
       if(s.grid)stroke(l,yy,r,yy,grid);
       text(y,l-7,yy+size*.35,'right',l-size*1.75);
     }
     ctx.setLineDash([]);
     if(s.zero){
       if(x0<0&&x0+dx>0)stroke(X(0),top,X(0),b,contrast+'75');
       if(y0<0&&y0+dy>0)stroke(l,Y(0),r,Y(0),contrast+(s.residual?'bc':'75'),s.residual?1.4:1);
     }
     stroke(l,top,l,b,contrast+'55');stroke(l,b,r,b,contrast+'55');
     ctx.font='500 '+size+'px '+font;
     text(this.axes[0],(l+r)/2,H-4,'center',w);
     ctx.save();ctx.translate(size,(top+b)/2);ctx.rotate(-Math.PI/2);text(this.axes[1],0,0,'center',h+10);ctx.restore();
     ctx.save();ctx.beginPath();ctx.rect(l,top,w,h);ctx.clip();ctx.lineJoin='round';ctx.lineCap='round';
     const active=highlight?[...this.visible.filter(r=>r!==highlight),highlight]:this.visible;
     const dim=r=>highlight&&r!==highlight ? .14:1;
     if(c.links&&active.length>1){
       const ref=active.find(v=>v.anchor);
       if(ref)for(const tr of active)if(tr!==ref)for(let j=0;j<tr.data.length;j++){
         const target=tr.data[j],src=ref.data[j];if(src)stroke(X(src[0]),Y(src[1]),X(target[0]),Y(target[1]),tr.ink+'b0',1.5);
       }
     }
     const shade=c.shade&&s.shade&&!s.residual&&active.filter(r=>r.measured).length===1&&this.count===0;
     for(const tr of active){
       const e={...tr.style,color:tr.ink};ctx.globalAlpha=dim(tr);
       if(e.line==='none')continue;
       ctx.beginPath();ctx.strokeStyle=e.color;ctx.lineWidth=e.width;ctx.setLineDash(dash[e.line]);
       let start=true;
       for(const [x,y] of tr.data){
         if(!Number.isFinite(x)||!Number.isFinite(y)){start=true;continue}
         if(start){ctx.moveTo(X(x),Y(y));start=false}
         else ctx.lineTo(X(x),Y(y));
       }
       ctx.stroke();ctx.setLineDash([]);
       if(shade&&tr.measured&&tr.data.length){
         const gradient=ctx.createLinearGradient(0,top,0,b);
         gradient.addColorStop(0,e.color+'25');gradient.addColorStop(1,e.color+'03');
         ctx.lineTo(X(tr.data.at(-1)[0]),Y(0));ctx.lineTo(X(tr.data[0][0]),Y(0));ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
       }
     }
     for(const tr of active){
       ctx.globalAlpha=dim(tr);
       const e=tr.style,showLabels=s.labels&&tr.labels?.length;
       if(e.marker==='none'&&!showLabels)continue;
       for(let i=0;i<tr.data.length;i++){
         const [x,y]=tr.data[i],xx=X(x),yy=Y(y);
         if(xx<l-7||xx>r+7||yy<top-7||yy>b+7)continue;
         symbol(ctx,e.marker,xx,yy,e.radius,tr.ink,bg);
         if(showLabels&&tr.labels[i]){
           const left=xx>r-ctx.measureText(tr.labels[i]).width-10;
           text(tr.labels[i],xx+(left?-8:8),yy+4,left?'right':'left',w/3);
         }
       }
     }
     ctx.restore();
     return {X,Y,l,r,b,top,w,h,W,H,frame:[x0,y0,dx,dy]};
   }
   draw(){
     if(!this.spec||!this.visible)return;
     this.clearTip();
     const c=this.canvas,w=c.clientWidth,h=c.clientHeight;
     if(!w||!h)return;
     const scale=window.devicePixelRatio||1;
     c.width=Math.round(w*scale);c.height=Math.round(h*scale);
     const ctx=c.getContext('2d');ctx.scale(scale,scale);
     this.geom=this.paint(ctx,w,h,this.highlight);
     if(!this.geom)return;
     c.frame=this.geom.frame;
     c.setAttribute('aria-label',this.axes.join(' / ')+' · '+this.visible.map(r=>r.style.name+' ('+r.data.length+')').join(', '));
   }
   clearTip(){
     this.tip.hidden=true;this.guide.hidden=true;this.selection.hidden=true;
   }
   inspect(r,index){
     const g=this.geom;if(!g||!r?.data[index])return;
     const [x,y]=r.data[index],xx=g.X(x),yy=g.Y(y);
     if(xx<g.l-1||xx>g.r+1||yy<g.top-1||yy>g.b+1){this.clearTip();return}
     this.index=index;this.activeTrace=r;
     const out=[r.style.name,...(r.labels?.[index]?[r.labels[index]]:[]),this.axes[0]+'   '+num(x),this.axes[1]+'   '+num(y)];
     if(r.measured){
       const measured=r.measured[index],error=this.state.residual?y:y-measured;
       out.push(t('Measured')+'   '+num(measured),t(this.state.residual?'Prediction':'Residual')+'   '+num(this.state.residual?measured+error:error));
     }
     // Only pair samples that share an acquisition index. A cycle can visit the same x repeatedly.
     if(!this.state.residual&&!r.measured){
       const linked=this.visible.filter(model=>model.sampleKey===r.key&&model.data[index]?.[0]===x);
       for(const model of linked.slice(0,3)){
         const yfit=model.data[index][1];
         out.push(model.style.name+'   '+num(yfit),t('Residual')+'   '+num(yfit-y));
       }
     }
     const tip=this.tip;tip.textContent=out.join('\n');tip.hidden=false;
     tip.style.left=Math.max(0,Math.min(g.W-tip.offsetWidth,xx+(xx>g.W/2?-tip.offsetWidth-11:11)))+'px';
     tip.style.top=Math.max(0,Math.min(g.H-tip.offsetHeight,yy-45))+'px';
     this.guide.hidden=false;this.guide.style.left=xx+'px';this.guide.style.top=g.top+'px';this.guide.style.height=g.h+'px';
     this.guide.style.setProperty('--pos',(yy-g.top)+'px');this.guide.style.color=r.ink;
   }
   bind(){
     const c=this.canvas,point=e=>{
       const g=this.geom,b=c.getBoundingClientRect();
       return [Math.min(g.r,Math.max(g.l,e.clientX-b.left)),Math.min(g.b,Math.max(g.top,e.clientY-b.top))];
     };
     const nearest=([px,py])=>{
       const g=this.geom;let best=Infinity,trace,idx;
       for(const tr of this.visible)for(let i=0;i<tr.data.length;i++){
         const [x,y]=tr.data[i],xx=g.X(x),yy=g.Y(y);
         if(xx<g.l-1||xx>g.r+1||yy<g.top-1||yy>g.b+1)continue;
         const dist=(xx-px)**2+(yy-py)**2;
         if(dist<=best){best=dist;trace=tr;idx=i}
       }
       if(trace)this.inspect(trace,idx);else this.clearTip();
     };
     c.onpointermove=e=>{
       if(!this.geom)return;
       const pos=point(e);
       if(!this.drag){nearest(pos);return}
       const [x,y]=this.drag,[a,b]=pos,sel=this.selection;
       sel.hidden=false;
       Object.assign(sel.style,{left:Math.min(x,a)+'px',top:Math.min(y,b)+'px',width:Math.abs(a-x)+'px',height:Math.abs(b-y)+'px'});
     };
     c.onpointerdown=e=>{
       if(!this.geom||e.button!==0)return;
       if(e.pointerType==='touch'){nearest(point(e));return}
       this.clearTip();this.drag=point(e);c.setPointerCapture(e.pointerId);
     };
     c.onpointerup=e=>{
       if(!this.drag)return;
       const [x,y]=this.drag,[a,b]=point(e),g=this.geom,[x0,y0,w,h]=g.frame;
       this.drag=null;this.clearTip();
       if(Math.abs(x-a)<9||Math.abs(y-b)<9){nearest([a,b]);return}
       const f=[x0+w*(Math.min(x,a)-g.l)/g.w,y0+h*(g.b-Math.max(y,b))/g.h,w*Math.abs(x-a)/g.w,h*Math.abs(y-b)/g.h];
       if(validFrame(f))this.setRange(f);
     };
     c.onpointercancel=()=>{this.drag=null;this.clearTip()};
     c.onpointerleave=e=>{if(!this.drag&&e.pointerType!=='touch')this.clearTip()};
     c.onblur=()=>this.clearTip();
     c.ondblclick=()=>this.setRange(null);
     c.onkeydown=e=>{
       if(e.key==='Escape'){this.drag=null;this.clearTip();return}
       if(e.key==='Home'){e.preventDefault();this.setRange(null);return}
       if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
       e.preventDefault();
       let r=this.visible.includes(this.activeTrace)?this.activeTrace:this.visible.find(v=>v.measured)||this.visible[0];
       const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
       if(['ArrowUp','ArrowDown'].includes(e.key))r=this.visible[(this.visible.indexOf(r)+this.visible.length+step)%this.visible.length];
       const start=Math.min(r.data.length-1,Math.max(0,this.index+(['ArrowLeft','ArrowRight'].includes(e.key)?step:0)));
       for(let i=0;i<r.data.length;i++){
         const j=(r.data.length+start+step*i)%r.data.length,[x,y]=r.data[j],g=this.geom;
         if(g.X(x)>=g.l&&g.X(x)<=g.r&&g.Y(y)>=g.top&&g.Y(y)<=g.b){this.inspect(r,j);break}
       }
     };
   }
   image(){
     const c=this.spec,p=UI.colors(),W=Math.max(this.canvas.clientWidth,600),H=Math.max(this.canvas.clientHeight,320);
     const image=node('canvas'),ctx=image.getContext('2d');
     const font='13px "Segoe UI","Yu Gothic UI",sans-serif';ctx.font=font;
     let x=18,y=81;
     const positions=this.visible.map(r=>{
       const width=Math.min(W-36,ctx.measureText(r.style.name).width+57);
       if(x>18&&x+width>W-18){x=18;y+=23}
       const pos=[x,y];x+=width;return pos;
     });
     const offset=y+18,total=H+offset+18;
     const scale=Math.min(2,12000/total,10000/W);
     image.width=Math.ceil(W*scale);image.height=Math.ceil(total*scale);ctx.scale(scale,scale);
     ctx.fillStyle=p.paper;ctx.fillRect(0,0,W,total);
     ctx.strokeStyle=p.line;ctx.lineWidth=1;ctx.strokeRect(.5,.5,W-1,total-1);
     ctx.fillStyle=p.ink;ctx.font='600 18px "Segoe UI","Yu Gothic UI",sans-serif';
     ctx.fillText(label(c.title)+(this.state.residual?' · '+t('Residuals'):''),18,27,W-36);
     ctx.font=font;ctx.fillStyle=p.muted;
     const source=document.getElementById('status')?.textContent;
     ctx.fillText([source,c.subtitle?label(c.subtitle):'',this.state.residual?t('Residual = prediction − measurement'):'',this.range?t('Custom axis limits'):''].filter(Boolean).join('  ·  '),18,51,W-36);
     this.visible.forEach((r,i)=>{
       const [a,b]=positions[i];swatch(ctx,r.style,a,b-4,p.paper);
       ctx.fillStyle=p.ink;ctx.fillText(r.style.name,a+35,b,W-a-55);
     });
     ctx.translate(12,offset);this.paint(ctx,W-24,H);return image;
   }
   download(){
     const a=node('a');a.href=this.image().toDataURL('image/png');a.download=this.spec.filename||this.canvas.id+'.png';a.click();
   }
 }
 const get=id=>{const el=document.getElementById(id);return el.plotter||new Chart(el)};
 return {get,set:(id,spec)=>get(id).set(spec),pair,prediction,autoLines,autoMarks,groupColor};
})();
