'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site=require('node:url').pathToFileURL(path.resolve(__dirname,'..')+path.sep).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const p=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(5500);
   const go=page=>p.goto(site+page+'.html');
   const click=s=>p.click(s);
   const ctl=(id='chart')=>'[data-chart="'+id+'"] ';
   const panel=(key,id)=>click(ctl(id)+'[data-panel="'+key+'"]');
   const overlay=(key,id)=>click(ctl(id)+'[data-option="'+key+'"] input');
   const download=async s=>{
     const [item]=await Promise.all([p.waitForEvent('download'),click(s)]);
     return fs.readFileSync(await item.path());
   };
   const state=(id='chart')=>p.locator('#'+id).evaluate(c=>({
     axis:c.plotter.axes,frame:c.frame,visible:c.plotter.visible.map(r=>({id:r.key,style:r.style,data:r.data})),
     legend:c.plotter.legend.textContent,labels:c.plotter.state.labels
   }));
   const file=(name,str)=>({name,mimeType:'text/csv',buffer:Buffer.from(str)});
   const selectStyle=(k,v)=>p.selectOption('[data-style="'+k+'"]',v);
   await go('index');
   const base=await state(),card=await download('#download'),values=await download('#save');
   assert.equal(base.visible.length,2);
   await panel('compare');await overlay('data/planar_01');await overlay('fit/neo');
   const multi=await state();
   assert.equal(multi.visible.length,6);
   assert.deepEqual(multi.visible[0].data,base.visible[0].data);
   assert.deepEqual(multi.visible[1].data,base.visible[1].data);
   assert.notEqual(multi.visible[1].style.line,multi.visible[2].style.line);
   assert.notEqual(multi.visible[0].style.marker,multi.visible[3].style.marker);
   await click('[data-mode=residual]');
   const residual=await state();
   assert.equal(residual.visible.length,4);
   for(const [j,row] of residual.visible.entries()){
     const m=Math.floor(j/2)*3;
     row.data.forEach(([x,y],i)=>{
       assert.equal(x,multi.visible[m].data[i][0]);
       assert.equal(y,multi.visible[m+1+j%2].data[i][1]-multi.visible[m].data[i][1]);
     });
   }
   await click('[data-mode=curve]');await panel('style');
   await selectStyle('curve',{index:1});await selectStyle('line','dashdot');
   await selectStyle('marker','diamond');await selectStyle('width','4');await selectStyle('radius','5');
   await p.fill('[data-style=name]','測定 A · overlay');
   await p.locator('[data-style=color]').evaluate(input=>{input.value='#d92784';input.dispatchEvent(new Event('input'))});
   const styled=(await state()).visible[1].style;
   assert.deepEqual(styled,{name:'測定 A · overlay',marker:'diamond',color:'#d92784',line:'dashdot',width:4,radius:5});
   await click('#language [value=ja]');await click('#theme [value=dark]');
   assert.deepEqual((await state()).visible[1].style,styled);
   assert.match(await p.locator('.rcEditor').innerText(),/線種/);
   const key=p.locator('.rcKey').nth(1);
   await key.hover();assert.equal(await p.locator('#chart').evaluate(c=>c.plotter.highlight.style.name),styled.name);
   await key.click();assert.equal((await state()).visible.length,5);
   await key.click();assert.equal((await state()).visible.length,6);
   await panel('axes');
   const range=async v=>{for(const [i,x] of v.entries())await p.fill('[data-bound="'+i+'"]',String(x));await click('.rcBounds button:first-of-type')};
   await range([2,1,0,1]);assert.ok(await p.isVisible('.rcError'));
   await range([0,80,0,2]);assert.deepEqual((await state()).frame,[0,0,80,2]);
   await click('[data-axis=grid] input');await click('.rcClose');
   const rect=await p.locator('#chart').boundingBox();
   await p.mouse.move(rect.x+120,rect.y+45);await p.mouse.down();
   await p.mouse.move(rect.x+360,rect.y+160,{steps:6});await p.mouse.up();
   assert.ok((await state()).frame[2]<80);
   await p.dblclick('#chart');assert.deepEqual((await state()).frame,multi.frame);
   const png=await download('#png');assert.equal(png.toString('ascii',1,4),'PNG');assert.ok(png.readUInt32BE(16)>=1200);
   assert.ok(card.equals(await download('#download')));assert.ok(values.equals(await download('#save')));
   await click('#projectTools summary');const saved=await download('#project');
   await click('#demo');await click('#projectTools summary');
   await p.setInputFiles('#restore',file('chart.json',saved));
   await p.waitForFunction(()=>document.querySelectorAll('.rcKey').length===6);
   assert.deepEqual((await state()).visible[1].style,styled);
   assert.equal(await p.locator('#chart').evaluate(c=>c.plotter.state.grid),false);
   await click('#forces');await panel('compare');
   assert.ok(await p.isDisabled('[data-option="data/dwell"] input'));
   await overlay('data/insertion');assert.equal((await state()).visible.length,4);
   await p.selectOption('#series','2');assert.equal((await state()).visible.length,2);
   await click('#language [value=en]');await click('#theme [value=light]');
   console.log('PASS rubber overlays, signed residuals, styles, zoom, saved project, immutable exports and phase units.');
   await go('correlate');
   const ref=await download('#trace');
   for(const id of ['chart','shape']){
     await panel('compare',id);await overlay('case/Penalty',id);
     assert.equal((await state(id)).visible.length,3);
   }
   const scale=await p.locator('#shape').evaluate(c=>{const g=c.plotter.geom;return [g.w/g.frame[2],g.h/g.frame[3]]});
   assert.ok(Math.abs(scale[0]-scale[1])<1e-10);
   await click('[data-mode=residual]');
   const rows=ref.toString().trim().split('\n').slice(1).map(r=>r.split(',').map(Number));
   assert.deepEqual((await state()).visible[0].data,rows.map(r=>[r[0],r[3]]));
   const study=await download('#project');await click('#demo');
   await p.setInputFiles('#restore',file('study.json',study));
   await p.waitForFunction(()=>document.querySelectorAll('[data-chart=shape] .rcKey').length===3);
   assert.equal((await state()).visible.length,2);
   await go('history');
   await panel('compare');await click('[data-option] input:enabled');assert.equal((await state()).visible.length,4);
   await p.selectOption('#source','dma');await click('#run');await panel('compare','timeplot');await overlay('Loss','timeplot');
   assert.equal((await state('timeplot')).visible.length,4);
   await click(ctl('timeplot')+'[data-mode=residual]');assert.equal((await state('timeplot')).visible.length,2);
   console.log('PASS CLD residuals at common deflections, shape scales, saved study, cycles and DMA.');
   await go('records');await p.fill('#csv','d_mm,F1_N,F2_N\n0,0,0\n1,2,3\n3,5,4');await click('#run');
   const original=await download('#save');
   await panel('compare');await overlay('col/F2_N');
   await p.setInputFiles('#overlayFiles',[file('B.csv','F1_N,d_mm\n0,0\n2.1,1.5'),file('C.csv','d_mm,F1_N\n0,0\n1.2,1.145'),file('D.csv','time_s,F1_N\n0,0\n3,4')]);
   await p.waitForSelector('[data-option="file/3"]');
   const compared=await state();
   assert.equal(compared.visible.length,4);
   assert.deepEqual(compared.visible[2].data,[[0,0],[1.5,2.1]]);
   assert.ok(await p.isDisabled('[data-option="file/3"] input'));
   assert.ok(original.equals(await download('#save')));
   await p.setViewportSize({width:360,height:800});
   for(const name of ['records','volume','metal','index','history','correlate']){
     await go(name);await click('#language [value=ja]');
     for(const k of ['compare','style','axes']){
       if(!await p.locator(ctl()+'[data-panel='+k+']').count())continue;
       await panel(k);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+'/'+k);
     }
     const png=await download(['index','records'].includes(name)?'#png':ctl()+'.rcActions button:last-child');
     assert.ok(png.readUInt32BE(16)>=1200);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS comparison CSVs, missing headers, working-copy isolation, mobile panels and chart PNGs.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
