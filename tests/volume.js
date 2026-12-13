'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const V=require('../volume'),R=require('../engine');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const near=(a,b,t=1e-8)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<t,a+' vs '+b);
const run=(kind,o={})=>V.analyze(V.demo(kind),{kind,limit:10,diameter:10,height:10,G:1,volume:1000,...o});
for(const [kind,header] of Object.entries(V.headers)){
 assert.equal(read('templates/volume_'+kind+'.csv').trim(),header);
 const r=run(kind);assert.equal(V.table(r).length,r.points.length+1);
 if(r.bulk!=null){
   near(r.bulk,2000);near(r.D,.001);near(r.rms,0);
   assert.equal(r.last.p,10);assert.ok(r.largest.p>10);
   const key=V.keyword(r,true);
   assert.match(key,/SYNTHETIC/);assert.match(key,/VOLUMETRIC TEST DATA/);
   assert.equal(key.trim().split('\n').length,r.points.length+2);
   assert.match(R.card({id:'neo',c:[.5]},'A',r.bulk),/1\.0000000000e-3/);
 }else assert.throws(()=>V.keyword(r,false));
}
assert.throws(()=>run('loss',{volume:0}));
assert.throws(()=>run('hydro',{limit:2}));
assert.throws(()=>run('die',{height:0}));
assert.throws(()=>V.analyze('pressure_MPa,J\n0,1\n1,0.99\n2,0.995\n3,0.98',{kind:'hydro',limit:3}));
const lateral=V.analyze('axial_strain,width_strain,thickness_strain\n0,0,0\n.25,-.2,0',{kind:'lateral'});
near(lateral.points[1].J,1);
const M=2000+4/3;
const d=V.analyze(V.headers.die+'\n'+[0,.001,.002,.003].map(x=>[x*M*100+x*200,x*200,x*12,x*2].join(',')).join('\n'),{kind:'die',height:10,diameter:20/Math.sqrt(Math.PI),limit:.003*M,G:1});
near(d.slope,M);near(d.estimate,2000);near(d.points[3].J,.997);assert.equal(d.bulk,null);
const load=name=>{const txt=read(name);return R.read(txt,[txt.split(/\r?\n/)[0].split(',')])};
for(const f of ['audit/volume_checks.csv','audit/volume_data_checks.csv']){
 const a=load(f);assert.equal(a.length,20);
 for(const row of a){near(+row.axial_abs_error_MPa,0,.0001);near(+row.pressure_abs_error_MPa,0,.0001);near(+row.J_abs_error,0,.000001)}
 const csv=V.headers.hydro+'\n0,1\n'+a.filter(r=>r.mode==='hydrostatic').map(r=>r.mean_pressure_MPa+','+r.EVOL_ratio).join('\n');
 near(V.analyze(csv,{kind:'hydro',limit:11}).bulk,2000,.05);
}
const list=read('pilot_runs.csv').trim().split(/\r?\n/).map(x=>x.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/));
const [header,...rows]=list;
assert.equal(rows.length,116);assert.equal(new Set(rows.map(r=>r[0])).size,116);
assert.ok(rows.every(r=>r.length===header.length));
for(const [group,n] of Object.entries({A:39,B:24,M:18,K:9,V:26}))assert.equal(rows.filter(r=>r[1]===group).length,n);
assert.equal(rows.filter(r=>r[1]==='V'&&r[3]==='Q').length,5);
console.log('PASS volume methods, reductions, guards, 40 solver states and 116 planned histories.');
