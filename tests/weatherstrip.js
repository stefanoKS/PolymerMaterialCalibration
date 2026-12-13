'use strict';
// Run locally with Chrome and playwright-core.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright-core');
const base=require('node:url').pathToFileURL(path.resolve(__dirname,'..')+path.sep).href;
const M=require('../metal'),V=require('../volume');
for(const capacity of [500,5000,'both']){
 const m=M.fit(M.demo,{limit:.001,onset:.0012,area:6,capacity});
 const v=V.analyze(V.demo('die'),{kind:'die',height:10,diameter:10,limit:10,capacity});
 assert.equal(m.load,2382);assert.equal(v.peak,1600);
 assert.equal(m.warnings.join().includes('500 N'),capacity!==5000);
 assert.equal(v.warnings.join().includes('500 N'),capacity!==5000);
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
   const p=await b.newPage({viewport:{width:1360,height:950}});
   p.setDefaultTimeout(5000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const fill=(id,v)=>p.fill('#'+id,String(v));
   const text=id=>p.locator('#'+id).textContent();
   const mode=theme=>p.click('#theme [value='+theme+']');
   await p.goto(base+'guide.html#load-range');
   const read=()=>p.locator('.rangeLine output').evaluateAll(els=>els.map(el=>el.dataset.state));
   assert.equal(await text('forceNumbers'),'2 – 30 N');
   assert.deepEqual(await read(),['pending','pending']);
   for(const [k,v] of Object.entries({min500:1,max500:480,min5000:10,max5000:4900,extraWS:5}))await fill(k,v);
   assert.deepEqual(await read(),['within','warn']);
   assert.equal(await text('forceNumbers'),'2 – 35 N');
   await p.selectOption('#forceUnit','total');
   assert.equal(await p.inputValue('#highWS'),'30');
   assert.equal(await text('forceNumbers'),'2 – 35 N');
   await fill('lowWS',11);await fill('highWS',475);assert.deepEqual(await read(),['warn','within']);
   await fill('highWS',4995);assert.deepEqual(await read(),['warn','warn']);
   await fill('highWS','');assert.match(await text('forceNumbers'),/Check length/);
   await p.click('#forceDemo');assert.deepEqual(await read(),['pending','warn']);
   const edge=()=>p.locator('#rc-fixtures svg').first().evaluate(s=>getComputedStyle(s).stroke);
   const light=await edge();await mode('dark');assert.notEqual(await edge(),light);
   await p.click('#language [value=ja]');await fill('extraWS',0);
   assert.match(await text('weatherstrip'),/側壁の曲げ/);
   assert.match(await text('forceRows'),/範囲内/);
   assert.equal(await text('forceNumbers'),'2 – 30 N');
   await p.setViewportSize({width:360,height:810});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.setViewportSize({width:1360,height:950});
   await p.goto(base+'index.html?lang=en&theme=light');
   await p.click('[data-panel=style]');await p.locator('.rcSwatch').nth(2).click();
   const ink=()=>p.locator('#chart').evaluate(el=>el.plotter.visible[0].ink);
   assert.equal(await ink(),'#008572');
   const saved=await p.locator('#chart').evaluate(el=>el.plotter.save());
   await mode('dark');assert.equal(await ink(),'#43d6ba');
   await p.locator('#chart').evaluate((el,config)=>{const c=el.plotter;c.reset(config);c.set(c.spec)},saved);
   assert.equal(await ink(),'#43d6ba');
   await p.click('[data-panel=style]');
   await p.locator('[data-style=color]').evaluate(el=>{el.value='#171f30';el.dispatchEvent(new Event('input'))});
   assert.notEqual(await ink(),'#171f30');
   assert.equal(await p.locator('#chart').evaluate(el=>el.plotter.visible[0].style.color),'#171f30');
   await mode('light');assert.equal(await ink(),'#171f30');
   await p.goto(base+'correlate.html?lang=en&theme=dark');
   const file={name:'seal.csv',mimeType:'text/csv',buffer:Buffer.from('deflection_mm,force_N,point,x_mm,y_mm\n0,0,A,0,0\n1,600,A,0,1\n')};
   await p.setInputFiles('#test',file);await p.setInputFiles('#files',file);
   await p.selectOption('#unit','N/mm');
   for(const [k,v] of Object.entries({ft:1,st:1,lt:100,ls:100}))await fill(k,v);
   await p.click('#run');assert.equal(await text('error'),'');
   assert.match(await text('machineNote'),/500 N/);
   assert.equal(await p.locator('#chart').evaluate(el=>el.plotter.visible[0].data[1][1]),6);
   assert.deepEqual(errors,[]);
   console.log('PASS force screens, normalized CLD, calibrated limits, EN/JA, fixture contrast, saved swatches and custom colors.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
