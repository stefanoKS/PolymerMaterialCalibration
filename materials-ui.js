'use strict';
(()=>{
 const routes=[
  ['Dense rubber · virgin loading','Combine fresh multiaxial coupons. Compare the five hyperelastic laws over the working range and reserve an independent check.','index.html','Fit rubber'],
  ['Lower reload force after a peak','Use matched relaxed cycles below at least two previous maxima. Check for residual strain before attributing all changes to Mullins.','history.html','Fit cyclic softening'],
  ['Time, speed or damping effects','Measure local shear ramp and relaxation or isothermal shear DMA. Compare the equilibrium modulus before combining terms.','history.html','Fit a shear spectrum'],
  ['Metal · small elastic motion','Measure axial and lateral elastic strain. Use an elastic card only after checking yield.','metal.html','Fit E and ν'],
  ['Metal · monotonic yielding','Use true stress and plastic strain from uniform deformation. Reversal or anisotropy requires more characterization.','metal.html','Fit plastic hardening'],
  ['Sponge or layered extrusion','Measure density, lateral deformation, construction and volume change. A compressible foam or layered fit needs a separate workflow.','guide.html#samples','Review specimen preparation'],
  ['Permanent set or cyclic plasticity','Measure unloaded residual strain and recovery. The current fits do not identify a general evolving reference or cyclic metal law.','guide.html#history','Review limits'],
  ['Clip, seal or friction interface','Check the components separately, then validate tool reaction and tracked shape. Reproduce actual surface, pressure and lubricant.','correlate.html','Compare the assembly']
 ];
 routes.forEach(([name],i)=>$('route').add(new Option(name,i)));
 $('route').onchange=()=>{const [,advice,url,link]=routes[+$('route').value];put('advice',advice);$('go').href=url;put('go',link+' ↗')};
 $('route').onchange();
 let entries=[];
 function card(raw,info='',use=true){
   const text=raw.trim().split(/\r?\n/).map(l=>l.trim()).filter(Boolean).join('\n')+'\n';
   const keywords=text.split('\n').filter(s=>s.startsWith('*')&&!s.startsWith('**'));
   const name=keywords[0]?.match(/^\*material\s*,\s*name\s*=\s*([a-z][a-z0-9_]{0,74})\s*$/i)?.[1];
   if(!name||keywords.length<2||keywords.slice(1).some(s=>!/^\*(elastic|plastic|hyperelastic|mullins effect|viscoelastic|density|hyperfoam|expansion|damping|rate dependent|cyclic hardening)(\s*,|$)/i.test(s)||/\binput\s*=/i.test(s)))throw Error('Use one supported material block with a simple name. Exclude external input, sections and steps.');
   return {name,text,info:String(info),use:!!use,demo:/^DEMO_/i.test(name)||/SYNTHETIC DEMO/i.test(text)};
 }
 function action(title,fn){
   const b=document.createElement('button');b.className='link';b.textContent=title;b.onclick=fn;return b;
 }
 function show(){
   const selected=entries.filter(x=>x.use),ids=selected.map(x=>x.name.toUpperCase()),demo=selected.some(x=>x.demo);
   const issue=new Set(ids).size!==ids.length?'Duplicate material names. Choose only one revision per name.':demo&&selected.some(x=>!x.demo)?'Keep demonstration and working materials separate.':'';
   const lines=selected.map(x=>x.text).join('');
   put('status',entries.length+' in library · '+ids.length+' selected');
   put('error','');put('card',issue?'':lines);put('warning',issue||(demo?'Contains synthetic examples. Do not use for a production part.':''));
   $('download').disabled=$('copy').disabled=!lines||!!issue;
   $('save').disabled=!entries.length;
   tab('list',[['Use','Material','Source','Actions'],...entries.map((v,i)=>{
      const cb=document.createElement('input');cb.type='checkbox';cb.checked=v.use;cb.setAttribute('aria-label',v.name);
      cb.onchange=()=>{v.use=cb.checked;show()};
      const d=document.createElement('div');
      d.append(action('Edit copy',()=>{$('input').value=v.text;$('info').value=v.info;$('input').focus()}),
       action('Copy',async()=>{try{await navigator.clipboard.writeText(v.text);put('error','Card copied.')}catch{put('error','Clipboard unavailable. Use Edit copy.')}}),
       action('Remove',()=>{entries.splice(i,1);show()}));
      return [cb,v.name,v.info,d];
   })]);
 }
 function reset(){$('input').value=$('info').value=$('file').value='';put('error','')}
 function load(a){
   if(entries.length&&!confirm(UI.t('Replace this working library? Save any changes first.')))return;
   entries=a;reset();show();
 }
 $('new').onclick=reset;
 $('empty').onclick=()=>load([]);
 $('demo').onclick=()=>load([card(Rubber.card({id:'neo',c:[.5]},'RUBBER',null,true),'Ideal rubber cube'),card(Metal.card(Metal.fit(Metal.demo,{limit:.001,onset:.0012}),'METAL',true),'Tensile coupon')]);
 $('file').onchange=async()=>{try{const f=$('file').files[0];if(f){$('input').value=await f.text();$('info').value=f.name}}catch(e){put('error',e.message)}};
 $('add').onclick=()=>{try{entries.push(card($('input').value,$('info').value));reset();show()}catch(e){put('error',e.message)}};
 $('save').onclick=()=>save('library.json',JSON.stringify({libraryVersion:1,entries},null,2));
 $('download').onclick=()=>save('material.inp',$('card').textContent);
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('card').textContent);put('error','Include copied.')}catch{put('error','Clipboard unavailable. Use Save instead.')}};
 $('restore').onchange=async()=>{
   try{
     const o=JSON.parse(await $('restore').files[0].text());
     if(o.libraryVersion!==1||!Array.isArray(o.entries))throw Error('Unrecognized library format.');
     load(o.entries.map(x=>card(x.text,x.info,x.use)));
   }catch(e){put('error',e.message)}finally{$('restore').value=''}
 };
 show();
})();
