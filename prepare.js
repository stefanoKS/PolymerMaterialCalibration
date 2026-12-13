'use strict';
const $=id=>document.getElementById(id);
const need=(x,m)=>{if(!x)throw Error(m);};
const int=id=>{const n=+$(id).value;need(Number.isInteger(n)&&n>0,'Enter positive whole line and column numbers.');return n;};
const num=id=>Rubber.numeric($(id).value,id);
let steps=[],step=-1,source='Synthetic example',revision=0;
const bag=new Map();
const header='series,mode,role,strain,stress_MPa';
function run(action,target='error'){
  $('error').textContent=$('message').textContent='';
  try{action();}catch(e){$(target).textContent=e.message;}
}
function invalidate(){
  revision++;steps=[];step=-1;$('source').textContent=source;show();
}
function show(){
  const rows=steps[step]?.rows||[];
  $('undo').disabled=step<=0;$('redo').disabled=step>=steps.length-1;
  for(const k of ['smooth','resample','reverse','add'])$(k).disabled=step<0;
  $('description').textContent=rows.length?rows.length+' rows · preview limited to 300. All reduced values are retained.':'Select numeric rows and reduce the signal.';
  $('history').textContent=steps.slice(0,step+1).map(s=>s.label).join(' → ');
  $('data').replaceChildren();
  if(!rows.length)return;
  [['Point','Strain','Stress (MPa)'],...rows.slice(0,300).map(([e,s],i)=>[i+1,+e.toPrecision(6),+s.toPrecision(6)])].forEach((r,i)=>{
    const row=$('data').insertRow();
    r.forEach(x=>{const cell=document.createElement(i?'td':'th');cell.textContent=x;row.append(cell);});
  });
}
function push(label,rows){
  need(rows.every(r=>r.every(Number.isFinite)),'Nonfinite data after transformation.');
  steps.length=step+1;steps.push({label,rows});step++;show();
}
function load(){
  invalidate();
  const lines=$('raw').value.trimEnd().split(/\r?\n/),a=int('start'),b=$('end').value?int('end'):lines.length;
  need(b<=lines.length&&b-a>=2&&b-a<50000,'Select 3 to 50,000 available lines.');
  const x=int('x')-1,y=int('y')-1,gauge=num('gauge'),area=num('area'),gx=num('gx'),gy=num('gy');
  need(gauge>0&&area>0&&gx&&gy&&x!==y,'Check gauge, area, nonzero scale and distinct columns.');
  const sep=lines[a-1].includes('\t')?'\t':lines[a-1].includes(';')?';':',';
  const values=lines.slice(a-1,b).map((line,i)=>{
    const fields=line.split(sep).map(v=>v.trim().replace(/^"([^"]*)"$/,'$1'));
    return [Rubber.numeric(fields[x],a+i),Rubber.numeric(fields[y],a+i)];
  });
  const [x0,y0]=$('zero').checked?values[0]:[0,0];
  push('Lines '+a+'–'+b+' · ε = (col '+(x+1)+' − '+x0+') × '+gx+' / '+gauge+' · P = (col '+(y+1)+' − '+y0+') × '+gy+' / '+area,
    values.map(([u,f])=>[(u-x0)*gx/gauge,(f-y0)*gy/area]));
}
function smooth(){
  const rows=steps[step].rows,n=int('size'),r=(n-1)/2;
  need(n>=3&&n<=Math.min(501,rows.length)&&n%2===1,'Use an odd window of 3–501 within the row count.');
  push('Moving average '+n+' pts, ends unchanged',rows.map(([x,y],i)=>[x,i<r||i>=rows.length-r?y:rows.slice(i-r,i+r+1).reduce((s,row)=>s+row[1],0)/n]));
}
function resample(){
  const rows=steps[step].rows,n=int('size');
  need(n>=3&&n<=50000,'Use 3 to 50,000 resampled points.');
  const x0=rows[0][0],x1=rows.at(-1)[0],dir=Math.sign(x1-x0);
  need(rows.every(([x],i)=>!i||dir*(x-rows[i-1][0])>0),'Isolate one strictly monotone branch. No reversal or hold.');
  let j=1;
  push('Interpolated '+n+' points in strain',Array.from({length:n},(_,i)=>{
    if(!i)return rows[0];if(i===n-1)return rows.at(-1);
    const x=x0+(x1-x0)*i/(n-1);
    while(j<rows.length-1&&dir*(x-rows[j][0])>0)j++;
    const [a,b]=rows[j-1],[c,d]=rows[j];
    return [x,b+(x-a)*(d-b)/(c-a)];
  }));
}
function update(){
  $('list').replaceChildren();
  const entries=[...bag];
  for(const [i,[id,r]] of entries.entries()){
    const item=document.createElement('div');item.className='bar case';
    const title=document.createElement('b');title.textContent=id+' · '+r.mode+' · '+r.rows.length+' rows';
    const role=document.createElement('select');role.setAttribute('aria-label',id+' role');
    for(const v of ['fit','check','inactive'])role.add(new Option(v,v));
    role.value=r.role;role.onchange=()=>{r.role=role.value;update()};
    item.append(title,role);
    function action(name,fn,disabled=false){
      const b=document.createElement('button');b.textContent=name;b.className='link';b.disabled=disabled;
      b.onclick=()=>run(()=>{fn();update()},'message');item.append(b);
    }
    function reorder(j){entries.splice(j,0,...entries.splice(i,1));bag.clear();for(const [k,v] of entries)bag.set(k,v)}
    action('↑',()=>reorder(i-1),!i);action('↓',()=>reorder(i+1),i===entries.length-1);
    action('Duplicate',()=>{
      let j=2;while(bag.has(id.slice(0,40)+'_'+j))j++;
      bag.set(id.slice(0,40)+'_'+j,{...r,role:'inactive',operations:[...r.operations,'Copy of '+id]});
    });
    action('Rename',()=>{
      const name=prompt(UI.t('New series ID'),id)?.trim();if(!name||name===id)return;
      need(!bag.has(name)&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/.test(name),'Use a unique, simple ID.');
      entries[i][0]=name;reorder(i);
    });
    action('Save',()=>save(header+'\n'+encode(id,r),id+'.csv'),r.role==='inactive');
    action('Remove',()=>bag.delete(id));$('list').append(item);
  }
  $('save').disabled=!entries.some(([,r])=>r.role==='fit');$('log').disabled=!bag.size;
}
function encode(id,r){return r.rows.map(([x,y])=>[id,r.mode,r.role,x,y].join(',')).join('\n')}
function add(){
  const id=$('id').value.trim(),mode=$('mode').value,role=$('role').value,rows=steps[step].rows;
  need(!bag.has(id),'Use a unique series ID.');
  const encode=r=>rows.map(([x,y])=>[id,mode,r,x,y].join(',')).join('\n');
  Rubber.coupons(header+'\n'+encode('fit'));
  bag.set(id,{source,mode,role,rows,operations:steps.slice(0,step+1).map(s=>s.label)});
  update();
}
function save(value,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
$('save').onclick=()=>run(()=>{
  const raw=[header,...[...bag].filter(([,r])=>r.role!=='inactive').map(([id,r])=>encode(id,r))].join('\n');
  Rubber.coupons(raw);
  save(raw,'prepared.csv');
},'message');
$('log').onclick=()=>save(JSON.stringify([...bag].map(([id,{source,mode,role,operations}])=>({id,source,mode,role,operations})),null,2),'preparation.json');
$('merge').onchange=async()=>{
  try{
    const f=$('merge').files[0];if(!f)return;
    const groups=Rubber.coupons(await f.text());
    need(groups.every(g=>!bag.has(g.series)),'Rename duplicate series first.');
    for(const g of groups)bag.set(g.series,{source:f.name,mode:g.mode,role:g.role,rows:g.points.map(p=>[p.e,p.y]),operations:['Import coupon CSV']});
    update();$('message').textContent='';
  }catch(e){$('message').textContent=e.message}
  finally{$('merge').value=''}
};
$('load').onclick=()=>run(load);
$('undo').onclick=()=>{step--;show();};$('redo').onclick=()=>{step++;show();};
$('smooth').onclick=()=>run(smooth);$('resample').onclick=()=>run(resample);
$('reverse').onclick=()=>push('Reverse rows',[...steps[step].rows].reverse());
$('add').onclick=()=>run(add,'message');
$('raw').oninput=()=>{
  if(source==='Synthetic example'){$('gauge').value='';$('area').value='';}
  source='Pasted or edited data';invalidate();
};
for(const id of ['start','end','x','y','gauge','area','gx','gy','zero'])$(id).oninput=invalidate;
$('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  source='Reading…';invalidate();const version=revision;
  try{
    need(f.size<=8e6,'File exceeds 8 MB.');
    const raw=await f.text();if(version!==revision)return;
    $('raw').value=raw;source=f.name;$('gauge').value='';$('area').value='';$('zero').checked=false;invalidate();
  }catch(e){source='File read failed';$('raw').value='';invalidate();$('error').textContent=e.message;}
};
run(load);update();
