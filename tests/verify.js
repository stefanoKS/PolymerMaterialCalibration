'use strict';
const assert=require('node:assert/strict');
const R=require('../engine.js');
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol*Math.max(1,Math.abs(b)),a+' != '+b);
function energy(id,c,mode,e) {
  const l=1+e;
  const q=(e+Math.sqrt(e*e+4))/2;
  const stretches=mode==='shear'?[q,1/q,1]:mode==='biaxial'?[l,l,l**-2]:
    mode==='planar'?[l,1/l,1]:[l,1/Math.sqrt(l),1/Math.sqrt(l)];
  const inv=a=>stretches.reduce((s,x)=>s+x**a,0)-3;
  const x=inv(2);
  if(id==='ab'){
    const v=x+3;
    return c[0]*[1/2,1/20,11/1050,19/7000,519/673750].reduce((sum,k,i)=>sum+k*(v**(i+1)-3**(i+1))/c[1]**(2*i),0);
  }
  if(id==='ogden')return 2*c[0]/c[1]**2*inv(c[1])+2*c[2]/c[3]**2*inv(c[3]);
  if(id==='mr')return c[0]*x+c[1]*inv(-2);
  return c[0]*x+(c[1]||0)*x*x+(c[2]||0)*x*x*x;
}
function independent(id,c,mode,e) {
  const h=1e-5;
  return (energy(id,c,mode,e+h)-energy(id,c,mode,e-h))/(2*h*(mode==='biaxial'?2:1));
}
const header='series,mode,role,strain,stress_MPa\n';
for(const [id,c] of Object.entries({neo:[.53],mr:[.32,.09],yeoh:[.4,-.019,.006],ogden:[.21,-2.5,.49,3.5],ab:[.47,3.6]})){
  let csv=header;
  for(const mode of R.modes) {
    for(let i=0;i<=20;i++) {
      const e=i/20*(mode==='compression'?-.4:mode==='biaxial'?.5:1.1);
      const y=i===0?0:independent(id,c,mode,e);
      near(R.stress(id,c,{mode,e}),y);
      csv+=[mode,mode,mode==='compression'?'check':'fit',e,y].join(',')+'\n';
    }
  }
  const groups=R.coupons(csv), model=R.fit(groups).find(x=>x.id===id);
  assert.ok(!model.error,model.error);
  model.c.forEach((v,i)=>near(v,c[i],1e-5));
  near(model.check,0,1e-5);
  const fields=R.card(model,'EPDM',1000).trim().split('\n').at(-1).split(',').map(Number);
  near(fields[c.length],.002);
  assert.equal(fields.length,({neo:2,mr:3,yeoh:6,ogden:6,ab:3})[id]);
  groups[1].points[1].y-=.33;
  const altered=R.fit(groups).find(x=>x.id===id);
  assert.deepEqual(altered.c,model.c);
  assert.ok(altered.check>model.check);
}
// Repeated specimens with only two distinct loaded states cannot identify three or four constants.
const repeats=R.coupons(header+['one','two','three'].flatMap(id=>[0,.2,.5].map(x=>[id,'tension','fit',x,x].join(','))).join('\n'));
for(const model of R.fit(repeats,['ogden','yeoh']))assert.match(model.error,/distinct/);
assert.throws(()=>R.stress('unknown',[1],{mode:'tension',e:.1}));
assert.throws(()=>R.stress('ogden',[1,0,1,2],{mode:'tension',e:.1}));
assert.throws(()=>R.card({id:'mr',c:[1,-1]},'BAD',null));
assert.throws(()=>R.card({id:'ab',c:[1,.8]},'BAD',null));
assert.throws(()=>R.card({id:'neo',c:[Infinity]},'BAD',null));
const raw=R.coupons('series,mode,role,delta_mm,gauge_mm,force_N,area_mm2\nA,compression,fit,0,10,0,20\nA,compression,fit,-1,10,-4,20\nA,compression,fit,-2,10,-9,20');
near(raw[0].points[1].e,-.1);
near(raw[0].points[2].y,-.45);
const planar=R.coupons(header+[0,.1,.2,.3,.4,.5].map(x=>'P,planar,fit,'+x+','+x).join('\n'));
assert.ok(R.fit(planar).find(x=>x.id==='mr').error);
for(const bad of ['A,compression,fit,.2,1','A,tension,fit,,0','A,tension,fit,0,0\nA,tension,fit,.2,1\nA,tension,fit,.1,2','A,biaxial,check,.1,.1'])
  assert.throws(()=>R.coupons(header+bad));
const result=R.compare('phase,x,test_N,fea_N\ninsertion,0,0,0\ninsertion,1,5,4\ninsertion,2,2,6\ndwell,0,5,6\ndwell,10,2,3');
near(result[0].peakPct,20);
near(result[0].workTest,6);
near(result[0].shift,1);
near(result[1].endTest,2);
assert.throws(()=>R.compare('phase,x,test_N,fea_N\ninsertion,1,5,6\ninsertion,1,2,3'));
console.log('PASS: 5 laws x 5 modes vs energy gradients, parameter recovery, held-out data, raw conversion, rank, errors, exports and part metrics.');
if(process.argv[2]){
  const file=require('node:fs').readFileSync(process.argv[2],'utf8');
  let csv=header,mode;
  for(const s of file.split(/\r?\n/)){
    if(s.startsWith('**')||!s.trim())continue;
    if(s.startsWith('*'))mode=({'*UNIAXIAL TEST DATA':'tension','*PLANAR TEST DATA':'planar','*BIAXIAL TEST DATA':'biaxial'})[s.trim().toUpperCase()];
    else if(mode){
      const [y,e]=s.split(',').map(Number);
      csv+=[mode,mode,'fit',e,y].join(',')+'\n';
    }
  }
  const groups=R.coupons(csv);
  assert.equal(groups.length,3);
  const fits=R.fit(groups);
  console.log('Installed Abaqus reference points:',groups.map(g=>[g.mode,g.points.length]));
  console.table(fits.map(x=>({law:x.id,fit_percent:x.fit,flag:x.error||''})));
  assert.ok(fits.find(x=>x.id==='yeoh').fit<10);
}
