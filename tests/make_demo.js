'use strict';
const fs=require('node:fs'),path=require('node:path'),R=require('../engine'),M=require('../metal');
const output=path.join(__dirname,'..','abaqus_link','demo');
fs.mkdirSync(output,{recursive:true});
const save=(name,text)=>fs.writeFileSync(path.join(output,name),text);
const f=M.fit(M.demo,{limit:.001,onset:.0012});
save('metal.csv',M.demo+'\n');
save('hardening.csv',M.toCSV(f));
save('material.inp',R.card({id:'neo',c:[.5]},'RUBBER',null,true)+M.card(f,'METAL',true));
save('model.inp','*HEADING\n'+
'Synthetic RC check. Uncoupled 10 mm rubber compression and 1 mm metal tension.\n'+
['*NODE','1,0,0,0','2,10,0,0','3,10,10,0','4,0,10,0','5,0,0,10','6,10,0,10','7,10,10,10','8,0,10,10',
 '11,20,0,0','12,21,0,0','13,21,1,0','14,20,1,0','15,20,0,1','16,21,0,1','17,21,1,1','18,20,1,1',
 '*ELEMENT,TYPE=C3D8H,ELSET=RUBBER','1,1,2,3,4,5,6,7,8',
 '*ELEMENT,TYPE=C3D8,ELSET=METAL','2,11,12,13,14,15,16,17,18',
 '*SOLID SECTION,ELSET=RUBBER,MATERIAL=DEMO_RUBBER',',',
 '*SOLID SECTION,ELSET=METAL,MATERIAL=DEMO_METAL',',',
 '*NSET,NSET=X0','1,4,5,8,11,14,15,18','*NSET,NSET=Y0','1,2,5,6,11,12,15,16',
 '*NSET,NSET=Z0','1,2,3,4,11,12,13,14','*NSET,NSET=RC_LOAD','3,4,7,8',
 '*NSET,NSET=RC_BASE','1,2,5,6','*NSET,NSET=RC_TRACK','1,2,3,4',
 '*NSET,NSET=METAL_LOAD','12,13,16,17',
 '*INCLUDE,INPUT=material.inp',
 '*STEP, NAME=CLOSE, NLGEOM=YES, INC=200','*STATIC, DIRECT','0.05,1.',
 '*BOUNDARY','X0,1,1,0.','Y0,2,2,0.','Z0,3,3,0.','RC_LOAD,2,2,-3.','METAL_LOAD,1,1,0.01',
 '*OUTPUT,FIELD,FREQUENCY=1','*NODE OUTPUT','U,RF','*ELEMENT OUTPUT,ELSET=METAL','S,PEEQ,LE',
 '*END STEP',''].join('\n'));
const csv=['deflection_mm,force_N,point,x_mm,y_mm'];
for(let i=0;i<=20;i++){
  const d=3*i/20,l=1-d/10,w=10/Math.sqrt(l),F=100*(1/(l*l)-l);
  [[0,0],[w,0],[w,10-d],[0,10-d]].forEach(([x,y],j)=>csv.push([d,F,'P'+(j+1),x,y].join(',')));
}
save('reference.csv',csv.join('\n')+'\n');
console.log('Synthetic card inputs',f.E,f.nu,f.plastic.length);
