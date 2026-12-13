// Optional browser regression suite. Requires Playwright Core and installed Chrome.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const project=path.resolve(__dirname,'..');
const baseURL=require('node:url').pathToFileURL(project+path.sep).href;
async function part0(){
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const p=await browser.newPage({viewport:{width:1340,height:930}});
 let errors=[];p.on('pageerror',err=>errors.push(String(err)));p.setDefaultTimeout(4500);
 await p.goto(baseURL+'index.html');
 const text=id=>p.locator('#'+id).innerText();
 console.log(await text('scores'));
 await p.selectOption('#series','3');await p.click('#scores button:has-text("Yeoh")');
 await p.click('#exports summary');assert.match(await text('card'),/YEOH/);
 await p.fill('#bulk','2000');
 async function download(id){
   const [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)]);return fs.readFileSync(await d.path(),'utf8');
 }
 const card=await download('download');assert.match(card,/DEMO_/);assert.match(card,/1\.0000000000e-3/);
 assert.match(await download('save'),/residual_MPa/);
 await p.click('#forces');assert.match(await text('scores'),/breakaway/);
 await p.selectOption('#series','2');assert.match(await text('stats'),/End test/);
 assert.match(await download('save'),/withdrawal/);
 await p.click('#material');await p.click('#editCsv');await p.fill('#data','broken');await p.click('#run');
 assert.ok(await text('error'));assert.equal(await p.locator('#exports').isVisible(),false);
 await p.setInputFiles('#file',{name:'real_format.csv',mimeType:'text/csv',buffer:Buffer.from('series,mode,role,strain,stress_MPa\nA,tension,fit,0,0\nA,tension,fit,0.1,0.12\nA,tension,fit,0.2,0.19\nA,tension,fit,0.3,0.26\nA,tension,fit,0.4,0.31\nA,tension,fit,0.5,0.33')});
 await p.waitForSelector('#exports');assert.doesNotMatch(await text('card'),/DEMO/);
 await p.click('#demo');await p.setViewportSize({width:360,height:790});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(fs.existsSync(path.join(project,'guide.html'))){
 await p.click('#helpLink');await p.waitForSelector('#volume');
 for (const width of [360,1180]){
 await p.setViewportSize({width,height:900});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 }
 assert.deepEqual(errors,[]);console.log('Browser checks passed.');
} finally {await browser.close();}
}
async function part1(){const b=await chromium.launch({channel:'chrome',headless:true});
try{const page=await b.newPage();page.setDefaultTimeout(4000);
const err=[];page.on('pageerror',e=>err.push(e.message));
await page.goto(baseURL+'lab.html');
const t=id=>page.locator('#'+id).textContent();
for(const k of ['convert','prony','friction','skin','score','simulate','legacy']){
 await page.selectOption('#kind',k);console.log(k,await t('error'),(await t('summary')).slice(0,72));assert.equal(await t('error'),'');
 if(k==='prony')assert.match(await t('summary'),/G₀ = 1 /);
}
const base='C:/Program Files/PolymerFEM/MCalibration/';
if(fs.existsSync(base)) for(const dir of ['MCalibration_Test_Cases','Model_Library']){
 for(const name of fs.readdirSync(base+dir).filter(n=>n.endsWith('.mcal'))){
   await page.setInputFiles('#source',base+dir+'/'+name);
   await page.waitForFunction(()=>document.getElementById('save').disabled===false||document.getElementById('error').textContent.length>0);
   assert.equal(await t('error'),'');
   console.log(name.slice(0,14),await page.locator('#table tr').count());
   if(name==='example_01.mcal'){
    await page.check('#confirm');console.log(await t('summary'));assert.match(await t('summary'),/eight-chain/);
    const [out]=await Promise.all([page.waitForEvent('download'),page.click('#branch')]);
    const s=fs.readFileSync(await out.path(),'utf8');
    const R=require(path.join(project,'engine.js'));
    console.log('branch',R.coupons(s)[0].points.length);
    
   }
   if(name==='example_03.mcal'){await page.selectOption('#case','1');assert.match(await t('summary'),/Metadata only/);}
   await page.selectOption('#case',{index:await page.locator('#case option').count()-1});
   assert.equal(await t('error'),'');
 }
}
assert.deepEqual(err,[]);console.log('Lab OK');
}finally{await b.close()}}
async function part2(){
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1080,height:990}});p.setDefaultTimeout(4000);
  let issues=[];p.on('pageerror',e=>issues.push(String(e)));
  const site=baseURL;
  const download=async(sel)=>{const [f]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return fs.readFileSync(await f.path());};
  await p.goto(site+'prepare.html');
  await p.setInputFiles('#file',{name:'row.csv',mimeType:'text/csv',buffer:Buffer.from("Start\r\nt[s],gauge[mm],force[N]\r\n0,0,0\r\n1,1,3\r\n2,2,5\r\n3,3,8\r\n4,4,11\r\n5,5,14\r\n6,6,15")});
  await p.waitForFunction(()=>document.querySelector('#source').textContent==='row.csv');
  await p.fill('#start','3');await p.fill('#gauge','20');await p.fill('#area','8');await p.click('#load');
  await p.click('#smooth');await p.click('#undo');await p.click('#redo');await p.fill('#size','15');await p.click('#resample');
  await p.click('#add');const csv=await download('#save');
  assert.equal(csv.toString().trim().split('\n').length,16);
  const log=JSON.parse((await download('#log')).toString());assert.equal(log[0].operations.length,3);
  await p.goto(site+'index.html');await p.setInputFiles('#file',{name:'prepared.csv',mimeType:'text/csv',buffer:csv});
  await p.waitForFunction(()=>document.querySelector('#status').classList.contains('real'));
  await p.click('#scores button:has-text("Neo-Hooke")');
  await p.click('#zoom');await p.click('#zoom');const png=await download('#png');assert.equal(png[1],80);
  await p.click('summary:has-text("Project")');await p.fill('#notes','Note1');const project=await download('#project');
  await p.click('#demo');await p.click('#projectTools summary');await p.fill('#notes','changed');
  await p.setInputFiles('#restore',{name:'project.json',mimeType:'application/json',buffer:project});
  await p.waitForFunction(()=>document.querySelector('#notes').value==='Note1');
  assert.match(await p.locator('#card').textContent(),/NEO HOOKE/);
  for(const url of ['guide.html','prepare.html','lab.html','index.html']){
    await p.goto(site+url);await p.setViewportSize({width:360,height:800});
    console.log(url,await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(issues,[]);console.log('PASS: data prep → CSV → fit → plot → JSON → reload. Mobile widths and script errors OK.');
 }finally{await b.close();}
}
(async()=>{await part0();await part1();await part2();})().catch(e=>{console.error(e);process.exitCode=1});
