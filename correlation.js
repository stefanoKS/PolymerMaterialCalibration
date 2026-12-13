'use strict';
const Correlation=(()=>{
 const R=typeof module==='undefined'?Rubber:require('./engine');
 const ok=(condition,message)=>{if(!condition)throw Error(message)};
 const positive=x=>Number.isFinite(x)&&x>0;
 function parse(csv){
   const base=['deflection_mm','force_N','point','x_mm','y_mm'];
   const rows=R.read(csv,[base,[...base,'z_mm']]),a=[];
   const dim='z_mm' in rows[0]?3:2;
   for(const [i,row] of rows.entries()){
     const v=k=>R.numeric(row[k],i+2),d=v('deflection_mm'),f=v('force_N'),id=row.point;
     let prev=a.at(-1);
     ok(d>=0&&(!prev||d>=prev.d),'Use one increasing loading branch. Check closure at row '+(i+2));
     if(!prev||prev.d!==d){prev={d,f,p:new Map()};a.push(prev)}
     ok(f===prev.f,'Repeat the same force at each closure. Check row '+(i+2));
     if(id==='-'){
       ok(!prev.p.size&&!prev.only&&row.x_mm==='-'&&row.y_mm==='-'&&(dim===2||row.z_mm==='-'),'Use - for every missing coordinate of a force-only row.');
       prev.only=true;
     }else{
       ok(!prev.only&&!prev.p.has(id)&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(id),'Check point ID and duplicates at row '+(i+2));
       prev.p.set(id,['x_mm','y_mm','z_mm'].slice(0,dim).map(v));
     }
   }
   ok(a.length>=2&&a.some(r=>r.f>0),'Need a positive resistance over at least two different closures.');
   return {a,dim};
 }
 function at(a,d){
   let lo=0,hi=a.length-1;
   while(hi-lo>1){const mid=(lo+hi)>>1;if(a[mid].d<=d)lo=mid;else hi=mid;}
   const left=a[lo],right=a[hi],w=Math.max(0,Math.min(1,(d-left.d)/(right.d-left.d)));
   const both=(x,y)=>x+w*(y-x);
   return {f:both(left.f,right.f),point(id){
     const x=left.p.get(id),y=right.p.get(id);
     if(w===0&&x)return x;
     if(w===1&&y)return y;
     ok(x&&y,'Missing landmark '+id+' around '+d+' mm. Supply both bracketing frames.');
     return x.map((q,k)=>both(q,y[k]));
   }};
 }
 function compare(test,sim,options){
   const {perLength=false,testLength,modelLength,factor=1,forceTol,shapeTol,target}=options;
   ok(positive(forceTol)&&positive(shapeTol)&&positive(factor),'Use positive tolerances and FE reaction multiplier.');
   if(perLength)ok(positive(testLength)&&positive(modelLength),'Enter both positive loaded lengths.');
   const ts=perLength?1/testLength:1,ss=perLength?factor/modelLength:factor;
   const a=test.a,b=sim.a,d0=a[0].d,d1=a.at(-1).d,epsilon=1e-6*Math.max(1,d1);
   ok(test.dim===sim.dim,'Use the same coordinate dimensions.');
   ok(b[0].d<=d0+epsilon&&b.at(-1).d>=d1-epsilon,'Simulation must cover the full measured closure range.');
   const goal=target??d1;
   ok(goal>=d0&&goal<=d1,'Target closure is outside the test range.');
   // Exact integral of squared differences of two piecewise-linear traces, including narrow FE peaks.
   const grid=[...new Set([...a.map(r=>r.d),...b.filter(r=>r.d>d0&&r.d<d1).map(r=>r.d),goal])].sort((x,y)=>x-y);
   let integral=0;
   const curve=[];
   for(const d of grid){
     const y=ts*at(a,d).f,f=ss*at(b,d).f,e=f-y,prev=curve.at(-1);
     if(prev)integral+=(d-prev.d)*(prev.e**2+prev.e*e+e**2)/3;
     curve.push({d,y,f,e});
   }
   const rms=Math.sqrt(integral/(d1-d0));
   const peak=k=>curve.reduce((p,x)=>x[k]>p[k]?x:p);
   const testPeak=peak('y'),simPeak=peak('f');
   ok(testPeak.y>0&&simPeak.f>0,'Check force sign in the comparison interval.');
   const worst=curve.reduce((p,x)=>Math.abs(x.e)>Math.abs(p.e)?x:p),end=curve.find(r=>r.d===goal);
   const stations=[];
   let far=null,se=0,n=0;
   for(const r of a){
     if(!r.p.size)continue;
     const s=at(b,r.d),points=[];
     for(const [id,x] of r.p){
       const y=s.point(id),dist=Math.hypot(...x.map((q,k)=>q-y[k]));
       const rec={d:r.d,id,x,y,dist};
       if(!far||dist>far.dist)far=rec;
       points.push(rec);
     }
     const mse=points.reduce((sum,p)=>sum+p.dist**2,0)/points.length;
     if(r.d>d0){se+=mse;n++}
     stations.push({d:r.d,points,rms:Math.sqrt(mse)});
   }
   ok(n,'At least one loaded test shape is required.');
   const shape=Math.sqrt(se/n),score=Math.max(rms/forceTol,shape/shapeTol);
   ok(Number.isFinite(score),'Check numeric scale.');
   return {rms,shape,score,far,worst,end,testPeak,simPeak,stations,curve,pct:100*rms/testPeak.y,
      within:rms<=forceTol&&shape<=shapeTol,unit:perLength?'N/mm':'N'};
 }
 function report(entries){
   const out=[['case','unit','CLD_rms','CLD_pct_peak','shape_rms_mm','worst_point','worst_mm','worst_at_mm','worst_force_delta','worst_force_at_mm','target_mm','target_test','target_model','peak_test','peak_model','peak_shift_mm','max_ratio','within_both_RMS']];
   for(const {name,result:r} of entries)out.push([name.replace(/[^a-zA-Z0-9_. -]/g,'_').replace(/^[^a-zA-Z0-9_]/,'_'),r.unit,r.rms,r.pct,r.shape,r.far.id,r.far.dist,r.far.d,r.worst.e,r.worst.d,r.end.d,r.end.y,r.end.f,r.testPeak.y,r.simPeak.f,r.simPeak.d-r.testPeak.d,r.score,r.within]);
   return out.map(row=>row.join(',')).join('\n')+'\n';
 }
 function synchronize(trace,markers,offset=0){
   ok(Number.isFinite(offset),'Enter the measured camera offset in seconds.');
   const log=R.read(trace,[['time_s','deflection_mm','force_N']]).map((row,i)=>({
     t:R.numeric(row.time_s,i+2),d:R.numeric(row.deflection_mm,i+2),f:R.numeric(row.force_N,i+2)
   }));
   ok(log.length>=2&&log.every((r,i)=>!i||(r.t>log[i-1].t&&r.d>log[i-1].d)),'Crop to one strictly increasing branch with unique times.');
   const head=['time_s','point','x_mm','y_mm'],points=R.read(markers,[head,[...head,'z_mm']]);
   const axes=['x_mm','y_mm'];if('z_mm' in points[0])axes.push('z_mm');
   const groups=new Map(log.map(r=>[r.t,{...r,points:[]}]));
   let j=1;
   for(const [i,row] of points.entries()){
     let t=R.numeric(row.time_s,i+2)+offset;
     while(j<log.length-1&&t>log[j].t)j++;
     const a=log[j-1],b=log[j];
     if(Math.abs(t-a.t)<1e-10)t=a.t;
     if(Math.abs(t-b.t)<1e-10)t=b.t;
     ok(t>=a.t&&t<=b.t,'Check offset, coverage and timestamp order at camera row '+(i+2));
     ok(row.point!=='-','Supply measured point coordinates.');
     if(!groups.has(t)){
       const w=(t-a.t)/(b.t-a.t);
       groups.set(t,{t,d:a.d+w*(b.d-a.d),f:a.f+w*(b.f-a.f),points:[]});
     }
     groups.get(t).points.push([row.point,...axes.map(k=>R.numeric(row[k],i+2))]);
   }
   const out=[['deflection_mm','force_N','point',...axes]];
   for(const r of [...groups.values()].sort((a,b)=>a.t-b.t)){
     if(!r.points.length)r.points.push(Array(axes.length+1).fill('-'));
     for(const p of r.points)out.push([r.d,r.f,...p]);
   }
   const csv=out.map(r=>r.join(',')).join('\n')+'\n';
   parse(csv);return csv;
 }
 return {parse,compare,report,synchronize};
})();
if(typeof module!=='undefined')module.exports=Correlation;
