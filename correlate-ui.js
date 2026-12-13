'use strict';
(()=>{
 let data,all,current,ref;
 const keys=['unit','factor','target','lt','ls','ft','st'];
 function showUnits(){
   $('lengths').hidden=$('unit').value==='N';
   put('funit','Force · '+$('unit').value);
 }
 function cases(){
   return [{name:'Candidates',items:all.map((v,i)=>({key:'case/'+v.name,name:v.name,raw:true,entry:v,base:v===current}))}];
 }
 function shape(){
   const r=current.result,s=r.stations[$('station').selectedIndex],plane=$('plane').value;
   const idx=[...plane].map(c=>'XYZ'.indexOf(c)),project=p=>idx.map(i=>p[i]);
   Charts.set('shape',{scope:'shape/'+plane,focus:s.d,title:'Tracked shape',subtitle:()=>plane+' · '+fmt(s.d)+' mm',
     x:plane[0]+' · mm',y:plane[1]+' · mm',equal:true,links:true,sets:cases(),
     note:()=>UI.t('Primary metrics')+' · '+current.name,hint:'Connectors join the same marker at the same deflection.',
     make:selected=>[
       {key:'test',name:'Measured',data:s.points.map(p=>project(p.x)),anchor:true,color:1,marker:'circle',radius:4,line:'none'},
       ...selected.map((o,i)=>{
         const markers=new Map(o.entry.result.stations.find(v=>v.d===s.d).points.map(p=>[p.id,p.y]));
         return {key:o.key,name:()=>o.name,data:s.points.map(p=>project(markers.get(p.id))),
           labels:!i&&s.points.length<=20?s.points.map(p=>p.id):[],marker:['disc','diamond','triangle','square','cross'][i%5],
           line:'none',color:[0,2,3,4,5,6,7][i%7],radius:3};
       })
     ]});
   stats([['Station RMS · mm',fmt(s.rms)],['Loaded RMS · mm',fmt(r.shape)],['Worst marker · all stations',r.far.id+' at '+fmt(r.far.d)+' mm'],['Max error · mm',fmt(r.far.dist)]],'params');
   put('explain',ref.dim+'D distances · '+s.points.length+' points');
   tab('coordinates',[['Point','Reference · mm','Abaqus · mm','Error · mm'],...s.points.slice(0,100).map(p=>[p.id,p.x.map(fmt).join(', '),p.y.map(fmt).join(', '),p.dist])]);
 }
 function show(i){
   current=all[i];const r=current.result;
   Array.from($('scores').rows).forEach((row,k)=>row.classList.toggle('chosen',k===i+1));
   put('plotTitle','CLD · '+current.name);
   const scale=r.unit==='N'?1:number('lt');
   Charts.set('chart',{scope:'force/'+r.unit,focus:current.name,title:'Load–deflection',subtitle:()=>current.name,
     x:'Deflection · mm',y:'Force · '+r.unit,residual:r.unit,sets:cases(),note:()=>UI.t('Primary metrics')+' · '+current.name,
     hint:'The force comparison uses the selected unit and each simulation’s deflection points.',
     make:selected=>[
       {key:'measured',name:'Measured',data:ref.a.map(p=>[p.d,p.f/scale]),color:1,marker:'circle',width:1.5},
       ...selected.map((o,j)=>Charts.prediction(o.key,()=>o.name,o.entry.result.curve.map(p=>[p.d,p.y,p.f]),[0,2,3,4,5,6,7][j%7],j))
     ]});
   stats([['CLD RMS · '+r.unit,fmt(r.rms)],['RMS / test peak',fmt(r.pct)+'%'],['Target at '+fmt(r.end.d)+' mm',fmt(r.end.y)+' → '+fmt(r.end.f)+' '+r.unit],['Peak · '+r.unit,fmt(r.testPeak.y)+' → '+fmt(r.simPeak.f)],['Peak shift · mm',fmt(r.simPeak.d-r.testPeak.d)],['Worst Δ · '+r.unit,fmt(r.worst.e)+' at '+fmt(r.worst.d)+' mm']]);
   $('station').replaceChildren(...r.stations.map(s=>new Option(fmt(s.d)+' mm')));
   $('station').selectedIndex=r.stations.length-1;$('plane').hidden=ref.dim===2;$('plane').selectedIndex=0;shape();
 }
 function run(){
   try{
     clearView();
     if(!data?.test||!data?.cases?.length)throw Error('Choose a test and one or more simulations.');
     const opts={perLength:$('unit').value==='N/mm',testLength:number('lt'),modelLength:number('ls'),factor:number('factor'),target:number('target'),forceTol:number('ft'),shapeTol:number('st')};
     ref=Correlation.parse(data.test);
     all=data.cases.map(({name,csv})=>{
       try{return {name,result:Correlation.compare(ref,Correlation.parse(csv),opts)}}
       catch(e){throw Error(name+' · '+e.message)}
     }).sort((a,b)=>a.result.score-b.result.score);
     begin(data.demo);
     // Check the original test force before per-length normalization or any FE multiplier.
     const peakN=ref.a.reduce((p,r)=>Math.max(p,Math.abs(r.f)),0);
     put('machineNote',peakN>=5000?'Test force reaches or exceeds 5 kN. Review both machine limits.':
       peakN>=500?'Test force reaches or exceeds 500 N. Review the 5 kN setup.':'');
     if(data.demo)put('status','Analytical example · Abaqus 2024');
     tab('scores',[['Candidate','RMS · '+$('unit').value,'RMS · mm','Max ratio','Both RMS'],...all.map(({name,result:r},i)=>{
        const b=document.createElement('button');b.className='link';b.textContent=name;b.onclick=()=>show(i);
        return [b,r.rms,r.shape,r.score,r.within?'Within':'Outside'];
     })]);show(0);
   }catch(e){fail(e)}
 }
 function setStudy(study,opts,view){
   for(const k of keys)$(k).value=opts[k]??'';
   data=study;
   $('test').value=$('files').value='';
   put('caseNote',data.demo?'Synthetic half-strip under a rigid platen. Both runs use identical rubber. Tolerances are illustrative.':'Reference · '+data.testName+' / '+data.cases.length+' simulations');
   showUnits();run();
   if(!view||$('out').hidden)return;
   const index=all.findIndex(o=>o.name===view.candidate);
   if(index>=0)show(index);
   if(ref.dim===3&&['XY','YZ','XZ'].includes(view.plane))$('plane').value=view.plane;
   const station=current.result.stations.findIndex(o=>o.d===view.deflection);
   if(station>=0)$('station').selectedIndex=station;
   shape();
 }
 function demo(){Charts.get('chart').reset();Charts.get('shape').reset();setStudy({demo:true,test:Offline.contact,testName:'Ideal plane strain',cases:[{name:'Penalty',csv:Offline.penalty},{name:'Direct',csv:Offline.direct}]},{unit:'N',factor:1,ft:.02,st:.005})}
 watch(el=>{if(el.id==='unit'){$('ft').value='';showUnits()}});
 for(const id of ['test','files'])$(id).onchange=async()=>{
   Charts.get('chart').reset();Charts.get('shape').reset();
   clearView();const reader=$(id).files;
   if(data.demo||data.reopened){
     data={};$('factor').value=1;
     for(const k of ['lt','ls','ft','st','target'])$(k).value='';
   }
   put('caseNote','Supply total forces in N. Use the same FE length and symmetry for all candidates.');
   const dest=data;
   try{
    if(id==='test'){dest.test='';if(reader[0]){const raw=await reader[0].text();if($(id).files===reader){dest.test=raw;dest.testName=reader[0].name}}}
    else{
      dest.cases=[];
      const seen=new Map();
      const cases=await Promise.all([...reader].map(async file=>{
       const n=(seen.get(file.name)||0)+1;seen.set(file.name,n);
       return {name:file.name+(n>1?' ['+n+']':''),csv:await file.text()};
      }));
      if($(id).files===reader)dest.cases=cases;
    }
   }catch(e){fail(e)}
 };
 $('restore').onchange=async()=>{try{
   const {study,opts,version,charts,view}=JSON.parse(await $('restore').files[0].text());
   if(version!==1||!['N','N/mm'].includes(opts.unit)||!Array.isArray(study.cases))throw Error('Invalid study.');
   Charts.get('chart').reset(charts?.force);Charts.get('shape').reset(charts?.shape);
   setStudy({...study,reopened:true},opts,view);
 }catch(e){fail(e)}finally{$('restore').value=''}};
 $('project').onclick=()=>save('comparison.json',JSON.stringify({version:1,study:data,
   view:{candidate:current?.name,deflection:current?.result.stations[$('station').selectedIndex]?.d,plane:$('plane').value},
   charts:{force:Charts.get('chart').save(),shape:Charts.get('shape').save()},opts:Object.fromEntries(keys.map(k=>[k,$(k).value]))},null,2));
 $('trace').onclick=()=>save('curve.csv','deflection_mm,test_'+current.result.unit+',model_'+current.result.unit+',residual_'+current.result.unit+'\n'+current.result.curve.map(p=>[p.d,p.y,p.f,p.e].join(',')).join('\n'));
 $('points').onclick=()=>save('markers.csv','deflection_mm,point,'+['test','model'].flatMap(k=>['x','y','z'].slice(0,ref.dim).map(q=>k+'_'+q+'_mm')).join(',')+',distance_mm\n'+current.result.stations.flatMap(s=>s.points.map(p=>[s.d,p.id,...p.x,...p.y,p.dist].join(','))).join('\n'));
 $('report').onclick=()=>save('ranking.csv',Correlation.report(all));
 $('plane').onchange=$('station').onchange=shape;
 $('sync').onclick=async()=>{
   try{
     const a=$('machine').files[0],b=$('camera').files[0];
     if(!a||!b)throw Error('Choose both data files first.');
     const csv=Correlation.synchronize(await a.text(),await b.text(),number('offset'));
     save('test.csv',csv);put('syncInfo','Select the saved test.csv as the reference below.');
   }catch(e){put('syncInfo',e.message)}
 };
 $('demo').onclick=demo;$('run').onclick=run;demo();
})();
