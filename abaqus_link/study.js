/* node abaqus_link/study.js SETTINGS.json NEW_FOLDER [--solve]
   Runs only local, reviewed Abaqus decks. Reuses the same objective as the browser. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const C=require('../correlation');
const read=file=>fs.readFileSync(file,'utf8');
function check(ok,message){if(!ok)throw Error(message)}
function study(config,folder,solve=false){
 const root=path.dirname(path.resolve(config)),source=read(config),s=JSON.parse(source);
 const load=k=>read(path.resolve(root,k)),save=(f,x)=>fs.writeFileSync(path.join(folder,f),x,{flag:'wx'});
 const ref=load(s.reference),test=C.parse(ref);
 const results=[],cases=[];
 check(!fs.existsSync(folder),'Choose a fresh study folder.');
 check(Array.isArray(s.variants)&&s.variants.length>0,'Specify at least one candidate.');
 const ids=new Set();
 const specs=s.variants.map(v=>{
    check(/^[A-Za-z0-9_][A-Za-z0-9_-]*$/.test(v.name)&&!ids.has(v.name.toLowerCase()),'Use unique, simple case names.');
    ids.add(v.name.toLowerCase());
    if(v.csv)return {name:v.name,csv:load(v.csv)};
    const used=new Set(),params=v.parameters||{};
    function render(template){
      const text=load(template).replace(/\{\{([a-zA-Z0-9_]+)\}\}/g,(_,key)=>{
        const n=params[key],bounds=s.bounds?.[key];
        check(Number.isFinite(n)&&Array.isArray(bounds)&&bounds.length===2&&bounds.every(Number.isFinite)&&bounds[0]<=n&&n<=bounds[1],'Check numeric value and bounds for '+key);
        used.add(key);
        return n.toExponential(12);
      });
      check(!text.includes('{{')&&!text.includes('}}'),'Check template placeholders.');
      return text;
    }
    const deck=render(v.deck||s.deck),material=render(v.material||s.material);
    check(used.size===Object.keys(params).length,'Unused parameters in '+v.name);
    return {name:v.name,deck,material};
 });
 fs.mkdirSync(folder,{recursive:true});
 save('settings.json',source);save('reference.csv',ref);
 for(const v of specs){
   let {name,csv}=v;
   if(csv==null){
     const base=path.join(folder,name);
     save(name+'_model.inp',v.deck);save(name+'_material.inp',v.material);
     if(!solve)continue;
     const args=[path.join(__dirname,'run.py'),base+'_model.inp',base+'_material.inp',base];
     for(const key of ['step','base','axis','sign','track','load','plane','cpus','map']){
       if(s[key]!=null)args.push('--'+key,key==='map'?path.resolve(root,s.map):String(s[key]));
     }
     const child=spawnSync('python',args,{stdio:'inherit'});
     check(child.status===0,'Job failed for '+name+'. Check solver diagnostics.');
     csv=read(path.join(base,'candidate.csv'));
   }
   results.push({name,result:C.compare(test,C.parse(csv),s.options)});
   save(name+'_candidate.csv',csv);cases.push({name,csv});
 }
 if(results.length!==specs.length){
   console.log('Decks staged only. Use --solve with a new output path to run all jobs.');
   return [];
 }
 results.sort((a,b)=>a.result.score-b.result.score);
 const {perLength,testLength,modelLength,factor=1,target,forceTol,shapeTol}=s.options;
 const project={version:1,study:{demo:!!s.synthetic,test:ref,testName:s.reference,cases},opts:{unit:perLength?'N/mm':'N',lt:testLength,ls:modelLength,factor,target,ft:forceTol,st:shapeTol}};
 save('comparison.json',JSON.stringify(project));
 save('ranking.csv',C.report(results));console.log(C.report(results));return results;
}
if(require.main===module){
 const [cfg,dir,flag]=process.argv.slice(2);
 check(cfg&&dir&&(!flag||flag==='--solve'),'Usage: node abaqus_link/study.js SETTINGS.json NEW_FOLDER [--solve]');
 study(cfg,dir,flag==='--solve');
}
module.exports=study;
