'use strict';
const HistoryFit=(()=>{
 const R=typeof module==='undefined'?Rubber:require('./engine'),L=typeof module==='undefined'?Lab:require('./lab');
 function check(ok,msg){if(!ok)throw Error(msg);}
 // Deviatoric energy on homogeneous, isochoric paths in the same convention as Rubber.stress.
 function energy({id,c},{mode,e}){
   const u=Math.log1p(e),v=Math.asinh(e/2);
   const logs=mode==='shear'?[v,-v,0]:mode==='biaxial'?[u,u,-2*u]:mode==='planar'?[u,-u,0]:[u,-u/2,-u/2];
   // The logarithmic stretches sum to zero, so remove the linear term before summing.
   const rem=z=>Math.abs(z)<.001?z*z*(.5+z*(1/6+z*(1/24+z/120))):Math.expm1(z)-z;
   const inv=a=>logs.reduce((s,z)=>s+rem(a*z),0);
   const x=inv(2);
   if(id==='neo')return c[0]*x;
   if(id==='mr')return c[0]*x+c[1]*inv(-2);
   if(id==='yeoh')return x*(c[0]+x*(c[1]+x*c[2]));
   if(id==='ogden')return [0,2].reduce((s,k)=>s+2*c[k]*inv(c[k+1])/c[k+1]**2,0);
   if(id==='ab')return c[0]*[1/2,1/20,11/1050,19/7000,519/673750].reduce((s,a,j)=>s+a*3**(j+1)*Math.expm1((j+1)*Math.log1p(x/3))/c[1]**(2*j),0);
   throw Error('Unknown base law');
 }
 // Positive terms avoid cancellation in the alternating Maclaurin series for erf.
 function erf(x){
   if(x<=0)return 0;
   if(x>=6)return 1;
   let term=x,total=x;
   for(let j=1;j<=150;j++){
     term*=2*x*x/(2*j+1);
     total+=term;
     if(term<total*1e-16)break;
   }
   return Math.min(1,2/Math.sqrt(Math.PI)*Math.exp(-x*x)*total);
 }
 const eta=(w,W,{r,m,beta})=>W<=w?1:1-erf((W-w)/(m+beta*W))/r;
 function cycles(csv){
   const groups=new Map();
   for(const [i,row] of R.read(csv,[['series','mode','role','time_s','strain','stress_MPa']]).entries()){
     const {series,mode,role}=row;
     check(/^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/.test(series)&&R.modes.includes(mode)&&['fit','check'].includes(role),'Check series, mode and role at row '+(i+2));
     const v=k=>R.numeric(row[k],i+2),t=v('time_s'),e=v('strain'),y=v('stress_MPa');
     if(!groups.has(series))groups.set(series,{series,mode,role,points:[],scale:0});
     const a=groups.get(series);
     check(a.mode===mode&&a.role===role&&t>=0&&(a.points.length?t>a.points.at(-1).t:e===0&&y===0),'Start each virgin series unloaded. Keep its mode and role fixed and increase time.');
     check(e>-.99&&e<=20&&(mode==='compression'?e<=0:e>=0),'Check strain sign at row '+(i+2));
     a.points.push({t,e,mode,y});a.scale=Math.max(a.scale,Math.abs(y));
   }
   const all=[...groups.values()];
   check(all.some(a=>a.role==='fit')&&all.every(a=>a.scale>0),'Need nonzero response and at least one fit series.');
   return all;
 }
 function base(groups,id){
   const envelope=groups.map(a=>{
     let last=-1;
     const points=a.points.filter(p=>{if(Math.abs(p.e)<=last)return false;last=Math.abs(p.e);return true;});
     return {...a,points,scale:Math.max(...points.map(p=>Math.abs(p.y)))};
   });
   check(envelope.every(a=>a.scale>0),'Need nonzero response on every primary loading branch.');
   const result=R.fit(envelope,[id]).find(x=>x.id===id);
   check(result&&!result.error,result?.error||'Base law not found.');
   return result;
 }
 function soften(groups,law){
   const all=[];
   for(const a of groups){
     let W=0;
     for(const p of a.points){
       const w=Math.max(0,energy(law,p)),s=R.stress(law.id,law.c,p);
       W=Math.max(w,W);
       all.push({...p,series:a.series,role:a.role,s,w,W,weight:1/(a.scale*Math.sqrt(a.points.length))});
     }
   }
   const fit=all.filter(x=>x.role==='fit'&&x.w<x.W*(1-1e-9)&&Math.abs(x.s)>1e-10);
   const max=fit.reduce((s,x)=>Math.max(s,x.W),0);
   check(fit.length>=6&&fit.some(p=>p.W<max*.9),'Include partial unloading readings below at least two distinct peak energies. Use fresh or increasing cycles.');
   check(new Set(fit.map(p=>p.W+':'+p.w)).size>=3,'Too few distinct unloading states');
   function tryPoint(u,v){
     u=Math.max(-6,Math.min(2,u));v=Math.max(-7,Math.min(2,v));
     const m=max*10**u,beta=10**v;
     let xx=0,xy=0;
     for(const p of fit){
       p.x=p.s*p.weight*erf((p.W-p.w)/(m+beta*p.W));
       xx+=p.x*p.x;xy+=p.x*(p.s-p.y)*p.weight;
     }
     const a=Math.min(.999999,xy/xx);
     if(!(a>0))return;
     let loss=0;
     for(const p of fit)loss+=((p.s-p.y)*p.weight-a*p.x)**2;
     return {loss,r:1/a,m,beta,u,v,x:u,y:v};
   }
   const seeds=[];
   for(let u=-6;u<=2;u+=.5)for(let v=-7;v<=2;v+=.5)seeds.push(tryPoint(u,v));
   let best=R.refine2(seeds,tryPoint);
   check(best,'No resolvable stress softening on these paths.');
   best=R.refine2([best],tryPoint,.015,1);
   for(const p of all){p.eta=eta(p.w,p.W,best);p.pred=p.eta*p.s;}
   const score=role=>{
     const a=all.filter(p=>p.role===role);
     return a.length?L.scores(a.map(p=>p.y),a.map(p=>p.pred)).rmse:null;
   };
   return {...best,fit:score('fit'),check:score('check'),all};
 }
 function solve(csv,id,useDamage,spectrum=null){
   const groups=cycles(csv),law=base(groups,id),damage=useDamage?soften(groups,law):null;
   const warnings=law.warnings.slice();
   if(!groups.some(g=>g.role==='check'))warnings.push('No independent check history supplied.');
   if(damage&&(damage.r<1.001||damage.u< -4.99||damage.v< -4.99||damage.u>1.99||damage.v>1.99))warnings.push('Softening fit near a search limit. Review identifiability.');
   if(spectrum&&Math.abs(law.G/spectrum.eq-1)>.05)warnings.push('Equilibrium moduli differ by over 5%. Reconcile the tests before using the card.');
   const rows=damage?damage.all:groups.flatMap(a=>a.points.map(p=>({...p,series:a.series,role:a.role,s:R.stress(id,law.c,p)})));
   const table=[['series','mode','role','time_s','strain','stress_MPa','envelope_MPa','eta','equilibrium_MPa','residual_MPa'],
    ...rows.map(p=>[p.series,p.mode,p.role,p.t,p.e,p.y,p.s,p.eta??1,p.pred??p.s,(p.pred??p.s)-p.y])];
   return {law,damage,spectrum,warnings,table};
 }
 function card(result,name,bulk=null,demo=false){
   const {law,damage,spectrum}=result;
   let text=R.card(law,name,bulk,demo).replace('No time or friction terms.','Equilibrium backbone. No friction.');
   if(spectrum)text=text.replace(/(\*HYPERELASTIC,[^\n]+)/,'$1, MODULI=LONG TERM');
   if(damage)text+='*MULLINS EFFECT\n'+[damage.r,damage.m,damage.beta].map(x=>x.toExponential(10)).join(', ')+'\n';
   if(spectrum)text+=spectrum.keyword.replace('Match instantaneous G0 and use consistent time units.','Long-term backbone, seconds. No bulk relaxation.')+'\n';
   return text;
 }
 function example(){
   const a=['series,mode,role,time_s,strain,stress_MPa'];
   for(const [name,role,peaks] of [['A','fit',[.4,.8,1.2]],['B','check',[.6,1]]]){
     let t=0,W=0;
     a.push([name,'shear',role,t,0,0]);
     for(const g of peaks)for(let j=1;j<=40;j++){
       const e=g*Math.min(j,40-j)/20,w=.275*e*e;
       W=Math.max(w,W);
       a.push([name,'shear',role,++t,e,.55*e*eta(w,W,{r:2,m:.05,beta:.22})]);
     }
   }
   return a.join('\n');
 }
 const times=[.1,1,10],mod=[.25,.14,.06];
 const relaxation='time_s,gamma,tau_MPa\n'+[0,.01,.02,.05,.1,.12,.2,.4,.8,1,2,3,5,8,12,20,40,60].map(t=>{
    const g=.01*Math.min(t/.1,1),s=.55*g+times.reduce((a,h,i)=>a+mod[i]*.1*h*(-Math.expm1(-Math.min(t,.1)/h))*Math.exp(-Math.max(t-.1,0)/h),0);
    return [t,g,s].join(',');
 }).join('\n');
 const dma='Hz,storage_MPa,loss_MPa\n'+[.001,.003,.01,.03,.1,.3,1,3,10,30,100].map(h=>{
   let g=.55,l=0;
   times.forEach((tau,i)=>{const x=2*Math.PI*h*tau;g+=mod[i]*x*x/(1+x*x);l+=mod[i]*x/(1+x*x);});
   return [h,g,l].join(',');
 }).join('\n');
 return {solve,card,cycles,base,soften,energy,eta,example,relaxation,dma,times};
})();
if(typeof module!=='undefined')module.exports=HistoryFit;
