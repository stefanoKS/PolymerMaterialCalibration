'use strict';
const $=id=>document.getElementById(id);
const put=(id,value)=>$(id).textContent=value;
const number=id=>$(id).value.trim()===''?null:Rubber.numeric($(id).value.trim(),id);
const fmt=x=>x==null?'—':Number(x.toPrecision(5)).toString();
const save=(name,text)=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
function stats(rows,id='stats'){
 $(id).replaceChildren(...rows.map(([l,v])=>{
   const d=document.createElement('div'),s=document.createElement('small'),b=document.createElement('b');
   s.textContent=l;b.textContent=v;d.append(s,b);return d;
 }));
}
function tab(id,rows){
 $(id).replaceChildren();
 for(const [i,row] of rows.entries()){
   const tr=$(id).insertRow();
   for(const v of row){
     const el=document.createElement(i?'td':'th');
     if(v instanceof Node)el.append(v);else el.textContent=typeof v==='number'?fmt(v):v;
     tr.append(el);
   }
 }
}
function clearView(msg='Inputs changed · recalculate'){
 put('error','');$('out').hidden=true;
 put('status',msg);
 if($('exports'))$('exports').hidden=true;
}
function begin(synthetic){
 put('status',synthetic?'Synthetic example':'Local data · review required');
 $('status').classList.toggle('real',!synthetic);
 $('out').hidden=false;
 if($('exports'))$('exports').hidden=false;
}
function fail(e){
 clearView('Check input');put('error',e.message);
}
function watch(onEdit){
 document.querySelectorAll('aside input:not([type=file]),aside textarea,aside select').forEach(el=>{
  el.addEventListener('input',()=>{clearView();if(onEdit)onEdit(el)});
 });
}
function importFile(id,area,change){
 $(id).onchange=async()=>{
   const f=$(id).files[0];if(!f)return;
   clearView('Loading file…');
   try{const raw=await f.text();if(f!==$(id).files[0])return;$(area).value=raw;change(raw)}
   catch(e){fail(e)}
 };
}
