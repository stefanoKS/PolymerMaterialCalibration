'use strict';
const $=id=>document.getElementById(id);
const set=(id,t)=>$(id).textContent=t;
const requireValue=(b,s)=>{if(!b)throw Error(s);};
const example={
  legacy:['Read local .mcal XML or a legacy material table. Select one case. Inspect units and loading before using the data.',
  '<MCalibration><Version>synthetic</Version><LoadCase type="experimental_data"><name>Demo</name><loadingMode>uniaxial</loadingMode><strainType>engineering</strainType><stressType>engineering</stressType><exp_time>0,1,2,3,4,5</exp_time><exp_strain>0,.1,.2,.3,.4,.5</exp_strain><exp_stress>0,.28,.53,.76,.94,1.1</exp_stress></LoadCase><MaterialModel name="DEMO"/><Units><Length>millimeter</Length><Force>Newton</Force><Time>seconds</Time></Units></MCalibration>'],
  convert:['Uniform, incompressible uniaxial data only. Use signed strain fractions. Time is in seconds.',
    'time_s,strain,stress\n0,0,0\n1,.1,.3\n2,.2,.5\n3,.3,.71\n4,.4,.92\n5,.5,1.09'],
  prony:['Start unloaded. Use a small-strain shear ramp and hold. Enter shear strain as a fraction. Times must be increasing. This is a shear-only linear viscoelastic test.',
    'time_s,gamma,tau_MPa\n'+[0,.01,.02,.04,.06,.1,.15,.25,.5,1,2,3,5,8,10,20,40,60].map(t=>{
      const g=.01*Math.min(t/.1,1);
      const s=.55*g+[.1,1,10].reduce((acc,tau,j)=>acc+[.25,.14,.06][j]*.1*tau*(1-Math.exp(-Math.min(t,.1)/tau))*Math.exp(-Math.max(0,t-.1)/tau),0);
      return [t,g,s].join(',');
    }).join('\n')],
  friction:['Each N column is the normal force on one sliding face. Use 0 for N2 on a one-sided rig. Keep drag and axial force signs consistent.',
    'time_s,slip_mm,pull_N,blank_N,N1_N,N2_N\n0,0,0,0,50,50\n0.1,0.02,62,2,50,50\n0.3,0.8,46,2,50,50\n0.5,1.6,45,2,50,50'],
  skin:['One row per independent pair of the same response. Use numerical pair IDs. Keep all values in the same units.',
    'pair,native,core\n1,24,22\n2,23,22\n3,27,24\n4,26,26\n5,25,23'],
  score:['Match the data on time and stress convention. Compare the measured and predicted normalizations.',
    'test_MPa,model_MPa\n0,0\n.24,.3\n.52,.55\n.81,.85'],
  simulate:['Enter a strain history as signed nominal fractions. All laws are memoryless here. An unloading path retraces loading.',
    'time_s,strain\n0,0\n1,.1\n2,.2\n3,.3\n4,.4\n5,.5\n6,.3\n7,0']
};
let mode,answer,exampleFlag=true,token=0;
const cache={};
function mcal(raw,oldCase){
  const header=['parameter','value','lower','upper','opt_flag'];
  if(/^\s*#/.test(raw)){
    const name=raw.match(/Material_Model\s*=\s*([^\n\r]+)/)?.[1];
    const params=raw.split(/\r?\n/).map(s=>s.trim().split(/\s+/)).filter(a=>a.length===5&&Number.isFinite(+a[1])).map(([k,v,o,l,h])=>[k,v,l,h,o]);
    requireValue(name&&params.length,'Unknown legacy material table.');
    $('case').replaceChildren(new Option('Parameter table','0'));
    return {summary:'Legacy text · '+name+'\nParameter display only. No executable model imported.',table:[header,...params]};
  }
  requireValue(!/<!DOCTYPE|<!ENTITY/i.test(raw),'XML declarations for custom entities are unsupported.');
  const root=new DOMParser().parseFromString(raw,'application/xml').documentElement;
  requireValue(root.tagName==='MCalibration','Expected an uncompressed MCalibration XML document.');
  const find=(el,key)=>Array.from(el?.children||[]).find(n=>n.tagName===key);
  const get=(el,key)=>find(el,key)?.textContent.trim()||'';
  const all=(el,key)=>Array.from(el?.children||[]).filter(n=>n.tagName===key);
  const mat=find(root,'MaterialModel'),u=find(root,'Units'),cases=all(root,'LoadCase');
  const params=all(mat,'param').map(p=>[p.getAttribute('name'),...['val','min','max','opt'].map(k=>get(p,k))]);
  const units=['Force','Length','Time','Temp'].map(k=>get(u,k)||'?').join(' / ');
  const stem='File format '+(get(root,'Version')||'unspecified')+' · '+(mat?.getAttribute('name')||'No model')+'\n'+units+'\n'+cases.length+' load cases · '+params.length+' parameters';
  const opts=cases.map((c,i)=>new Option((i+1)+' · '+get(c,'name')+' / '+c.getAttribute('type'),String(i)));
  $('case').replaceChildren(...opts,new Option('Material parameters','params'));
  if(oldCase && [...$('case').options].some(o=>o.value===oldCase))$('case').value=oldCase;
  if($('case').value==='params')return {summary:stem+'\nOriginal optimization flags retained.',table:[header,...params]};
  const c=cases[+$('case').value];
  if(c.getAttribute('type')!=='experimental_data'){
    return {summary:stem+'\nMetadata only for this load-case type.',table:[['field','value'],...Array.from(c.children).map(n=>[n.tagName,n.textContent.trim().slice(0,200)])]};
  }
  const prefix=get(c,'exp_time')?'exp_':'exp_orig_';
  const arrays=['time','strain','stress'].map(k=>{
    const v=get(c,prefix+k);requireValue(v,'No plain time/strain/stress arrays. Export uncompressed numeric data.');
    return v.split(',').map((x,i)=>Rubber.numeric(x.trim(),i+1));
  });
  const [t,e,y]=arrays;
  requireValue(t.length===e.length&&e.length===y.length&&t.length>1,'Array sizes differ.');
  const et=get(c,'strainType'),st=get(c,'stressType'),m=get(c,'loadingMode');
  let summary=stem+'\n'+t.length+' points · '+(prefix==='exp_'?'stored':'original')+' arrays\nStrain '+et+' · stress '+st+' · mode '+(m||'unspecified');
  const known=['true','engineering'];
  let table=[['stored_time','stored_strain','stored_stress'],...t.map((x,i)=>[x,e[i],y[i]])];
  if((m==='uniaxial'||!m)&&known.includes(et)&&known.includes(st)&&units.startsWith('Newton / millimeter / seconds')&&$('confirm').checked){
    const vals=Lab.transform('time_s,strain,stress\n'+t.map((x,i)=>[x,e[i],y[i]].join(',')).join('\n'),{log:et==='true',trueStress:st==='true',unit:1});
    table=vals.table;
    summary+='\nConverted using J = 1 and uniaxial loading. Confirm geometry and branch.';
    if(mat?.getAttribute('name')==='POLYUMOD-Eight-Chain'&&et==='true'&&st==='true'){
      const getParam=k=>Number(params.find(p=>p[0]===k)?.[1]);
      const mu=getParam('mu'),l=getParam('lambdaL');
      if(mu>0&&l>1){
        const pred=e.map(x=>Lab.eight(x,mu,l));
        table[0].push('independent_8chain_true_MPa');
        pred.forEach((s,i)=>table[i+1].push(s));
        summary+='\nIndependent incompressible eight-chain reference\n'+Lab.fitText(Lab.scores(y,pred));
      }
    }
    return {summary,table,canBranch:true};
  }
  return {summary:summary+'\nOriginal data only. No automatic material-law conversion.',table};
}
function solve(raw){
  switch(mode){
    case 'legacy':return mcal(raw,$('case').value);
    case 'convert':return {...Lab.transform(raw,{log:$('log').checked,trueStress:$('true').checked,unit:+$('unit').value}),canBranch:true};
    case 'prony':return Lab.relaxation(raw,$('times').value.split(',').map(Number));
    case 'friction':return Lab.friction(raw);
    case 'skin':return Lab.pairs(raw);
    case 'score':{
      const a=Lab.numericTable(raw,'test_MPa,model_MPa');
      const s=Lab.scores(a.map(r=>r[0]),a.map(r=>r[1]));
      requireValue(isFinite(s.measured)&&isFinite(s.predicted),'Both histories need a nonzero scale.');
      return {summary:Lab.fitText(s),table:[['test_MPa','model_MPa','model_minus_test_MPa'],...a.map(([t,p])=>[t,p,p-t])]};
    }
    case 'simulate':{
      const a=Lab.numericTable(raw,'time_s,strain'),id=$('law').value,m=$('mode').value;
      const c=$('coeff').value.split(',').map(x=>Rubber.numeric(x.trim(),'coefficient list'));
      requireValue(c.length===Rubber.keys[id].length,'Check coefficient count.');
      requireValue(id!=='ogden'||(c[1]&&c[3]),'Both exponents must be nonzero.');
      requireValue(id!=='ab'||c[1]>1,'Locking stretch must exceed 1.');
      requireValue(a.every(([t,e],i)=>(i===0||t>a[i-1][0])&&e>-.99&&e<=20&&(m==='compression'?e<=0:e>=0)),'Check time and strain signs for the selected mode.');
      return {summary:Rubber.titles[id]+' · '+m+' · unverified parameters\nNominal stress or shear traction in MPa.',table:[['time_s','strain','stress_MPa'],...a.map(([t,e])=>[t,e,Rubber.stress(id,c,{mode:m,e})])]};
    }
  }
}
function invalidate(){
  token++;answer=null;
  $('save').disabled=true;$('branch').hidden=$('prony').hidden=true;$('table').replaceChildren();
  set('summary','Calculate to update results.');set('error','');set('detail','');
  set('badge',exampleFlag?'Synthetic example':'Local input · check conventions');
}
function calculate(){
  invalidate();
  try{
    const data=solve($('raw').value);
    requireValue(data.table.length<=50001 && data.table.every(row=>row.every(v=>typeof v!=='number'||Number.isFinite(v))),'Nonfinite result or more than 50,000 data rows.');
    answer=data;
    set('summary',answer.summary);
    $('save').disabled=false;$('prony').hidden=!answer.keyword;$('branch').hidden=!answer.canBranch;
    answer.table.slice(0,301).forEach((row,i)=>{
      const tr=$('table').insertRow();
      for(const v of row){const cell=document.createElement(i?'td':'th');cell.textContent=typeof v==='number'?Lab.fmt(v):v;tr.append(cell);}
    });
    set('detail',answer.table.length>301?'Displaying the first 300 rows. Export includes all rows.':'');
  }catch(e){set('error',e.message);}
}
function change(reset=false){
  if(mode&&!reset)cache[mode]=[$('raw').value,exampleFlag];
  mode=$('kind').value;
  set('help',example[mode][0]);
  $('case').replaceChildren();$('confirm').checked=false;
  $('legacy').hidden=$('confirmBox').hidden=mode!=='legacy';$('sim').hidden=mode!=='simulate';
  $('relax').hidden=mode!=='prony';$('conv').hidden=mode!=='convert';
  $('source').value='';
  if(reset){delete cache[mode];$('unit').value='1';$('log').checked=$('true').checked=false;$('times').value='0.1,1,10';resetLaw();$('mode').value='tension';}
  [$('raw').value,exampleFlag]=cache[mode]||[example[mode][1],true];
  calculate();
}
function save(content,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
  a.download=(exampleFlag?'demo_':'')+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
function csv(t){
  return t.map(row=>row.map(v=>{
    if(typeof v==='number')return v;
    let s=String(v??'');
    if(/^\s*[=+@-]/.test(s)&&!Number.isFinite(Number(s)))s="'"+s;
    return /[",\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
  }).join(',')).join('\r\n');
}
function resetLaw(){
  const id=$('law').value;
  set('paramLabel',Rubber.keys[id].join(', ')+' · MPa, exponents and stretches unitless');
  $('coeff').value=({neo:'.45',mr:'.4,.05',yeoh:'.47,-.035,.012',ab:'.9,5',ogden:'.3,-2,.6,3'})[id];
}
for(const [key,label] of Object.entries(Rubber.titles))$('law').add(new Option(label,key));
for(const m of Rubber.modes)$('mode').add(new Option(m,m));
$('law').onchange=()=>{resetLaw();invalidate();};
$('options').oninput=invalidate;
$('case').onchange=()=>{$('confirm').checked=false;calculate();};
$('confirm').onchange=calculate;
$('source').onchange=async()=>{
  const f=$('source').files[0];if(!f)return;
  invalidate();const id=token;
  try{
    requireValue(f.size<=8e6,'File exceeds 8 MB.');
    const raw=await f.text();if(id!==token)return;
    $('raw').value=raw;$('case').replaceChildren();$('confirm').checked=false;exampleFlag=false;calculate();
  }catch(e){set('error',e.message);}
};
$('raw').oninput=()=>{$('confirm').checked=false;exampleFlag=false;invalidate();};
$('calc').onclick=calculate;$('reset').onclick=()=>change(true);$('kind').onchange=()=>change();
$('save').onclick=()=>save(csv(answer.table),mode+'.csv');
$('prony').onclick=()=>save(answer.keyword+'\n','prony.inc');
$('branch').onclick=()=>{try{save(csv(Lab.branch(answer.table.slice(1))),'first_loading.csv');}catch(e){set('error',e.message);}};
resetLaw();change();
