'use strict';
const $=id=>document.getElementById(id);
const txt=(id,s)=>$(id).textContent=s;
const num=n=>n==null?'—':Number(n.toPrecision(5)).toString();
const percent=n=>n==null?'—':n.toFixed(2)+'%';
function sample() {
  const rows=['series,mode,role,strain,stress_MPa'];
  for(const [mode,max] of [['tension',1.1],['planar',.8],['biaxial',.48],['compression',-.32]]){
    for(let i=0;i<=20;i++) {
      const e=max*i/20;
      const y=Rubber.stress('yeoh',[.47,-.035,.012],{mode,e});
      const noise=1+.012*Math.sin(i*3.2+.4)+(mode==='compression'?.03:0);
      rows.push([mode+'_01',mode,mode==='compression'?'check':'fit',e.toFixed(5),(y*noise).toFixed(6)].join(','));
    }
  }
  return rows.join('\n');
}
const examples=[sample(),'phase,x,test_N,fea_N\n'+[
  ['compression',[0,12,28,60],[0,14,31,63]],
  ['insertion',[0,22,50,37,16],[0,20,45,48,15]],
  ['dwell',[16,15,13,11],[15,13,12,10]],
  ['breakaway',[0,21,38,33],[0,19,34,32]],
  ['withdrawal',[33,49,62,41,0],[32,43,54,38,0]]
].flatMap(([name,y,f])=>y.map((t,i)=>[name,i*(name==='dwell'?60:name==='breakaway'?.2:1),t,f[i]].join(','))).join('\n')];
const edits=examples.slice(),isDemo=[true,true];
let tab=0,groups=[],models=[],active,seriesIndex=0,plot=null,fileToken=0;
function download(data,name) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
  link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
}
function updateStatus(){
  txt('status',isDemo[tab]?'Example data':'Local data · review required');
  $('status').classList.toggle('real',!isDemo[tab]);
}
function invalidate(){
  fileToken++;
  $('out').hidden=$('exports').hidden=true;
  plot=null;txt('error','');txt('card','');
  $('seriesList').replaceChildren();txt('seriesCount','CSV data');Charts.get('chart').clearTip();
  edits[tab]=$('data').value;
  updateStatus();
}
function editor(open){
  $('editor').hidden=!open;$('seriesList').hidden=open;
  $('editCsv').setAttribute('aria-expanded',String(open));
  txt('editLabel',open?'View series':'Edit CSV');
  $('editCsv').disabled=open&&!plot;
}
$('editCsv').onclick=()=>editor($('editor').hidden);
function seriesMenu(){
  txt('seriesCount',(tab?'Phases':'Test series')+' ('+groups.length+')');
  $('seriesList').replaceChildren(...groups.map((g,i)=>{
    const b=document.createElement('button'),name=document.createElement('span'),size=document.createElement('small'),role=document.createElement('span');
    b.type='button';b.className='seriesItem';
    name.className='seriesName';name.textContent=tab?g.phase:g.series;
    if(!tab)name.dataset.raw='';
    size.textContent=(tab?g.p.length:g.points.length)+' pts';
    role.textContent=tab?(g.phase==='dwell'?'s':'mm'):g.role==='fit'?'fit':'Check';
    role.className='role '+(g.role||'phase');b.title=tab?g.phase:g.mode;
    b.append(UI.icon(g.mode||(g.phase==='dwell'?'time':'forces')),name,size,role);
    b.onclick=()=>{seriesIndex=i;render()};return b;
  }));
}
function zoom(on){
  document.querySelector('.layout').classList.toggle('expanded',on);
  const label=on?'Back to inputs':'Expand plot';
  $('zoom').replaceChildren(UI.icon(on?'back':'expand'));
  $('zoom').setAttribute('aria-label',label);$('zoom').title=label;
}
function loadTab(i) {
  zoom(false);
  tab=i;
  $('material').setAttribute('aria-pressed',String(!i));
  $('forces').setAttribute('aria-pressed',String(!!i));
  txt('label',i?'02   /   Assembly validation':'01   /   Dense rubber');
  txt('title',i?'Compare part forces':'Rubber calibration');
  txt('hint',i?'Pair measured and simulated forces at the same travel or time. Use positive resistance.':'Use one loading branch per series, one material state per file. Give independent checks the role “check”.');
  txt('runLabel',i?'Compare phases':'Fit all models');
  $('schema').href=i?'templates/part.csv':'templates/coupon.csv';
  txt('format',i?
    'phase,x,test_N,fea_N. Use compression, insertion, dwell, breakaway or withdrawal. Supply one ordered curve per phase, x in increasing mm from phase start or seconds for dwell. Match both traces on a common grid first. Include both peaks.':
    'series,mode,role,strain,stress_MPa. Use tension, compression, planar, biaxial or shear. Roles are fit or check. Enter fractional nominal strain, signed nominal stress and two negative signs for compression. For shear use engineering shear strain and shear traction. Alternatively replace the last two columns with delta_mm,gauge_mm,force_N,area_mm2 for local extension and original dimensions. Reduce biaxial forces separately. Use a decimal point. No loading reversals.');
  txt('tableTitle',i?'Phase comparison':'Model comparison');
  txt('graphTitle',i?'Reaction force':'Nominal stress');
  $('data').value=edits[i];$('file').value='';
  $('file').parentElement.classList.remove('loaded');$('file').parentElement.querySelector('.fileName').textContent='';
  calculate();
}
function calculate() {
  invalidate();
  try{
    const csv=edits[tab];
    groups=tab?Rubber.compare(csv):Rubber.coupons(csv);
    if(!tab){
      models=Rubber.fit(groups);
      active=models.filter(m=>!m.error).sort((a,b)=>a.fit-b.fit)[0];
      if(!active)throw Error('No resolved fit passed the slope screen. Check range, units and independent loading modes.');
    }
    seriesIndex=0;
    $('series').replaceChildren(...groups.map((g,i)=>{
      const option=new Option(tab?g.phase:g.series,String(i));if(!tab)option.dataset.raw='';return option;
    }));
    seriesMenu();
    $('out').hidden=false;$('exports').hidden=!!tab;
    render();editor(false);
  }catch(e){txt('error',e.message);editor(true);}
}
function preview() {
  if(tab||$('exports').hidden)return;
  try{
    const bulk=$('bulk');
    if(bulk.validity.badInput)throw Error('Check the bulk modulus.');
    txt('card',Rubber.card(active,$('name').value,bulk.value===''?null:Number(bulk.value),isDemo[0]));
    $('download').disabled=false;
    $('card').classList.remove('hasError');
  }catch(e){$('card').classList.add('hasError');txt('card',e.message);$('download').disabled=true;}
}
function grid(headers,rows) {
  const table=$('scores');
  table.replaceChildren();
  const tr=table.createTHead().insertRow();
  headers.forEach(h=>{const th=document.createElement('th');th.textContent=h;tr.append(th);});
  const tbody=table.createTBody();
  rows.forEach(([label,isChosen,choose,...cells])=>{
    const row=tbody.insertRow();
    if(isChosen)row.className='chosen';
    const b=document.createElement('button');
    b.className='link';b.textContent=label;b.disabled=!choose;b.onclick=choose;
    b.setAttribute('aria-pressed',String(isChosen));
    if(choose)row.onclick=e=>{if(!e.target.closest('button'))choose()};
    row.insertCell().appendChild(b);
    for(const value of cells){
      const td=row.insertCell();td.textContent=value;
      if(!tab&&cells.length===3&&value===cells[0]&&row.cells.length===2){
        const max=Math.max(.01,...models.filter(m=>!m.error).map(m=>m.fit));
        const bar=document.createElement('span');bar.className='errorBar';
        bar.style.setProperty('--width',Math.min(100,parseFloat(value)*100/max)+'%');td.append(bar);
      }
      if(cells.length===1)td.colSpan=headers.length-1;
    }
  });
}
function stats(id,entries){
  $(id).replaceChildren();
  for(const [label,value] of entries) {
    const block=document.createElement('div');
    const title=document.createElement('small');title.textContent=label;
    const metric=document.createElement('b'),match=String(value).match(/^([-+.\de]+)\s+(MPa|N|mm|s|N·mm)$/);
    if(match){
      const unit=document.createElement('span');unit.textContent=match[2];
      metric.append(match[1]+' ',unit);
    }else metric.textContent=value;
    if(id==='stats')block.append(UI.icon((tab?['forces','layers','fit']:['history','fit','volume'])[$(id).children.length]));
    block.append(title,metric);$(id).append(block);
  }
}
$('activeModel').onchange=()=>{
  const next=models.find(m=>m.id===$('activeModel').value&&!m.error);
  if(next&&!tab){active=next;render();}
};
function render(){
  $('activeModel').hidden=!!tab;
  if(!tab){
    $('activeModel').replaceChildren(...models.filter(m=>!m.error).map(m=>new Option(Rubber.titles[m.id],m.id)));
    $('activeModel').value=active.id;
  }
  const g=groups[seriesIndex];
  $('series').value=String(seriesIndex);
  Array.from($('seriesList').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===seriesIndex)));
  if(tab){
    const dwell=g.phase==='dwell';
    plot=true;
    stats('stats',dwell?[['End test',num(g.endTest)+' N'],['End Abaqus',num(g.endFE)+' N'],['End error',num(g.endFE-g.endTest)+' N']]:
      [['Test peak',num(g.test)+' N'],['Abaqus peak',num(g.fea)+' N'],['Peak shift',num(g.shift)+' mm']]);
    grid(['Phase','Test peak N','FE peak N','Peak error','Curve error'],groups.map((r,i)=>[
      r.phase,i===seriesIndex,()=>{seriesIndex=i;render();},num(r.test),num(r.fea),percent(r.peakPct),percent(r.error)]));
    txt('note','Peak error is signed relative to the test peak. Curve error is RMS force difference divided by the test peak. Compare dwell by end force.');
    stats('params',dwell?[['Force lost · test',num(g.p[0].y-g.endTest)+' N'],['Force lost · FE',num(g.p[0].f-g.endFE)+' N']]:
      [['Test work',num(g.workTest)+' N·mm'],['Abaqus work',num(g.workFE)+' N·mm']]);
    txt('warning','');
  }else{
    const a=active, c=a.curves[seriesIndex];
    plot=true;
    txt('graphTitle',g.mode==='shear'?'Shear response':'Stress–strain response');
    stats('stats',[['Series RMSE',num(c.rmse)+' MPa'],['Series error',percent(c.pct)],['Initial G₀',num(a.G)+' MPa']]);
    grid(['Model','Fit error','Check error','Constants'],models.map(m=>m.error?[Rubber.titles[m.id],false,null,m.error]:
      [Rubber.titles[m.id],m===a,()=>{active=m;render();},percent(m.fit),percent(m.check),m.c.length]));
    const warnings=[...a.warnings];
    if(a.check===null)warnings.push('No independent check series.');
    if(new Set(groups.filter(x=>x.role==='fit').map(x=>x.mode)).size<2)warnings.push('Single mode. Other deformation paths are uncertain.');
    txt('note','RMS error normalized by each series peak, with equal weight per series. Lowest training error is selected initially. Check stability and unseen data before choosing.');
    stats('params',a.c.map((v,i)=>[Rubber.keys[a.id][i]+(['ogden','ab'].includes(a.id)&&i%2?'':' · MPa'),num(v)]));
    txt('warning',warnings.join(' '));preview();
  }
  draw();
}
function draw(){
  if(!plot)return;
  const focus=groups[seriesIndex],shear=focus.mode==='shear',dwell=focus.phase==='dwell';
  const scope=tab?(dwell?'time':'travel'):(shear?'shear':'normal');
  const name=g=>tab?UI.t(g.phase):g.series;
  const primary=()=>name(focus)+' · '+(tab?'Abaqus':Rubber.titles[active.id]);
  const sets=[{name:tab?'Phases':'Test series',items:groups.map((g,i)=>({
    key:'data/'+(tab?g.phase:g.series),name:()=>name(g),base:i===seriesIndex,i,
    blocked:tab?(g.phase==='dwell')!==dwell:(g.mode==='shear')!==shear
  }))}];
  if(!tab)sets.push({name:'Candidate models',items:models.filter(m=>!m.error).map(m=>({
    key:'fit/'+m.id,name:Rubber.titles[m.id],model:m,base:active===m
  }))});
  Charts.set('chart',{
    scope,focus:sets[0].items[seriesIndex].key,title:$('graphTitle').textContent,subtitle:primary,
    filename:'comparison.png',externalPNG:true,shade:!tab,sets,
    x:tab?(dwell?'Time (s)':'Travel (mm)'):(shear?'Shear strain (%)':'Nominal strain (%)'),
    y:tab?'Force (N)':(shear?'Shear (MPa)':'Stress (MPa)'),residual:tab?'N':'MPa',
    note:()=>UI.t('Primary metrics')+' · '+primary(),
    make:(tests,fits)=>tests.flatMap((test,j)=>{
      const g=groups[test.i],prefix=()=>tests.length>1?name(g)+' · ':'';
      if(tab)return Charts.pair(test.key,tests.length>1?()=>name(g):null,g.p.map(p=>[p.x,p.y,p.f]),j,'Abaqus');
      const measured={key:test.key,name:()=>prefix()+UI.t('Measured'),data:g.points.map(p=>[p.e*100,p.y]),
        line:'none',marker:Charts.autoMarks[j%5],color:tests.length>1?Charts.groupColor(j):1,radius:g.points.length>140?2:3.4};
      return [measured,...fits.map(({model},k)=>{
        const curve=model.curves[test.i];
        const triples=g.points.map((p,i)=>[p.e*100,p.y,curve.predicted[i]]);
        const multi=tests.length>1;
        const tr=Charts.prediction(test.key+'/'+model.id,()=>prefix()+Rubber.titles[model.id],
          triples,Charts.groupColor(multi?j:k),multi&&fits.length===1?j:k);
        tr.sampleKey=test.key;return tr;
      })];
    })
  });
}
$('save').onclick=()=>{
  const rows=tab?[['phase','test_peak_N','fea_peak_N','peak_error_pct','peak_shift_mm_or_s','curve_error_pct','test_end_N','fea_end_N','test_work_Nmm','fea_work_Nmm'],
    ...groups.map(g=>[g.phase,g.test,g.fea,g.peakPct,g.shift,g.error,g.endTest,g.endFE,g.phase==='dwell'?'':g.workTest,g.phase==='dwell'?'':g.workFE])]:
    [['series','mode','role','strain','test_MPa','model_MPa','residual_MPa','law'],
      ...groups.flatMap((g,i)=>g.points.map((p,j)=>{const y=active.curves[i].predicted[j];return[g.series,g.mode,g.role,p.e,p.y,y,y-p.y,active.id];}))];
  download(rows.map(row=>row.join(',')).join('\r\n'),(isDemo[tab]?'demo_':'')+(tab?'part_metrics':active.id+'_residuals')+'.csv');
};
$('download').onclick=()=>download($('card').textContent,(isDemo[0]?'DEMO_':'')+$('name').value+'.inp');
$('data').oninput=(e)=>{if(!$('data').value.trim()||e.inputType==='insertFromPaste')isDemo[tab]=false;if($('data').value.trim()===examples[tab])isDemo[tab]=true;invalidate();editor(true);txt('status','Edited · recalculate');};
$('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  invalidate();const t=fileToken;
  try{
    if(f.size>8e6)throw Error('File exceeds 8 MB.');
    const csv=await f.text();
    if(t!==fileToken)return;
    Charts.get('chart').reset();isDemo[tab]=csv.trim()===examples[tab].trim();$('data').value=csv;calculate();
  }catch(e){if(t===fileToken){txt('error',e.message);editor(true)}}
};
$('run').onclick=calculate;
$('demo').onclick=()=>{Charts.get('chart').reset();isDemo[tab]=true;edits[tab]=examples[tab];loadTab(tab);};
$('name').oninput=$('bulk').oninput=preview;
$('series').onchange=()=>{seriesIndex=Number($('series').value);render();};
// Remember the working selection while comparing a different phase in the same project.
const selections=[null,null];
function switchView(next){
  if(tab===next)return;
  selections[tab]=plot?{seriesIndex,model:tab?null:active.id}:null;
  loadTab(next);
  const prior=selections[next];
  if(prior&&plot){
    seriesIndex=groups[prior.seriesIndex]?prior.seriesIndex:0;
    if(!next)active=models.find(m=>!m.error&&m.id===prior.model)||active;
    render();
  }
  window.scrollTo(0,0);
}
$('material').onclick=()=>switchView(0);
$('forces').onclick=()=>switchView(1);
$('project').onclick=()=>{
  const state={version:1,edits,isDemo,tab,material:$('name').value,bulk:$('bulk').value,notes:$('notes').value,
    chosen:tab?null:active?.id,seriesIndex,selections,charts:Charts.get('chart').save()};
  download(JSON.stringify(state,null,2),'rubber_project.json');
};
$('restore').onchange=async()=>{
  const f=$('restore').files[0];if(!f)return;
  const token=++fileToken;
  try{
    if(f.size>24000000)throw Error('Project exceeds 24 MB.');
    const p=JSON.parse(await f.text());if(token!==fileToken)return;
    if(p.version!==1||![0,1].includes(p.tab)||!Array.isArray(p.edits)||p.edits.length!==2||
      !Array.isArray(p.isDemo)||p.isDemo.length!==2||!p.edits.every(s=>typeof s==='string')||
      ![p.notes,p.material,p.bulk].every(s=>typeof s==='string'))throw Error('Unsupported project format.');
    for(let i=0;i<=1;i++){edits[i]=p.edits[i];isDemo[i]=Boolean(p.isDemo[i])||edits[i].trim()===examples[i].trim();}
    $('name').value=p.material;$('bulk').value=p.bulk;$('notes').value=p.notes;
    Charts.get('chart').reset(p.charts);selections.fill(null);
    for(const i of [0,1]){
      const last=p.selections?.[i];
      if(Number.isInteger(last?.seriesIndex))selections[i]={seriesIndex:last.seriesIndex,model:last.model};
    }
    loadTab(p.tab);
    if(!$('out').hidden){
      if(!tab)active=models.find(m=>!m.error&&m.id===p.chosen)||active;
      if(Number.isInteger(p.seriesIndex)&&groups[p.seriesIndex])seriesIndex=p.seriesIndex;
      render();
    }
  }catch(e){txt('error',e.message);}
  $('restore').value='';
};
$('print').onclick=()=>{if(!$('out').hidden){txt('printnote',$('notes').value);window.print();}};
$('zoom').onclick=()=>{zoom(!document.querySelector('.layout').classList.contains('expanded'));draw()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.layout').classList.contains('expanded'))zoom(false)});
$('png').onclick=()=>Charts.get('chart').download();
loadTab(location.hash==='#forces'?1:0);
