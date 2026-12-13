/* Run from a fresh job directory. Equal pressure in three directions vs confined axial loading. */
'use strict';
const fs=require('node:fs'),R=require('../engine');
const V=require('../volume');
const sample='pressure_MPa,J\n'+[0,2,4,6,8,10,15,20].map(p=>p+','+(1-p/2000)).join('\n');
const hydro=V.analyze(sample,{kind:'hydro',limit:10});
const deck=['*HEADING','Synthetic 10 mm cubes. Isotropic pressure vs rigid lateral restraint. N mm MPa'];
const bc=[];
for(const k of [0,1]){
  const group=k?'DIE':'HYDRO';
  const nodes=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const labels=nodes.map((_,j)=>10*k+j+1);
  deck.push('*NODE');
  nodes.forEach(([x,y,z],j)=>{
    deck.push([labels[j],10*x+20*k,10*y,10*z].join(','));
    [x,y,z].forEach((side,dir)=>{
      if(!side||(k&&dir<2))bc.push([labels[j],dir+1,dir+1,0].join(','));
    });
  });
  deck.push('*ELEMENT,TYPE=C3D8H,ELSET='+group,[k+1,...labels].join(','),
    '*SOLID SECTION,ELSET='+group+',MATERIAL=DEMO_BULK',',');
  // One unknown normal motion per coupon. Preserve equal stretches for hydrostatic
  // compression and a flat axial face for laterally restrained compression.
  nodes.forEach((loc,j)=>loc.forEach((side,dir)=>{
    if(side&&(!k||dir===2)&&!(j===6&&dir===2))
      deck.push('*EQUATION','2',[labels[j],dir+1,'1.',labels[6],3,'-1.'].join(','));
  }));
}
const coefficient=R.card({id:'neo',c:[.5]},'BULK',hydro.bulk,true).trimEnd();
const fitted=['** SYNTHETIC INPUT CHECK','*MATERIAL,NAME=DEMO_BULK','*HYPERELASTIC,NEO HOOKE,TEST DATA INPUT',
  '*UNIAXIAL TEST DATA',...[.05,.1,.2,.3,.4,.5].map(e=>[(1+e)-(1+e)**-2,e].join(', ')),
  V.keyword(hydro,true).trimEnd()].join('\n');
deck.push(process.argv.includes('--test-data')?fitted:coefficient,
  '*BOUNDARY',...bc,'*STEP,NAME=VOLUME,NLGEOM=YES,INC=150,UNSYMM=YES','*STATIC','0.1,1.,1e-7,0.1',
  '*DLOAD','HYDRO,P2,20.','HYDRO,P4,20.','HYDRO,P5,20.','DIE,P2,20.',
  '*OUTPUT,FIELD,FREQUENCY=1','*NODE OUTPUT','U,RF','*ELEMENT OUTPUT','S,EVOL','*END STEP','');
fs.writeFileSync('pressure.inp',deck.join('\n'),{flag:'wx'});
