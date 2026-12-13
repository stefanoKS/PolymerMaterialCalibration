'use strict';
(()=>{
 const items=[...Offline.commands.map(([group,name,state,note])=>({group,name,state,note})),
   ...Offline.models.map(([group,name,solver,detail,test])=>({group,name,solver,state:/^(Unimplemented|Preset not|No solver)/.test(detail)?'Open':'Partial',note:detail+' · '+test}))];
 for(const g of new Set(items.map(x=>x.group)))$('group').add(new Option(g,g));
 function filter(){
   const q=$('search').value.toLowerCase();
   const a=items.filter(x=>(!$('group').value||$('group').value===x.group)&&(!$('state').value||$('state').value===x.state)&&(!q||Object.values(x).concat(Japanese.text(x.note),Japanese.text(x.state),Japanese.text(x.group)).join(' ').toLowerCase().includes(q)));
   put('status',Offline.commands.length+' commands · '+Offline.models.length+' selector entries');
   put('count',a.length+' of '+items.length+' entries');
   tab('table',[['Feature','Coverage','In-house scope or remaining work'],...a.map(x=>{
        const d=document.createElement('div'),s=document.createElement('small');
     const original=document.createElement('span');original.dataset.raw='';original.textContent=x.name;
     s.textContent=x.group+(x.solver?' · '+x.solver:'');d.append(original,s);
     return [d,x.state,x.note];
   })]);
   document.querySelector('.list').scrollTop=0;
 }
 for(const id of ['search','group','state'])$(id).oninput=filter;
 $('reset').onclick=()=>{$('search').value=$('group').value=$('state').value='';filter()};
 filter();
})();
