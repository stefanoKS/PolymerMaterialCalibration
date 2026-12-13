'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=document.documentElement,header=document.querySelector('header');
 const page=location.pathname.split('/').pop().replace(/\.html$/,'')||'index';
 const {t,icon}=UI;
 const items=[
   ['Calibration',[
     ['index','Rubber','rubber','Fit hyperelastic models to measured stress and strain.'],
     ['history','Cycles & time','history','Identify Mullins softening and viscoelasticity from separate tests.'],
     ['volume','Volume change','volume','Check compressibility using pressure, travel or local strain.'],
     ['metal','Metal','metal','Estimate elastic constants and build a plastic hardening table.']]],
   ['Validation',[
     ['correlate','CLD & shape','correlate','Compare force and tracked positions at the same deflection.'],
     ['forces','Part forces','forces','Compare assembly forces across loading, dwell and release.']]],
   ['Workspace',[
     ['prepare','Prepare data','prepare','Convert machine readings to nominal stress and strain.'],
     ['records','Table editor','records','Edit a working copy, inspect the plot and save the processing steps.'],
     ['lab','Lab tools','lab','Inspect legacy files, convert measurements and check model predictions.'],
     ['materials','Material library','materials','Choose a fitting method and combine reviewed Abaqus definitions.']]],
   ['Reference',[
     ['guide','Lab guide','guide',''],['coverage','Feature map','coverage','Review in-house coverage of the original application.']]]
 ];
 root.dataset.page=page;
 header.id='top';
 header.innerHTML='<div class="side" id="sidebar"><div class="brand"><svg class="mark" viewBox="0 0 36 36" aria-hidden="true"><path fill="#578dfd" d="M1 25 18 16 35 25 18 34Z"/><path fill="#5ac4ee" d="M1 18 18 9 35 18 18 27Z"/><path fill="#71edcc" fill-rule="evenodd" d="M1 11 18 2 35 11 18 20ZM11 11 18 7.2 25 11 18 14.8Z"/></svg><span>Rubber Calib</span><button id="hideNav" class="iconbtn" aria-label="Close navigation" data-icon="close"></button></div><nav id="navigation" aria-label="Workspaces"></nav><div class="local"><span class="signal"></span><span>Offline</span><small>v0.8</small></div></div>'+
  '<div id="shade" hidden></div><div class="toolbar"><button class="iconbtn" id="menu" aria-expanded="false" aria-controls="sidebar" aria-label="Open navigation" data-icon="menu"></button><button class="iconbtn" id="collapse" aria-label="Toggle sidebar" title="Toggle sidebar" data-icon="panel" aria-pressed="false"></button><div class="crumb"><span id="sectionName"></span><span data-icon="next"></span><strong id="viewName"></strong></div><div class="preferences"><button id="finder" aria-label="Find a tool" aria-keyshortcuts="Control+k" data-icon="search"><span>Find a tool</span><kbd>Ctrl K</kbd></button><div class="switcher" id="language" role="group" aria-label="Language" data-raw><button value="en" lang="en" aria-label="English">EN</button><button value="ja" lang="ja" aria-label="日本語">日本語</button></div><div class="switcher" id="theme" role="group" aria-label="Appearance"><button value="light" aria-label="Light mode" title="Light mode" data-icon="sun"></button><button value="dark" aria-label="Dark mode" title="Dark mode" data-icon="moon"></button></div><a class="iconbtn" id="helpLink" href="guide.html" title="Lab guide" aria-label="Lab guide" data-icon="help"></a></div></div>';
 const pages=new Map();
 for(const [group,links] of items){
   const title=document.createElement('div');title.className='group';title.textContent=group;$('navigation').append(title);
   for(const [id,label,glyph,desc] of links){
     const tab=page==='index'&&['index','forces'].includes(id);
     const link=document.createElement(tab?'button':'a');
     const caption=document.createElement('span');caption.textContent=label;
     link.title=label;link.setAttribute('aria-label',label);
     link.append(icon(glyph),caption);
     if(tab)link.id=id==='index'?'material':'forces';
     else link.href=id==='forces'?'index.html#forces':id+'.html';
     if(id===page)link.setAttribute('aria-current','page');
     $('navigation').append(link);pages.set(id,{group,label,desc,link,glyph});
   }
 }
 $('collapse').onclick=()=>{
   const on=root.classList.toggle('railSmall');
   $('collapse').setAttribute('aria-pressed',String(on));
 };
 // The finder proxies the real navigation buttons so tab state and offline links are preserved.
 function finder(){
   if($('toolFinder'))return;
   const box=document.createElement('dialog');
   box.id='toolFinder';box.setAttribute('aria-label',t('Find a tool'));
   box.innerHTML='<div><input type="search" id="toolQuery" autocomplete="off" autofocus><kbd>Esc</kbd></div><section id="toolResults"></section>';
   box.firstChild.prepend(icon('search'));
   document.body.append(box);
   const input=$('toolQuery'),list=$('toolResults');
   input.placeholder=t('Find a tool');input.setAttribute('aria-label',input.placeholder);
   const aliases={history:'mullins prony dma relaxation 粘弾性 マリンス 緩和',index:'yeoh ogden mooney EPDM rubber arruda',volume:'bulk pressure hydrostatic K 体積弾性率',lab:'friction 摩擦 mcal skin',correlate:'weatherstrip シール',metal:'plastic steel hardening 塑性'};
   function filter(){
     const query=input.value.trim().toLowerCase();
     list.replaceChildren();
     for(const [id,{group,label,desc,link,glyph}] of pages){
       if(![id,group,label,desc,aliases[id],Japanese.text(label),Japanese.text(desc)].join(' ').toLowerCase().includes(query))continue;
       const b=document.createElement('button'),part=document.createElement('small');
       b.type='button';part.textContent=t(group);
       b.append(icon(glyph),document.createTextNode(t(label)),part);
       b.onclick=()=>{box.close();link.click();};list.append(b);
     }
     if(!list.children.length)list.textContent=t('No matching tools');
   }
   input.oninput=filter;
   box.addEventListener('keydown',e=>{
     if(e.key==='Escape'){e.stopPropagation();e.preventDefault();box.close();return}
     if(e.key==='Enter'&&e.target===input){e.preventDefault();list.querySelector('button')?.click()}
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
       e.preventDefault();
       const choices=[input,...list.querySelectorAll('button')];
       choices[(choices.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length].focus();
     }
   });
   box.onclick=e=>{if(e.target===box)box.close()};
   box.onclose=()=>box.remove();
   filter();box.showModal();
 }
 $('finder').onclick=finder;
 document.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();finder()}
 });
 const lead=document.querySelector('.lead');
 if(lead){
   const desc=document.createElement('p');desc.id='intro';lead.firstElementChild.append(desc);
   const badge=lead.querySelector('.tag');
   if(badge){
     const title=lead.querySelector('h1'),row=document.createElement('div');
     row.className='titleRow';title.before(row);row.append(title,badge);
   }
 }
 function updatePage(){
   const current=page==='index'&&$('forces').getAttribute('aria-pressed')==='true'?'forces':page;
   const item=pages.get(current);if(!item)return;
   if(page==='index')for(const k of ['index','forces']){
     const {link}=pages.get(k);if(current===k)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
   }
   $('sectionName').textContent=item.group;$('viewName').textContent=item.label;
   if($('intro'))$('intro').textContent=item.desc;
   document.title=t(item.label)+' · Rubber Calib';
 }
 updatePage();
 if(page==='index'){
   new MutationObserver(updatePage).observe($('forces'),{attributes:true,attributeFilter:['aria-pressed']});
   const tools=$('projectTools');if(tools)lead.append(tools);
   document.addEventListener('click',e=>{if(tools?.open&&!tools.contains(e.target))tools.open=false});
 }
 for(const toggle of document.querySelectorAll('button.guideJA')){
   toggle.onclick=()=>{
     const open=toggle.getAttribute('aria-expanded')!=='true';
     toggle.setAttribute('aria-expanded',String(open));
     toggle.textContent=open?'英語の全文を閉じる':'英語の全文を表示';
   };
 }
 const mode=matchMedia('(max-width: 1000px)');
 function menu(on,returnFocus=false){
   const open=mode.matches&&on;
   header.classList.toggle('open',open);$('shade').hidden=!open;
   $('menu').setAttribute('aria-expanded',String(open));
   $('sidebar').inert=mode.matches&&!open;
   document.querySelector('main').inert=open;
   document.querySelector('.toolbar').inert=open;
   if(open)$('hideNav').focus();else if(returnFocus)$('menu').focus();
 }
 $('menu').onclick=()=>menu(true);
 $('hideNav').onclick=$('shade').onclick=()=>menu(false,true);
 $('navigation').addEventListener('click',e=>{if(e.target.closest('button,a'))menu(false,mode.matches)});
 mode.addEventListener('change',()=>menu(false));menu(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){
   if(header.classList.contains('open'))menu(false,true);
   if($('projectTools')?.open){$('projectTools').open=false;$('projectTools').querySelector('summary').focus()}
 }});
 for(const node of document.querySelectorAll('[data-icon]'))node.prepend(icon(node.dataset.icon));
 for(const field of document.querySelectorAll('input[type=file]')){
   const big=field.classList.contains('upload');
   const box=document.createElement('span');box.className=big?'uploadBox big':'uploadBox';
   const name=document.createElement('span');name.className='fileName';name.setAttribute('data-raw','');
   const hint=document.createElement('span');hint.className='uploadHint';
   if(big){
     hint.innerHTML='<strong>Drop a CSV file or <em>browse</em></strong><small>CSV, TSV or TXT · up to 8 MB</small>';
   }else hint.textContent=field.multiple?'Choose files':'Choose file';
   field.before(box);box.append(icon('upload'),hint,name,field);
   field.addEventListener('change',()=>{
     name.textContent=field.files.length?[...field.files].map(f=>f.name).join(', '):'';
     box.classList.toggle('loaded',!!name.textContent);
   });
   for(const event of ['dragenter','dragleave','drop'])field.addEventListener(event,()=>box.classList.toggle('drag',event==='dragenter'));
 }
 // Application resets can clear file controls without firing a change event.
 const clearNames=()=>{
   for(const el of document.querySelectorAll('.uploadBox.loaded input')){
     if(el.files.length)continue;
     el.parentElement.classList.remove('loaded');
     el.parentElement.querySelector('.fileName').textContent='';
   }
 };
 document.addEventListener('click',clearNames);
 document.addEventListener('change',clearNames);
 new MutationObserver(clearNames).observe(document.querySelector('main'),{childList:true,subtree:true});
 // Display strings stay separate from field values, filenames, material keywords and numeric tables.
 const originals=new WeakMap(),attributes=new WeakMap();
 const raw=['script','style','code','[data-raw]','.guideText','#printnote','#readout','#card:not(.hasError)','#coordinates td:first-child',
   '[data-page=records] :is(#table,#column option,#x option,#y option)',
   '[data-page=materials] #list td:is(:first-child,:nth-child(2),:nth-child(3))',
   '[data-page=lab] :is(table,#case option[value]:not([value=params]))',
   '[data-page=correlate] #scores td:first-child button'].join(',');
 const attrs=['aria-label','placeholder','title','alt'];
 function localize(node){
   if(node.nodeType===3){
     const parent=node.parentElement;
     if(!parent||parent.tagName==='TEXTAREA'||!node.data.trim()||parent.closest(raw))return;
     if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.text;
     const last=originals.get(node),source=last&&last.display===node.data?last.source:node.data;
     const display=t(source);
     if(source!==display||last)originals.set(node,{source,display});
     if(display!==node.data)node.data=display;
     return;
   }
   if(node.nodeType!==1||node.matches(raw))return;
   for(const key of attrs){
     if(!node.hasAttribute(key))continue;
     let data=attributes.get(node);if(!data){data={};attributes.set(node,data)}
     const value=node.getAttribute(key),last=data[key],source=last?.display===value?last.source:value;
     const display=t(source);data[key]={source,display};
     if(display!==value)node.setAttribute(key,display);
   }
   if(node.tagName!=='TEXTAREA')for(const child of node.childNodes)localize(child);
 }
 const observer=new MutationObserver(records=>{
   for(const change of records){
     if(change.type==='childList'){for(const n of change.addedNodes)if(n.isConnected)localize(n)}
     else if(change.target.isConnected)localize(change.target);
   }
 });
 function display(){
   for(const k of ['language','theme'])for(const b of $(k).children){
     const key=k==='theme'?'theme':'lang';
     b.setAttribute('aria-pressed',String(b.value===(key==='lang'?root.lang:root.dataset.theme)));
     b.onclick=()=>UI.set(key,b.value);
   }
   updatePage();localize(document.body);
   document.querySelectorAll('canvas').forEach(el=>el.draw?.());
 }
 display();
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 window.addEventListener('rc-display',display);
 window.addEventListener('storage',e=>{
   if(e.key==='rc.lang'&&['en','ja'].includes(e.newValue))root.lang=e.newValue;
   else if(e.key==='rc.theme'&&['light','dark'].includes(e.newValue))root.dataset.theme=e.newValue;
   else return;
   display();
 });
 // Pass presentation settings between offline pages even where file storage is isolated.
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href]');if(!a||a.hasAttribute('download')||location.protocol!=='file:')return;
   const url=new URL(a.href,location.href);
   if(url.protocol!=='file:'||url.pathname===location.pathname||!url.pathname.endsWith('.html'))return;
   if(root.lang==='en'&&root.dataset.theme==='light'&&!location.search)return;
   const prior=a.getAttribute('href');
   url.searchParams.set('lang',root.lang);url.searchParams.set('theme',root.dataset.theme);
   a.href=url.href;setTimeout(()=>a.setAttribute('href',prior),0);
 },true);
})();
