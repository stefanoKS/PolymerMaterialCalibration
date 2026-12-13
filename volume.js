'use strict';
const Volume=(()=>{
 const R=typeof module==='undefined'?Rubber:require('./engine');
 const headers={
   hydro:'pressure_MPa,J',
   loss:'pressure_MPa,apparent_loss_mm3,system_loss_mm3',
   die:'force_N,drag_N,travel_mm,system_mm',
   lateral:'axial_strain,width_strain,thickness_strain'
 };
 const demos={
   hydro:'0,1\n2,.999\n4,.998\n6,.997\n8,.996\n10,.995\n15,.9926\n20,.9903',
   loss:'0,0,0\n2,1.3,.3\n4,2.6,.6\n6,3.9,.9\n8,5.2,1.2\n10,6.5,1.5\n15,9.65,2.25\n20,12.7,3',
   die:'0,0,0,0\n160,3,.012,.002\n320,6,.024,.004\n480,9,.036,.006\n640,12,.048,.008\n800,15,.060,.010\n1200,22,.089,.015\n1600,30,.116,.020',
   lateral:'0,0,0\n.1,-.0465,-.0466\n.2,-.087,-.0872\n.3,-.123,-.1226\n.4,-.1546,-.1549'
 };
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const positive=n=>Number.isFinite(n)&&n>0;
 const demo=kind=>headers[kind]+'\n'+demos[kind];
 function analyze(csv,o){
   const kind=o.kind,die=kind==='die',free=kind==='lateral',warnings=[];
   check(Object.hasOwn(headers,kind),'Unknown test route.');
   if(die)check(positive(o.height)&&positive(o.diameter),'Enter initial contact height and calibrated bore diameter in mm.');
   if(kind==='loss')check(positive(o.volume),'Supply the actual unloaded specimen volume.');
   const rows=R.read(csv,[headers[kind].split(',')]);
   check(rows.length>=(free?2:4),'Include the reference plus at least three loaded points for a pressure fit.');
   const area=die?Math.PI*o.diameter**2/4:null,points=[];
   let peak=0;
   rows.forEach((r,i)=>{
     const values=headers[kind].split(',').map(k=>R.numeric(r[k],i+2));
     const [a,b,c,d]=values;
     if(free){
       check(values.every(x=>x> -1)&& (i||values.every(x=>x===0)),'Use an undeformed origin and three measured strains greater than −1.');
       const J=(1+a)*(1+b)*(1+c);
       check(positive(J),'Invalid stretches.');
       points.push({a,b,c,J});return;
     }
     let p,J;
     if(die){
       peak=Math.max(peak,a);
       check(a>=0&&c>=0,'Orient compression force and travel positive.');
       p=(a-b)/area;J=1-(c-d)/o.height;
     }else{
       p=a;J=kind==='loss'?1-(b-c)/o.volume:b;
     }
     check(J>0&&J<=1&&Number.isFinite(p)&&p>=0,'Check sign, corrections and volume at row '+(i+2)+'. Use positive compression.');
     const prev=points.at(-1);
     check(i?p>prev.p&&J<prev.J:p===0&&J===1,'Supply a corrected unloaded origin and strictly increasing loading stations. Check seating, resolution, holds or unloading at row '+(i+2)+'.');
     points.push({p,J,x:1-J});
   });
   if(free){
     const max=points.reduce((a,b)=>Math.abs(a.J-1)>Math.abs(b.J-1)?a:b);
     return {kind,points,max,warnings:['Use three independent orthogonal stretches from one uniform gauge. This path alone cannot identify K₀.']};
   }
   const limit=o.limit;
   check(positive(limit)&&limit<=points.at(-1).p*(1+1e-10),'Set a positive upper stress within the recorded range.');
   const initial=points.filter(r=>r.p<=limit*(1+1e-10));
   check(initial.length>=4,'The initial fit needs the origin and at least three loaded readings.');
   const sum=(arr,fn)=>arr.reduce((n,x)=>n+fn(x),0);
   const slope=sum(initial,r=>r.x*r.p)/sum(initial,r=>r.x*r.x);
   check(positive(slope),'The initial slope could not be resolved.');
   const last=initial.at(-1);
   for(const r of points){r.fit=r.x*slope;r.residual=r.p-r.fit;r.used=r.p<=last.p}
   const rms=Math.sqrt(sum(initial,r=>r.residual**2)/initial.length);
   const largest=points.reduce((a,b)=>Math.abs(a.residual)>Math.abs(b.residual)?a:b);
   const secants=initial.slice(1).map(r=>r.p/r.x);
   const spread=(Math.max(...secants)-Math.min(...secants))/slope;
   if(spread>.05)warnings.push('Initial secant range exceeds 5% of fitted slope. Check zero, compliance, noise and curvature before accepting a constant modulus.');
   if(Math.abs(largest.residual)>.05*points.at(-1).p)warnings.push('Largest deviation exceeds 5% of end stress. Check the pressure range and nonlinear response.');
   let estimate=null;
   if(die){
     if(peak>=5000)warnings.push('Raw load reaches or exceeds the reported 5 kN range. Review machine and fixture ratings.');
     else if(peak>=500&&(o.capacity==='both'||Number(o.capacity)===500))warnings.push('Raw load reaches or exceeds 500 N. Review the 5 kN setup and fixture ratings.');
     if(o.G!=null){
       check(positive(o.G),'Use a positive matched initial shear modulus or leave it blank.');
       estimate=slope-4*o.G/3;
       check(positive(estimate),'M − 4G/3 is not positive. Recheck the setup and moduli.');
     }
     warnings.push('The die gives an apparent constrained modulus. Review fit clearance, wall friction, die expansion, leakage and compliance. No Abaqus bulk export from this route.');
   }
   return {kind,points,last,rms,slope,largest,spread,warnings,estimate,area,peak,bulk:die?null:slope,D:die?null:2/slope};
 }
 function table(r){
   if(r.kind==='lateral')return [['axial_strain','width_strain','thickness_strain','J','volume_change_pct'],...r.points.map(q=>[q.a,q.b,q.c,q.J,100*(q.J-1)])];
   const die=r.kind==='die';
   return [[die?'axial_MPa':'pressure_MPa',die?'apparent_J':'J','volume_loss_fraction','line_MPa','residual_MPa','in_initial_window'],
     ...r.points.map(q=>[q.p,q.J,q.x,q.fit,q.residual,Number(q.used)])];
 }
 function keyword(r,synthetic){
   check(['hydro','loss'].includes(r.kind)&&positive(r.bulk),'Supply independently corrected hydrostatic data.');
   return ['** '+(synthetic?'SYNTHETIC DEMO ONLY':'Candidate hydrostatic data - review before use'),
    '** For compatible *HYPERELASTIC, TEST DATA INPUT only. MPa, J.',
    '*VOLUMETRIC TEST DATA',...r.points.slice(1).map(q=>q.p.toExponential(12)+', '+q.J.toExponential(12)),''].join('\n');
 }
 return {headers,analyze,demo,keyword,table};
})();
if(typeof module!=='undefined')module.exports=Volume;
