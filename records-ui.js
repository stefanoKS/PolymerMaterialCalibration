'use strict';
(()=>{
 let snap=[],pos=0,raw,frame=null,source='';
 const tasks={
   rename:['Rename column','New unique column name.'],
   add:['Add zero column','New unique column name.'],
   remove:['Remove column','Entire selected column.',true],
   insert:['Insert row','Comma-separated values to insert before the first selected row.'],
   zero:['Add origin','Insert a zero row at the start. Check every channel and timestamp.',true],
   delete:['Remove rows','Delete selected rows from the working copy.',true],
   set:['Set cells','Replacement value.'],scale:['Multiply cells','Multiplier.'],offset:['Offset cells','Value to add.'],
   sort:['Sort rows','Ascending by selected column. Time order can change.',true],
   reverse:['Reverse rows','Keep all channels paired.',true],
   shift:['Shift column up','Shift within selection. Remove last selected row from every column. Use only for a known one-sample delay.',true],
   start:['Subtract first reading','Within selection, subtract first selected value.',true],
   toe:['Toe correction','Select strain and two elastic endpoints. Enter the stress column name. Subtract their secant zero-stress strain intercept from all rows.'],
   clock:['Add time','Verified sample interval in s. Adds time_s starting at zero.'],
   fix:['Rebuild time','Sample interval in s. Replace selected timestamps starting from the first.'],
   rate:['Construct constant rate','Strain-rate magnitude in 1/s. Adds constructed_s from accumulated strain travel. Use for virtual histories only.'],
   smooth:['Moving average','Odd window size. End samples unchanged.'],
   true:['True stress and strain','Choose strain. Enter the name of the nominal MPa column. Uniform uniaxial deformation with J = 1 only.']
 };
 for(const [k,[name]] of Object.entries(tasks))$('op').add(new Option(name,k));
 $('op').onchange=()=>{const [,hint,none]=tasks[$('op').value];put('hint',hint);$('settings').hidden=!!none;$('arg').value=''};
 $('op').onchange();
 const files=document.createElement('input');
 files.type='file';files.multiple=true;files.id='overlayFiles';files.accept='.csv,.tsv,.txt';files.hidden=true;
 $('figure').append(files);
 const extras=[];let sequence=0,readToken=0;
 files.onchange=async()=>{
   const selected=[...files.files],token=++readToken;
   files.value='';
   if(!selected.length||!raw)return;
   try{
     const rows=[];
     for(const f of selected){
       const parsed=Records.parse(await f.text());
       if(token!==readToken)return;
       let name=f.name,n=2;
       while([...extras,...rows].some(o=>o.name===name))name=f.name+' ('+(n++)+')';
       rows.push({name,raw:true,key:'file/'+(++sequence),table:parsed});
     }
     const state=Charts.get('chart').state;
     for(const item of rows){state.picks.add(item.key);extras.push(item)}
     put('issue','');if(!$('lock').checked)frame=null;graph();
   }catch(e){if(token===readToken)put('issue',UI.t('Comparison file')+' · '+e.message)}
 };
 function graph(){
   if(!raw)return;
   const x=+$('x').value,y=+$('y').value,head=raw.header;
   const columns=head.flatMap((name,i)=>i===x&&x!==y?[]:[{key:'col/'+name,name,raw:true,i,base:i===y}]);
   const overlays=extras.map(o=>{
     const a=o.table.header.indexOf(head[x]),b=o.table.header.indexOf(head[y]);
     return {...o,a,b,blocked:a<0||b<0};
   });
   const sets=[{name:'Y columns',items:columns}];
   if(overlays.length)sets.push({name:'Comparison files',items:overlays});
   let multi=false;
   Charts.set('chart',{scope:'table',focus:head[x]+'/'+head[y],sets,frame,locked:$('lock').checked,onRange:v=>{frame=v},
     title:'Selected data columns',subtitle:()=>head[x]+' / '+head[y],filename:'plot.png',externalPNG:true,
     x:()=>head[x],y:()=>multi?UI.t('Selected Y columns'):head[y],
     hint:'Use the same units. Added files need matching X and primary Y headers. The working table is unchanged.',
     font:$('font').value,background:$('bg').value==='#ffffff'?null:$('bg').value,
     extra:box=>{
       const row=document.createElement('div');row.className='rcFiles';
       const button=(name,action)=>{
         const el=document.createElement('button');el.className='rcTool';el.type='button';
         el.textContent=UI.t(name);el.onclick=action;row.append(el);
       };
       button('Add CSV files',()=>files.click());
       if(extras.length)button('Clear files',()=>{
         const s=Charts.get('chart').state;
         for(const item of extras){s.picks.delete(item.key);s.styles.delete('val/'+item.key);s.hidden.delete('val/'+item.key)}
         readToken++;extras.length=0;frame=null;graph();
       });
       const info=document.createElement('small');info.textContent=head[x]+' / '+head[y];row.append(info);box.append(row);
     },
     make:(selected,added=[])=>{
       multi=selected.length>1;
       const traces=selected.map(o=>({key:o.key,name:()=>o.name,data:raw.rows.map(r=>[r[x],r[o.i]])}));
       for(const o of added)traces.push({key:o.key,name:()=>o.name+' · '+head[y],data:o.table.rows.map(r=>[r[o.a],r[o.b]])});
       return traces.map((r,i)=>({...r,color:[0,2,1,3,4,5,6,7][i%8],line:Charts.autoLines[i%5],
         marker:r.data.length<160?Charts.autoMarks[i%5]:'none'}));
     }
   });
 }
 function preview(){
   const i=Math.max(0,Math.min(raw.rows.length-1,Math.floor(Number($('goto').value)||1)-1));
   tab('table',[['#',...raw.header],...raw.rows.slice(i,i+150).map((r,j)=>[i+j+1,...r.map(n=>String(n))])]);
   document.querySelector('.list').scrollTop=0;
 }
 function display(reset=false){
   raw=snap[pos].data;
   begin(source==='Demo');put('status',source+' · '+raw.rows.length+' rows');put('issue','');
   for(const k of ['column','x','y']){
     const n=reset?(k==='y'?1:0):$(k).selectedIndex;
     $(k).replaceChildren(...raw.header.map((name,i)=>new Option(name,i)));
     $(k).selectedIndex=Math.min(raw.header.length-1,Math.max(n,0));
   }
   $('first').value=$('goto').value=1;$('last').value=raw.rows.length;
   $('undo').disabled=pos===0;$('redo').disabled=pos===snap.length-1;
   put('count',raw.header.length+' columns · up to 150 rows shown');
   put('history',snap.slice(0,pos+1).map(s=>s.label).join(' → '));
   if(reset||!$('lock').checked)frame=null;
   preview();graph();
 }
 function load(){
   try{
    clearView();pos=0;snap=[{data:Records.parse($('csv').value),label:source}];readToken++;extras.length=0;Charts.get('chart').reset();display(true);
   }catch(e){fail(e)}
 }
 $('apply').onclick=()=>{
   try{
     const op=$('op').value,j=+$('column').value,a=+$('first').value,b=+$('last').value,arg=$('arg').value;
     const data=Records.edit(raw,op,j,a,b,arg);
     snap.length=pos+1;
     snap.push({data,label:[tasks[op][0],raw.header[j],a+'–'+b,arg].join(' ')});
     pos++;display();
   }catch(e){put('issue',e.message)}
 };
 $('undo').onclick=()=>{pos--;display()};$('redo').onclick=()=>{pos++;display()};
 $('clear').onclick=()=>{readToken++;extras.length=0;raw=null;snap=[];$('file').value=$('csv').value='';source='Local input';clearView('Empty')};
 $('save').onclick=()=>save('working.csv',Records.csv(raw));
 $('log').onclick=()=>save('operations.json',JSON.stringify(snap.slice(0,pos+1).map(s=>s.label),null,2));
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(Records.csv(raw));put('issue','Table copied.')}catch{put('issue','Clipboard unavailable. Save CSV instead.')}};
 $('image').onclick=()=>Charts.get('chart').image().toBlob(async blob=>{
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);put('issue','Image copied.')}catch{put('issue','Clipboard unavailable. Save PNG instead.')}
 });
 $('png').onclick=()=>Charts.get('chart').download();
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('figure').requestFullscreen()}catch(e){put('issue',e.message)}};
 $('goto').oninput=preview;
 $('refresh').onclick=graph;
 for(const k of ['font','bg'])$(k).oninput=graph;
 $('fit').onclick=$('x').oninput=$('y').oninput=()=>{frame=null;graph()};
 $('lock').oninput=()=>{if($('lock').checked)frame=$('chart').frame;graph()};
 function move(scale,x,y){
   const [a,b,w,h]=$('chart').frame;
   frame=[a+w*((1-scale)/2+x),b+h*((1-scale)/2+y),w*scale,h*scale];graph();
 }
 $('plus').onclick=()=>move(.72,0,0);$('minus').onclick=()=>move(1/.72,0,0);
 for(const [t,x,y] of [['←',-.2,0],['→',.2,0],['↑',0,.2],['↓',0,-.2]]){
   const b=document.createElement('button');b.className='link';b.textContent=t;b.onclick=()=>move(1,x,y);$('pan').append(b);
 }
 $('csv').oninput=()=>{source='Local input';clearView()};
 importFile('file','csv',()=>{source=$('file').files[0].name;load()});
 $('run').onclick=load;
 $('demo').onclick=()=>{source='Demo';$('file').value='';$('csv').value='strain,stress_MPa,time_s\n0,0,0\n.05,.14,1\n.1,.275,2\n.2,.5,3\n.3,.71,4\n.4,.88,5';load()};
 $('demo').click();
})();
