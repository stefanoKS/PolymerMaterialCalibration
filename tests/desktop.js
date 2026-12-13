'use strict';
// Navigation and primary-model controls shared between desktop WebView2 and browser builds.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await b.newPage({viewport:{width:1366,height:850}});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const data=await p.inputValue('#data');
    const card=()=>p.textContent('#card');
    assert.equal(await p.inputValue('#activeModel'),'yeoh');
    for(const [id,keyword] of Object.entries({neo:'NEO HOOKE',mr:'MOONEY-RIVLIN',ab:'ARRUDA-BOYCE',ogden:'OGDEN, N=2',yeoh:'YEOH'})){
      await p.selectOption('#activeModel',id);
      assert.ok((await card()).includes('*HYPERELASTIC, '+keyword));
      assert.equal(await p.textContent('#scores .chosen button'),await p.textContent('#activeModel option:checked'));
    }
    await p.click('#collapse');
    assert.ok((await p.locator('#sidebar').boundingBox()).width<100);
    assert.equal(await p.inputValue('#data'),data);
    await p.keyboard.press('Control+k');
    await p.fill('#toolQuery','Part forces');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#activeModel',{state:'hidden'});
    await p.click('#material');
    assert.equal(await p.inputValue('#data'),data);
    await p.click('#theme button[value=dark]');
    await p.click('#language button[value=ja]');
    assert.equal(await p.getAttribute('#activeModel','aria-label'),'選択中のモデル');
    await p.click('#finder');
    await p.fill('#toolQuery','Mullins');
    assert.equal(await p.locator('#toolResults button').count(),1);
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await p.waitForURL(/history\.html/);
    await p.click('#finder');await p.fill('#toolQuery','体積変化');
    assert.ok(await p.locator('#toolResults button').count()>=1);
    await p.keyboard.press('Escape');
    assert.ok(await p.isHidden('#toolFinder'));
    assert.deepEqual(errors,[]);
    console.log('PASS desktop picker, exported active law, collapsed navigation, keyboard search, EN/JA labels.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
