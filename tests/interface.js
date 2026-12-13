'use strict';
// Optional offline UI regression checks. Requires playwright-core and Chrome.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site=require('node:url').pathToFileURL(path.resolve(__dirname,'..')+path.sep).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:860}});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push('Failed resource '+r.url()));
  const go=name=>p.goto(site+name);
  const click=s=>p.click(s);
  const lang=code=>click('#language button[value='+code+']');
  const theme=code=>click('#theme button[value='+code+']');
  const txt=id=>p.locator('#'+id).textContent();
  const download=async id=>{
    const [item]=await Promise.all([p.waitForEvent('download'),click('#'+id)]);
    return fs.readFileSync(await item.path(),'utf8');
  };
  const state=()=>p.evaluate(()=>[document.documentElement.lang,document.documentElement.dataset.theme]);
  const fitState=()=>p.evaluate(()=>['name','bulk','data','series','notes'].map(id=>document.getElementById(id).value));
  const bodyWidth=async name=>{
    const width=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
    assert.ok(width[0]<=width[1],name+' overflow '+width.join(' / '));
  };
  await go('index.html');
  assert.deepEqual(await state(),['en','light']);
  await p.selectOption('#series','1');
  await click('#scores button:has-text("Neo-Hooke")');
  await p.fill('#name','Rubber');await p.fill('#bulk','1900');
  await click('#projectTools summary');await p.fill('#notes','テスト · Rubber');
  const input=await fitState(),material=await download('download'),csv=await download('save');
  assert.match(material,/NAME=DEMO_Rubber/i);
  await lang('ja');await theme('dark');
  assert.deepEqual(await state(),['ja','dark']);
  assert.match(await txt('title'),/ゴム/);assert.match(await txt('tableTitle'),/比較/);
  assert.deepEqual(await fitState(),input);
  assert.equal(await download('download'),material);
  assert.equal(await download('save'),csv);
  await click('#zoom');assert.ok(await p.isHidden('#measurementPanel'));
  await p.keyboard.press('Escape');assert.ok(await p.isVisible('#measurementPanel'));
  await p.focus('#chart');await p.keyboard.press('ArrowRight');
  assert.match(await txt('readout'),/残差/);
  await click('#forces');await click('#material');
  assert.deepEqual(await fitState(),input);
  assert.equal(await download('download'),material);
  await click('#editCsv');
  await p.fill('#data','broken');
  await click('#run');assert.match(await txt('error'),/ヘッダー/);
  await lang('en');assert.match(await txt('error'),/header/);
  await lang('ja');assert.equal(await p.inputValue('#data'),'broken');
  await p.fill('#data',input[2].replaceAll('tension_01','Metal'));await click('#run');
  assert.equal(await p.locator('.seriesName').first().textContent(),'Metal');
  await click('#forces');assert.match(await txt('seriesList'),/引抜き/);
  assert.match(await download('save'),/withdrawal/);
  await p.reload();assert.deepEqual(await state(),['ja','dark']);
  await click('#navigation a[href="history.html"]');
  assert.deepEqual(await state(),['ja','dark']);
  const card=await download('save');
  assert.match(card,/MULLINS EFFECT/);assert.match(card,/VISCOELASTIC/);
  await lang('en');await theme('light');assert.equal(await download('save'),card);
  await p.reload();assert.deepEqual(await state(),['en','light']);
  await lang('ja');await theme('dark');
  await p.setViewportSize({width:360,height:800});
  await click('#menu');assert.ok(await p.isVisible('#navigation'));
  await p.keyboard.press('Escape');assert.ok(await p.isHidden('#navigation'));
  await click('#menu');await click('#navigation a[href^="prepare.html"]');
  assert.deepEqual(await state(),['ja','dark']);
  assert.equal(await p.inputValue('#mode'),'tension');
  assert.equal(await p.inputValue('#role'),'fit');
  await click('#add');assert.match(await download('save'),/tension,fit/);
  await go('records.html?lang=ja&theme=dark');
  await p.fill('#csv','Metal,Time\n0,1\n1,2\n2,3');
  await click('#run');assert.match(await txt('table'),/MetalTime/);
  assert.equal(await p.locator('#x option').first().textContent(),'Metal');
  assert.match(await download('save'),/Metal,Time/);
  await go('guide.html?lang=ja&theme=light');
  assert.equal(await p.locator('.guideJA:visible:not(button)').count(),8);
  assert.ok(await p.isHidden('#tests .guideText'));
  await click('#tests button.guideJA');assert.ok(await p.isVisible('#tests .guideText'));
  await lang('en');assert.equal(await p.locator('.guideText:visible').count(),8);
  await go('coverage.html?lang=ja');
  await p.fill('#search','非圧縮');assert.ok((await p.locator('#table tr').count())>1);
  console.log('PASS: bilingual data entry, persistence, navigation, guide, language-neutral files.');
  for(const file of ['index.html','index.html#forces','history.html','metal.html','volume.html','prepare.html','records.html','lab.html','materials.html','correlate.html','coverage.html','guide.html']){
    await go(file);
    const fieldValues=()=>p.evaluate(()=>[...document.querySelectorAll('main input,main select,main textarea')].map(el=>el.value));
    const before=await fieldValues();
    for(const locale of ['ja','en']){
      await lang(locale);
      const heading=await p.locator('main h1').first().innerText();
      assert.equal(/[ぁ-龯]/.test(heading),locale==='ja',file+' '+heading);
      for(const style of ['dark','light']){
        await theme(style);
        assert.deepEqual(await state(),[locale,style]);
        assert.deepEqual(await fieldValues(),before,file+' input changed');
        for(const width of [360,768,1024,1440]){
          await p.setViewportSize({width,height:850});
          await bodyWidth(file+' '+locale+' '+style);
        }
      }
    }
    assert.deepEqual(errors,[],file);
    console.log('PASS',file);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
