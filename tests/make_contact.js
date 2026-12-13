'use strict';
const fs=require('node:fs'),path=require('node:path'),R=require('../engine');
const out=path.resolve(__dirname,'../abaqus_link/contact');
fs.mkdirSync(out,{recursive:true});
const save=(file,text)=>fs.writeFileSync(path.join(out,file),text);
const lines=['*HEADING','RC verification. Half-width 2D block and analytical punch. N-mm-MPa.','*NODE'];
for(let i=0;i<=5;i++)for(let j=0;j<=5;j++)lines.push([i*6+j+1,j,i].join(','));
lines.push('101,0.,5.','*ELEMENT, TYPE=CPE4H, ELSET=STRIP');
for(let i=0;i<5;i++)for(let j=0;j<5;j++){
 const n=i*6+j+1; lines.push([5*i+j+1,n,n+1,n+7,n+6].join(','));
}
lines.push('*SOLID SECTION, ELSET=STRIP, MATERIAL=DEMO_PAD','1.0,','*INCLUDE, INPUT=material.inp',
 '*NSET,NSET=RC_LOAD','101','*NSET,NSET=RC_TRACK','6,12,18,24,30,36',
 '*NSET,NSET=RC_BASE','1,2,3,4,5,6','*NSET,NSET=SYMX','1,7,13,19,25,31',
 '*ELSET, ELSET=EDGE','21,22,23,24,25','*SURFACE, TYPE=ELEMENT, NAME=TOP','EDGE,S3',
 '*SURFACE, TYPE=SEGMENTS, NAME=PUNCH','START,15.,5.','LINE,-3.,5.',
 '*RIGID BODY, REF NODE=101, ANALYTICAL SURFACE=PUNCH',
 '*SURFACE INTERACTION, NAME=SLIDE','1.,','*SURFACE BEHAVIOR, PRESSURE-OVERCLOSURE=HARD',
 '*CONTACT PAIR, INTERACTION=SLIDE, TYPE=SURFACE TO SURFACE','TOP,PUNCH',
 '*BOUNDARY','SYMX,1,1','RC_BASE,2,2','RC_LOAD,1,1','RC_LOAD,6,6',
 '*STEP, NAME=CLOSE, NLGEOM=YES, INC=200','*STATIC','0.05,1.,1.e-7,0.05',
 '*BOUNDARY','RC_LOAD,2,2,-1.5','*OUTPUT, FIELD, FREQUENCY=1','*NODE OUTPUT','U,RF',
 '*CONTACT OUTPUT','CSTRESS,CDISP','*OUTPUT,HISTORY,FREQUENCY=1','*ENERGY OUTPUT','ALLIE,ALLSD,ALLAE',
 '*END STEP','');
save('model.inp',lines.join('\n'));
save('direct.inp',lines.join('\n').replace('OVERCLOSURE=HARD','OVERCLOSURE=HARD, DIRECT').replace('TYPE=SURFACE TO SURFACE','TYPE=SURFACE TO SURFACE, TRACKING=STATE'));
save('material.inp',R.card({id:'neo',c:[.5]},'PAD',null,true));
const rows=['deflection_mm,force_N,point,x_mm,y_mm'];
for(let i=0;i<=20;i++){
 const d=1.5*i/20,l=1-d/5;
 for(let j=1;j<=6;j++)rows.push([d,5*(l**-3-l),'P'+j*6,5/l,(j-1)*l].join(','));
}
save('reference.csv',rows.join('\n')+'\n');
