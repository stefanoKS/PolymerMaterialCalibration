'use strict';
const H=require('../history'),L=require('../lab'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../abaqus_link/history');
fs.mkdirSync(dir,{recursive:true});
const save=(file,text)=>fs.writeFileSync(path.join(dir,file),text);
const curves=H.example(),sp=L.relaxation(H.relaxation,H.times);
save('equilibrium.csv',curves+'\n');save('relaxation.csv',H.relaxation+'\n');save('dma.csv',H.dma+'\n');
const deck=['*HEADING','RC. Separate synthetic Mullins, Prony, combined specimens. N mm MPa s.'];
const mat=[],bc=[],faces=[];
for(const [k,name] of ['SOFT','RATE','BOTH'].entries()){
 const result=H.solve(curves,'neo',k!==1,k===0?null:sp);
 mat.push(H.card(result,name,null,true).trim());
 const nodes=[],face=[];
 deck.push('*NODE');
 for(const [j,[x,y,z]] of [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].entries()){
   const n=k*10+j+1;
   deck.push([n,x+3*k,y,z].join(','));nodes.push(n);
   // Leave the +Z face traction-free. Fully prescribed incompressible shear
   // leaves the C3D8H pressure multiplier undetermined (zero pivot).
   bc.push([n,y?2:1,z?2:3,0].join(','));
   if(y)face.push(n);
 }
 deck.push('*ELEMENT,TYPE=C3D8H,ELSET='+name,[k+1,...nodes].join(','),'*SOLID SECTION,ELSET='+name+',MATERIAL=DEMO_'+name,',','*NSET,NSET='+name,face.join(','));
 faces.push(name);
}
deck.push('*INCLUDE,INPUT=material.inp','*BOUNDARY',...bc);
for(const [step,h,t,g] of [['RAMP',.005,.1,1],['HOLD',1,100,1],['RETURN',.005,.1,.5],['RECOVER',1,100,.5]]){
 deck.push('*STEP,NAME='+step+',NLGEOM=YES,INC=300','*VISCO',[h,t].join(','),'*BOUNDARY',
   ...faces.map((n,j)=>n+',1,1,'+g*(j===1?.01:1)),
   '*OUTPUT,FIELD,FREQUENCY=1','*NODE OUTPUT','U,RF','*END STEP');
}
save('material.inp',mat.join('\n')+'\n');
save('model.inp',deck.join('\n')+'\n');
