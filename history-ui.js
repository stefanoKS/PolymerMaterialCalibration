'use strict';
(()=>{
 let result,text,synthetic;
 for(const [id,name] of Object.entries(Rubber.titles))$('law').add(new Option(name,id));
 const write=(file,table)=>save(file,table.map(r=>r.join(',')).join('\n')+'\n');
 function equilibrium(){
   const id=$('series').value,series=new Map();
   for(const r of result.table.slice(1)){
     if(!series.has(r[0]))series.set(r[0],{key:r[0],name:r[0],raw:true,base:r[0]===id,mode:r[1],points:[]});
     series.get(r[0]).points.push([r[4],r[5],r[8]]);
   }
   const shear=series.get(id).mode==='shear';
   const entries=Array.from(series.values());
   for(const item of entries)item.blocked=(item.mode==='shear')!==shear;
   Charts.set('chart',{scope:shear?'shear':'normal',focus:id,title:'Equilibrium response',subtitle:()=>id,
     x:shear?'Shear strain · fraction':'Engineering strain · fraction',y:shear?'Shear stress · MPa':'Nominal stress · MPa',
     residual:'MPa',sets:[{name:'Test series',items:entries}],
     hint:'Paths follow acquisition order, including unloading and reloading.',
     make:selected=>selected.flatMap((o,i)=>Charts.pair(o.key,selected.length>1?()=>o.name:null,o.points,i,'Equilibrium model'))});
 }
 function shear(){
   const sp=result.spectrum,dma=$('source').value==='dma';
   $('response').hidden=!sp;
   if(!sp)return;
   const rows=sp.table.slice(1),q=$('quantity').selectedIndex+1;
   $('quantity').hidden=!dma;
   const parts=['Storage','Loss'].map((name,i)=>({key:name,name,k:i+1,base:q===i+1}));
   Charts.set('timeplot',{scope:dma?'dma':'relaxation',focus:String(q),title:'Shear spectrum',
     subtitle:dma?parts[q-1].name:'Shear ramp and relaxation',x:dma?'log₁₀ frequency · Hz':'Time · s',
     y:dma?'Modulus · MPa':'Shear stress · MPa',residual:'MPa',
     sets:dma?[{name:'Modulus',items:parts}]:[],
     make:(selected=[{key:'shear',k:2}])=>selected.flatMap(({key,name,k},i)=>Charts.pair(key,name,
       rows.map(r=>[dma?Math.log10(r[0]):r[0],r[k],r[dma?k+2:3]]),i,'Prony prediction'))});
   stats([['G₀ · MPa',fmt(sp.G)],['G∞ · MPa',fmt(sp.eq)],['RMS · MPa',fmt(sp.score.rmse)],['Terms',sp.terms.length]],'params');
 }
 function run(){
   try{
     const type=$('source').value;
     const sp=type==='off'?null:Lab[type==='dma'?'dynamic':'relaxation']($('rate').value,$('times').value.split(',').map(Number));
     result=HistoryFit.solve($('csv').value,$('law').value,$('damage').checked,sp);
     text=HistoryFit.card(result,$('name').value,number('bulk'),synthetic);
     clearView();begin(synthetic);
     const {law,damage:d,warnings,table}=result;
     put('card',text);put('warning',warnings.join(' '));
     const rows=[['G∞ backbone · MPa',fmt(law.G)],['Virgin fit · %',fmt(law.fit)],['Virgin check · %',fmt(law.check)]];
     if(d)rows.push(['r',fmt(d.r)],['m · MPa',fmt(d.m)],['β',fmt(d.beta)],['Cycle fit RMS · MPa',fmt(d.fit)],['Cycle check RMS · MPa',fmt(d.check)]);
     stats(rows);
     put('note',d?'Softening uses the highest previous energy in each series. Check hysteresis and residual strain independently.':'Virgin envelope only. The equilibrium curve retraces on unloading.');
     const names=new Map(table.slice(1).map(r=>[r[0],r[2]]));
     $('series').replaceChildren(...Array.from(names,([id,role])=>new Option(id+' · '+role,id)));
     equilibrium();shear();
   }catch(e){fail(e)}
 }
 function updateSource(){
   $('time').hidden=$('source').value==='off';
   $('timefile').value='';
   $('rate').value=synthetic&&$('source').value!=='off'?HistoryFit[$('source').value]:'';
 }
 function local(id){
   if(!synthetic)return;
   synthetic=false;
   $(id==='rate'?'csv':'rate').value='';
   $('times').value='';$('bulk').value='';
 }
 function demo(){
   synthetic=true;$('csv').value=HistoryFit.example();$('file').value='';$('name').value='EPDM_HISTORY';
   $('bulk').value='';$('source').value='relaxation';$('law').value='neo';$('damage').checked=true;
   $('times').value=HistoryFit.times.join(',');updateSource();run();
 }
 watch(el=>{if(['csv','rate'].includes(el.id))local(el.id);if(el.id==='source')updateSource()});
 importFile('file','csv',()=>local('csv'));importFile('timefile','rate',()=>local('rate'));
 $('series').onchange=equilibrium;$('quantity').onchange=shear;
 $('historySave').onclick=()=>write('equilibrium_predictions.csv',result.table);
 $('rateSave').onclick=()=>write('shear_predictions.csv',result.spectrum.table);
 $('save').onclick=()=>save('material.inp',text);
 $('run').onclick=run;$('demo').onclick=demo;demo();
})();
