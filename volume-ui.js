'use strict';
(()=>{
 const help={
  hydro:'Use positive pressure and the corrected volume ratio V/V₀. Begin at 0 MPa and J = 1.',
  loss:'Use positive pressure. Enter apparent volume loss and the signed system contribution to subtract at each pressure, both in mm³.',
  die:'Use positive compression force and local piston travel. Enter measured parasitic force and displacement to subtract from each reading. This assumes complete fill and a rigid bore.',
  lateral:'Use simultaneous axial, width and thickness engineering strains as signed fractions in a uniform region. Include the zero state.'
 };
 const ids=['volume','diameter','height','G','limit'];
 let result,synthetic=true;
 const mode=()=>$('mode').value;
 const drafts=new Map();
 let active=mode();
 function sync(){
   const m=mode();
   $('cell').hidden=m!=='loss';$('die').hidden=m!=='die';$('window').hidden=m==='lateral';
   $('data').placeholder=Volume.headers[m];put('help',help[m]);
   $('template').href='templates/volume_'+m+'.csv';
   $('chart').setAttribute('aria-label',m==='lateral'?'Volume change over axial strain':'Pressure or axial stress against volume loss');
 }
 function run(){
   try{
     const m=mode(),die=m==='die',lat=m==='lateral';
     result=Volume.analyze($('data').value,{kind:m,capacity:$('machine').value,...Object.fromEntries(ids.map(k=>[k,number(k)]))});
     const r=result;
     clearView();begin(synthetic);
     $('keyword').hidden=r.bulk==null;
     put('warning',r.warnings.join(' '));put('parameters','');
     if(lat){
       put('title','Local volume change');put('result','Lateral strain check');
       Charts.set('chart',{scope:m,title:'Local volume change',x:'Axial strain · %',y:'Volume change · %',
         traces:[{key:'lateral',name:'Measured',data:r.points.map(p=>[100*p.a,100*(p.J-1)]),marker:'circle',color:1}]});
       stats([['Largest signed change by magnitude',fmt(100*(r.max.J-1))+'%'],['At axial strain',fmt(r.max.a*100)+'%'],['J at that point',fmt(r.max.J)]]);
       put('note','J is the product of three measured stretches. Verify lateral resolution and out-of-plane motion. A change can reflect damage, void growth or local measurement error.');
     }else{
       const p=r.points.at(-1);
       put('title',die?'Closed-die axial response':'Hydrostatic compression');
       Charts.set('chart',{scope:m,title:die?'Closed-die axial response':'Hydrostatic compression',
          x:die?'Apparent volume loss · %':'Volume loss · %',y:die?'Axial stress · MPa':'Pressure · MPa',
          traces:[{key:'measured',name:'Measured',data:r.points.map(q=>[100*q.x,q.p]),line:'none',color:1,marker:'circle'},
            {key:'slope',name:'Initial slope',data:[[0,0],[100*r.last.x,r.slope*r.last.x]]}]});
       stats([[die?'Apparent M · MPa':'Candidate K₀ · MPa',fmt(r.slope)],['Initial RMS · MPa',fmt(r.rms)],['Secant spread',fmt(100*r.spread)+'%'],['Final loss',fmt(100*p.x)+'%'],['Max |residual| · MPa',fmt(Math.abs(r.largest.residual))]]);
       put('result',die?'Confinement check':'Abaqus compressibility');
       put('note',die?'Use this force curve to check a model of the complete cell. The ideal M − 4G₀/3 estimate assumes small strains and zero transverse strain.':'Review the fit window and compare independent specimens before entering a representative K₀ in Rubber or Cycles & time. The volumetric data export is for compatible test-data input decks only. Keep it separate from coefficient cards.');
       put('parameters',die?'Raw peak = '+fmt(r.peak)+' N\nBore area = '+fmt(r.area)+' mm²'+(r.estimate==null?'':'\nIdealized K estimate = '+fmt(r.estimate)+' MPa'):'K₀ candidate = '+fmt(r.bulk)+' MPa\nD₁ or D = '+fmt(r.D)+' MPa⁻¹');
     }
     tab('values',Volume.table(r).slice(0,101));
   }catch(e){fail(e)}
 }
 function demo(){
   synthetic=true;$('file').value='';$('data').value=Volume.demo(mode());
   const values={hydro:{limit:10},loss:{volume:1000,limit:10},die:{height:10,diameter:10,G:1,limit:10},lateral:{}};
   for(const k of ids)$(k).value=values[mode()][k]??'';
   sync();run();
 }
 function local(){if(synthetic)for(const k of ids)$(k).value='';synthetic=false}
 watch(el=>{if(el.id==='data')local()});
 $('mode').onchange=()=>{
   drafts.set(active,{data:$('data').value,synthetic,values:ids.map(k=>$(k).value)});
   active=mode();const draft=drafts.get(active);$('file').value='';sync();clearView();
   if(draft){
     $('data').value=draft.data;synthetic=draft.synthetic;ids.forEach((id,j)=>$(id).value=draft.values[j]);
     if(synthetic)run();
   }else if(synthetic)demo();
   else{$('data').value='';for(const k of ids)$(k).value=''}
 };
 importFile('file','data',local);
 $('run').onclick=run;$('demo').onclick=demo;
 $('download').onclick=()=>save((synthetic?'demo_':'')+result.kind+'_volume.csv',Volume.table(result).map(a=>a.join(',')).join('\n')+'\n');
 $('keyword').onclick=()=>save((synthetic?'demo_':'')+'volumetric_data.inc',Volume.keyword(result,synthetic));
 demo();
})();
