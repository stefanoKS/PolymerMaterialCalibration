'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'..'),url=require('node:url').pathToFileURL(base+path.sep).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(4500);
  const text=id=>p.locator('#'+id).innerText();
  const download=async id=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)]);return fs.readFileSync(await d.path(),'utf8')};
  for(const id of ['metal','history','correlate','coverage','volume']){
    await p.goto(url+id+'.html');
    assert.deepEqual(errors,[]);await p.waitForTimeout(160);
    if(id!=='coverage')assert.equal(await text('error'),'');
    if(process.argv[2])await p.screenshot({path:path.join(process.argv[2],id+'.png')});
    if(id==='volume'){
      assert.match(await text('stats'),/2000/);
      assert.match(await download('keyword'),/VOLUMETRIC TEST DATA/);
      await p.selectOption('#mode','die');
      assert.ok(await p.isHidden('#keyword'));assert.match(await text('parameters'),/Idealized K/);
      await p.selectOption('#mode','lateral');assert.ok(await p.isHidden('#keyword'));assert.match(await download('download'),/volume_change_pct/);
      await p.selectOption('#mode','loss');assert.match(await text('parameters'),/2000/);
      await p.setInputFiles('#file',{name:'pressure.csv',mimeType:'text/csv',buffer:Buffer.from('pressure_MPa,apparent_loss_mm3,system_loss_mm3\n0,0,0\n2,1,0\n4,2,0\n6,3,0')});
      await p.waitForFunction(()=>document.querySelector('#limit').value==='');
      await p.fill('#volume','500');await p.fill('#limit','6');await p.click('#run');
      assert.match(await text('parameters'),/1000/);assert.doesNotMatch(await download('keyword'),/SYNTHETIC/);
    }
    if(id==='history'){
      assert.match(await download('save'),/MULLINS EFFECT/);
      await p.selectOption('#source','dma');await p.click('#run');assert.match(await download('rateSave'),/fit_tan_delta/);
      await p.setInputFiles('#file',path.join(base,'abaqus_link/history/equilibrium.csv'));
      await p.waitForFunction(()=>document.querySelector('#rate').value==='');
      await p.selectOption('#source','off');await p.click('#run');assert.doesNotMatch(await download('save'),/VISCOELASTIC/);
    }
    if(id==='metal'){
      assert.match(await download('cardSave'),/\*PLASTIC/);
      await p.setInputFiles('#file',path.join(base,'abaqus_link/demo/metal.csv'));
      await p.waitForFunction(()=>document.querySelector('#limit').value==='');
      await p.fill('#limit','.001');await p.fill('#onset','.0012');await p.click('#run');assert.doesNotMatch(await download('cardSave'),/DEMO_/);
      await p.selectOption('#kind','elastic');await p.click('#run');assert.doesNotMatch(await download('cardSave'),/PLASTIC/);
    }
    if(id==='correlate'){
      await p.click('button:has-text("Penalty")');assert.match(await text('params'),/P36/);
      const study=await download('project');assert.match(await download('points'),/distance_mm/);
      await p.setInputFiles('#test',path.join(base,'abaqus_link/contact/reference.csv'));
      await p.setInputFiles('#files',['direct','contact'].map(n=>path.join(base,'audit/'+n+'.csv')));
      await p.selectOption('#unit','N/mm');for(const k of ['lt','ls','st','ft'])await p.fill('#'+k,'1');
      await p.click('#run');assert.equal(await text('error'),'');assert.match(await download('report'),/direct.csv,N\/mm/);
      await p.setInputFiles('#restore',{name:'study.json',mimeType:'application/json',buffer:Buffer.from(study)});
      await p.waitForSelector('button:has-text("Direct")');
    }
    if(id==='coverage'){
      assert.match(await text('count'),/228 of 228/);
      await p.fill('#search','Mullins');assert.match(await text('table'),/Hyperelastic-Mullins-Viscoelastic/);
    }
    await p.setViewportSize({width:360,height:800});await p.waitForTimeout(60);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
    await p.setViewportSize({width:1440,height:960});
  }
  await p.goto(url+'materials.html');await p.click('#demo');
  assert.equal((await download('download')).trim(),fs.readFileSync(path.join(base,'abaqus_link/demo/material.inp'),'utf8').trim());
  const lib=await download('save');
  await p.locator('#list button:has-text("Edit copy")').first().click();await p.click('#add');
  assert.ok(await p.isDisabled('#download'));assert.match(await text('warning'),/Duplicate/);
  await p.reload();await p.setInputFiles('#restore',{name:'lib.json',mimeType:'application/json',buffer:Buffer.from(lib)});
  await p.waitForSelector('#list button');assert.match(await download('download'),/DEMO_METAL/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(url+'records.html');await p.selectOption('#op','true');await p.fill('#arg','stress_MPa');await p.click('#apply');
  assert.match(await download('save'),/log_strain,true_MPa/);
  await p.selectOption('#x','3');await p.selectOption('#y','4');await p.click('#plus');await p.click('#pan button:first-child');
  assert.equal((await download('png')).slice(1,4),'PNG');
  await p.click('#undo');assert.doesNotMatch(await download('save'),/log_strain/);await p.click('#redo');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(url+'prepare.html');await p.click('#add');await p.click('button:has-text("Duplicate")');
  assert.equal(await p.locator('#list select').count(),2);
  assert.equal((await download('save')).trim().split('\n').length,7);
  await p.locator('#list select').nth(1).selectOption('check');
  assert.match(await download('save'),/tension,check/);
  assert.deepEqual(errors,[]);
  console.log('PASS advanced views, exports, local files, case roles, project roundtrip, mobile widths and catalog.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
