'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const L=require('../lab');
function near(x,y,tol=1e-8){assert.ok(Math.abs(x-y)<tol,[x,y].join(' vs '));}
const log=Math.log(.8);
const c=L.transform('time_s,strain,stress\n0,0,0\n1,'+log+',-800',{trueStress:true,log:true,unit:.001});
near(c.table[2][1],-.2);near(c.table[2][2],-1);
const d=L.transform('time_s,strain,stress\n0,0,0\n1,-.2,-1',{trueStress:false,log:false,unit:1});
near(d.table[2][4],-.8);near(d.table[2][3],log);
const t=[0,.04,.08,.1,.21,.3,.5,.75,1,2,3,5,10,20,50];
const y=t.map(s=>{
  const g=.1*Math.min(s,.1);
  const val=k=>k*.1*(1-Math.exp(-Math.min(.1,s)/k))*Math.exp(-Math.max(0,s-.1)/k);
  return [s,g,.6*g+.29*val(.2)+.11*val(4)].join(',');
});
const raw='time_s,gamma,tau_MPa\n'+y.join('\n');
const result=L.relaxation(raw,[.2,4]);
near(result.G,1);near(result.terms[0][0],.29);near(result.terms[1][0],.11);
assert.throws(()=>L.relaxation(raw,[0,1]));assert.throws(()=>L.relaxation(raw,[.2,.2]));
near(L.pairs('pair,native,core\n1,3,2\n2,4,3').table[1][4],50);
near(L.friction('time_s,slip_mm,pull_N,blank_N,N1_N,N2_N\n1,.1,-42,-2,50,50').table[1][2],.4);
console.log('PASS: conversion, shear spectrum, paired effects and signed friction.');
const obs=fs.readFileSync(path.join(__dirname,'../audit/example01_prediction.csv'),'utf8');
const prediction=L.numericTable(obs,'time_s,log_strain,predicted_true_MPa');
assert.equal(prediction.length,235);
const original=process.argv[2]||'C:/Program Files/PolymerFEM/MCalibration/MCalibration_Test_Cases/example_01.mcal';
if(!original||!fs.existsSync(original)) {
  console.log('Optional live reference check: pass the full path to the installed example_01.mcal');
} else {
  const data=fs.readFileSync(original,'utf8');
  const column=name=>data.split('<'+name+'>')[1].split('</'+name+'>')[0].split(',').map(Number);
  const param=name=>Number(data.split('<param name="'+name+'"><val>')[1].split('<')[0]);
  const t0=column('exp_time'),e0=column('exp_strain'),test=column('exp_stress');
  assert.equal(test.length,235);
  const est=prediction.map(([t,e],i)=>{
    near(t,t0[i]);near(e,e0[i]);return L.eight(e,param('mu'),param('lambdaL'));
  });
  const reference=prediction.map(r=>r[2]);
  const gap=Math.max(...est.map((s,i)=>Math.abs(s-reference[i])));
  const s=L.scores(test,reference);
  near(s.measured,14.3373,5e-5);near(s.predicted,13.9235,5e-5);
  assert.ok(gap<.00006);
  console.log('PASS: 235 matching times and strains.',s,'max |incompressible - reference| MPa:',gap);
}
