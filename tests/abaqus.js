/* Generate an isolated 25-element verification deck. Run from a scratch directory.
   node <project>/tests/abaqus.js
   abaqus job=rc_verify cpus=1 interactive
   node <project>/tests/abaqus.js rc_verify.dat
*/
'use strict';
const R=require('../engine');
const fs=require('node:fs');
const coordinates=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const coeffs={neo:[.53],mr:[.32,.09],yeoh:[.4,-.019,.006],ogden:[.21,-2.5,.49,3.5],ab:[.47,3.6]};
const cards=[],boundary=[],prints=[],cases=[];
const deck=['*HEADING','RUBBER CALIB: independent unit cubes. N-mm-MPa'];
for(const [id,c] of Object.entries(coeffs)){
  cards.push(R.card({id,c},'TEST_'+id,null,true).trimEnd());
  for(const mode of R.modes){
    const e=({tension:.6,compression:-.3,biaxial:.3,planar:.5,shear:.45})[mode];
    const index=cases.length+1;
    const name='C'+index,face='F'+index;
    cases.push({face,id,mode,e,ref:R.stress(id,c,{mode,e})});
    deck.push('*NODE');
    const ids=[];
    coordinates.forEach(([x,y,z],k)=>{
      const node=10*index+k+1;
      deck.push([node,x+3*index,y,z].join(', '));ids.push(node);
      const onFace=mode==='shear'?y:x;
      boundary.push([node,1,1,onFace?e:0].join(', '));
      if(y===0||['shear','planar','biaxial'].includes(mode))boundary.push([node,2,2,mode==='biaxial'?e*y:0].join(', '));
      if(z===0)boundary.push(node+',3,3,0.');
    });
    deck.push('*ELEMENT, TYPE=C3D8H, ELSET='+name,[index,...ids].join(', '),
      '*SOLID SECTION, ELSET='+name+', MATERIAL=DEMO_TEST_'+id,',',
      '*NSET, NSET='+face,ids.filter((_,j)=>coordinates[j][mode==='shear'?1:0]).join(', '));
    prints.push('*NODE PRINT, NSET='+face+', FREQUENCY=1000, TOTALS=YES, SUMMARY=NO','RF1');
  }
}
deck.push(...cards,'*STEP, NLGEOM=YES, INC=100','*STATIC','0.1,1.,1.e-7,0.2','*BOUNDARY',...boundary,...prints,'*END STEP','');
if(!process.argv[2]){
  fs.writeFileSync('rc_verify.inp',deck.join('\n'),{flag:'wx'});
  console.log('Created rc_verify.inp in current directory.');
} else {
  const dat=fs.readFileSync(process.argv[2],'utf8');
  // The printed TOTAL field has only four significant figures. Sum the four nodal RF1s.
  const totals=new Map();
  for(const m of dat.matchAll(/BELONGING TO NODE SET (F\d+)\s+NODE FOOT-\s+RF1\s+NOTE\s+([\s\S]*?)\bTOTAL\b/g)){
    const forces=[...m[2].matchAll(/^\s*\d+\s+([-+.\dEe]+)/gm)].map(row=>Number(row[1]));
    if(forces.length!==4||totals.has(m[1]))throw Error('Unexpected face output '+m[1]);
    totals.set(m[1],forces.reduce((s,v)=>s+v,0));
  }
  if(totals.size!==cases.length)throw Error('Expected 25 faces, found '+totals.size);
  const rows=cases.map(c=>({...c,abaqus:totals.get(c.face),error_pct:100*(totals.get(c.face)/c.ref-1)}));
  console.table(rows);
  if(rows.some(x=>!Number.isFinite(x.error_pct)||Math.abs(x.error_pct)>.05))throw Error('0.05% reaction tolerance exceeded');
  fs.writeFileSync('reaction_checks.csv',[Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).join(','))].join('\n'));
}
