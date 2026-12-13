'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=require('../engine'),H=require('../history'),M=require('../metal'),C=require('../correlation'),L=require('../lab');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T=require('../records');
const tab=T.parse('e,s\n0.01,0\n0.11,10\n0.21,20');
const fix=T.edit(tab,'toe',0,1,3,'s');
near(fix.rows[1][0],.1);near(tab.rows[1][0],.11);
near(T.edit(fix,'rate',0,1,3,'.1').rows[2][2],2);
near(T.edit(fix,'true',0,1,3,'s').rows[2][3],24);
assert.equal(T.edit(tab,'shift',0,1,3,'').rows.length,2);
assert.throws(()=>T.edit(tab,'rename',0,1,3,'s'));
assert.deepEqual(T.parse(T.csv(tab)),tab);
function near(x,y,tol=1e-8){assert.ok(Number.isFinite(x)&&Math.abs(x-y)<tol,x+' vs '+y)}
const o={limit:.001,onset:.0012,area:6},m=M.fit(M.demo,o);
near(m.E,200000);near(m.nu,.3);near(m.load,2382);assert.ok(m.proof>255&&m.proof<260);
assert.equal(m.plastic[0].p,0);assert.equal(m.plastic.length,10);assert.equal(m.warnings.length,1);
near(m.plastic[3].p,Math.log(1.005)-265*1.005/2e5);
assert.equal(M.card(M.fit(M.toCSV(m),{E:m.E,nu:m.nu}),'A'),M.card(m,'A'));
const raw='delta_mm,force_N,transverse\n'+M.demo.split('\n').slice(1).map(row=>{const [e,s,t]=row.split(',').map(Number);return [e*25,s*6,t]}).join('\n');
near(M.fit(raw,{...o,gauge:25}).plastic[1].s,m.plastic[1].s);
assert.ok(!M.card(M.fit(M.demo,{limit:.001,elasticOnly:true}),'A').includes('*PLASTIC'));
assert.throws(()=>M.fit(M.demo,{...o,onset:.003}));assert.throws(()=>M.fit(M.demo,{...o,nu:.5}));
assert.throws(()=>M.fit('plastic_strain,true_MPa\n0,100\n.01,90',{E:2e5,nu:.3}));
for(const [id,c] of Object.entries({neo:[.31],mr:[.3,.07],yeoh:[.3,-.02,.006],ogden:[.25,-2,.18,3],ab:[.5,3]})){
 for(const mode of R.modes){
   const e=mode==='compression'?-.3:.46,h=1e-6,F=x=>H.energy({id,c},{mode,e:x});
   near((F(e+h)-F(e-h))/(2*h),R.stress(id,c,{mode,e})*(mode==='biaxial'?2:1),1e-6);
 }
}
const curve=H.example(),sp=L.relaxation(H.relaxation,H.times);
for(const s of [sp,L.dynamic(H.dma,H.times)]){
 near(s.G,1);near(s.eq,.55);near(s.terms[1][0],.14);near(s.score.rmse,0);
 const fit=H.solve(curve,'neo',true,s);
 near(fit.damage.r,2,1e-5);near(fit.damage.beta,.22,1e-5);near(fit.damage.m,.05,1e-5);
 near(fit.damage.check,0,1e-6);
 const card=H.card(fit,'A');assert.match(card,/MODULI=LONG TERM/);assert.match(card,/MULLINS EFFECT/);assert.match(card,/VISCOELASTIC/);
 const perturbed=curve.replace(/^(B,.*?,check,[^,]+,[^,]+,)([^\n]+)$/gm,(_,a,b)=>a+Number(b)*1.25);
 const changed=H.solve(perturbed,'neo',true,s);assert.equal(H.card(changed,'A'),card);assert.ok(changed.damage.check>.02);
}
assert.throws(()=>H.solve(curve.split('\n').slice(0,42).join('\n'),'neo',true));
const d='deflection_mm,force_N,point,x_mm,y_mm\n';
const opts={forceTol:.1,shapeTol:.01};
const synced=C.synchronize('time_s,deflection_mm,force_N\n0,0,0\n1,2,3\n2,3,5','time_s,point,x_mm,y_mm\n0,A,2,1\n1,A,3,4',.5);
assert.equal(C.parse(synced).a.length,5);assert.match(synced,/2.5,4,A,3,4/);
const test=C.parse(d+'0,0,P1,0,0\n0.5,1,-,-,-\n1,2,P1,1,2');
const sim=C.parse(d+'0,0,P1,0,0\n.25,1.5,P1,.25,.5\n1,2,P1,1,2');
const rr=C.compare(test,sim,{...opts,target:.25});
near(rr.rms,1/Math.sqrt(3));near(rr.end.e,1);near(rr.shape,0);assert.ok(!rr.within);
const scaled=C.compare(test,C.parse(d+'0,0,P1,0,0\n1,1,P1,4,6'),{...opts,perLength:true,testLength:20,modelLength:10});
near(scaled.rms,0);near(scaled.shape,5);assert.ok(!scaled.within);
assert.throws(()=>C.compare(sim,C.parse(d+'0,0,P1,0,0\n.9,2,P1,1,2'),opts));
assert.throws(()=>C.compare(test,C.parse(d+'0,0,Q,0,0\n1,2,Q,1,2'),opts));
assert.throws(()=>C.parse(d+'0,0,P,0,0\n0,0,P,1,2\n1,2,P,1,2'));
for(const id of ['cube','contact','direct']){
 const ref=read('abaqus_link/'+(id==='cube'?'demo':'contact')+'/reference.csv');
 const r=C.compare(C.parse(ref),C.parse(read('audit/'+id+'.csv')),{forceTol:.02,shapeTol:.005});
 assert.equal(r.within,id!=='contact');
 if(id==='contact')near(r.end.e,-.06923812,1e-6);else{near(r.rms,0,.00002);near(r.shape,0,.000002)}
}
console.log('PASS metal reduction and reimport, 25 energy gradients, multilevel Mullins, rate and DMA fits, holdout isolation, CLD integral, marker checks and Abaqus replay.');
