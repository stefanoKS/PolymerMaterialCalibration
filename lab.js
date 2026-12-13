'use strict';
const Lab=(()=>{
  const R=typeof module==='undefined'?Rubber:require('./engine');
  function ok(x,msg){if(!x)throw Error(msg);}
  const sum=v=>v.reduce((s,x)=>s+x,0);
  const absSum=v=>sum(v.map(Math.abs));
  const fmt=v=>Number(v.toPrecision(9));
  const numericTable=(raw,header)=>R.read(raw,[header.split(',')]).map((r,i)=>Object.values(Object.fromEntries(
    header.split(',').map(k=>[k,R.numeric(r[k],i+2)]))));
  function scores(test,pred){
    const d=test.map((y,i)=>y-pred[i]);
    return {rmse:Math.sqrt(sum(d.map(x=>x*x))/d.length),
      measured:100*absSum(d)/absSum(test),predicted:100*absSum(d)/absSum(pred)};
  }
  const fitText=s=>'RMSE '+fmt(s.rmse)+' MPa\nAbsolute error / Σ|test| '+fmt(s.measured)+'%\nAbsolute error / Σ|model| '+fmt(s.predicted)+'%';
  function eight(logstrain,mu,limit){
    const l=Math.exp(logstrain),q=Math.sqrt((l*l+2/l)/3);
    const inverse=x=>{
      ok(x>0&&x<1,'Chain locking stretch reached.');
      if(x<1e-4)return x*(3+x*x*(9/5+x*x*297/175));
      let lo=0,hi=2/(1-x);
      for(let i=0;i<60;i++) {
        const z=(lo+hi)/2;
        if((z<.01?z*(1/3-z*z*(1/45-2*z*z/945)):1/Math.tanh(z)-1/z)<x)lo=z;else hi=z;
      }
      return (lo+hi)/2;
    };
    ok(Number.isFinite(mu)&&mu>0&&limit>1&&Number.isFinite(limit),'Check positive modulus and limiting chain stretch.');
    return mu*Math.expm1(3*logstrain)/l*inverse(q/limit)/(q*inverse(1/limit));
  }
  // Nonnegative least squares for a small, explicitly chosen set of time constants.
  // Enumerating active sets also allows a zero contribution at redundant times.
  function relaxation(raw,times){
    const p=numericTable(raw,'time_s,gamma,tau_MPa');
    ok(times.length>=1&&times.length<=6&&times.every((x,i)=>Number.isFinite(x)&&x>0&&(!i||x>times[i-1])),'Supply 1–6 increasing positive times in seconds.');
    ok(p.length>times.length+1 && p.length<10001,'Need more data than coefficients and at most 10,000 samples.');
    ok(p[0][1]===0 && p[0][2]===0,'Start at unloaded equilibrium (zero strain and stress).');
    const cols=[p.map(x=>x[1]),...times.map(tau=>{
      let q=0;
      return p.map(([t,g],i)=>{
        if(!i)return 0;
        const dt=t-p[i-1][0],z=dt/tau;
        ok(dt>0&&Number.isFinite(dt)&&z>0,'Time must increase strictly.');
        q=q*Math.exp(-z)+(g-p[i-1][1])*(-Math.expm1(-z))/z;
        return q;
      });
    })];
    const test=p.map(x=>x[2]);
    return spectrum(cols,test,times,[['time_s','gamma','tau_MPa','predicted_MPa'],...p]);
  }
  function dynamic(raw,times){
    const a=numericTable(raw,'Hz,storage_MPa,loss_MPa');
    ok(times.length>=1&&times.length<=6&&times.every((t,i)=>Number.isFinite(t)&&t>0&&(!i||t>times[i-1])),'Supply 1–6 increasing positive times.');
    ok(a.length*2>times.length+1 && a.length<=5000 && a.every(([h,g,l])=>h>0&&g>0&&l>=0),'Check shear storage, loss and frequencies. Need more observations than coefficients.');
    const cols=[a.flatMap(()=>[1,0]),...times.map(t=>a.flatMap(([h])=>{
      const x=2*Math.PI*h*t;
      return x>1?[1/(1+(1/x)**2),(1/x)/(1+(1/x)**2)]:[x*x/(1+x*x),x/(1+x*x)];
    }))];
    const answer=spectrum(cols,a.flatMap(([,g,l])=>[g,l]),times);
    answer.table=[['Hz','storage_MPa','loss_MPa','fit_storage_MPa','fit_loss_MPa','fit_tan_delta'],...a.map((row,i)=>{
      const g=answer.pred[2*i],l=answer.pred[2*i+1];
      return [...row,g,l,l/g];
    })];
    return answer;
  }
  function spectrum(cols,test,times,rows){
    ok(R.linear(cols,test),'Relaxation spectrum unresolved. Reduce time constants or extend the test.');
    let best;
    for(let mask=1;mask<2**cols.length;mask++){
      const a=cols.filter((_,i)=>mask&(1<<i));
      const c=R.linear(a,test);
      if(!c||!c.every(x=>isFinite(x)&&x>=0))continue;
      const pred=test.map((_,i)=>sum(a.map((col,j)=>c[j]*col[i])));
      const score=scores(test,pred);
      if(!best||score.rmse<best.score.rmse)best={score,pred,g:cols.map((col,i)=>mask&(1<<i)?c[a.indexOf(col)]:0)};
    }
    ok(best&&best.g[0]>0&&sum(best.g.slice(1))>0,'No positive equilibrium and relaxing spectrum. Check zero, loading and data duration.');
    const G=sum(best.g);
    ok(Number.isFinite(G),'Unresolved Prony weights.');
    const terms=times.map((t,i)=>[best.g[i+1]/G,t]).filter(x=>x[0]>1e-10);
    ok(terms.length>0&&sum(terms.map(x=>x[0]))<1,'Unresolved Prony weights.');
    ok(sum(terms.map(x=>Number(x[0].toExponential(10))))<1,'Unresolved Prony weights.');
    const keyword=['** Shear only. Match instantaneous G0 and use consistent time units.',
      '*VISCOELASTIC, TIME=PRONY',...terms.map(([gi,t])=>gi.toExponential(10)+', 0., '+t.toExponential(10))].join('\n');
    return {G,eq:best.g[0],terms,keyword,pred:best.pred,score:best.score,summary:'G₀ = '+fmt(G)+' MPa   ·   G∞ = '+fmt(best.g[0])+' MPa\n'+fitText(best.score)+'\n\n'+keyword,
      table:rows&&[rows[0],...rows.slice(1).map((row,i)=>[...row,best.pred[i]])]};
  }
  function transform(raw,opt){
    const p=numericTable(raw,'time_s,strain,stress');
    const data=p.map(([t,e,s],i)=>{
      ok(!i||p[i-1][0]<t,'Supply increasing time.');
      const l=opt.log?Math.exp(e):1+e;
      ok(l>0 && isFinite(l),'Invalid stretch.');
      const y=s*opt.unit/(opt.trueStress?l:1);
      return [t,l-1,y,Math.log(l),l*y,1/Math.sqrt(l)-1];
    });
    return {summary:'Uniform uniaxial, J = 1. Predicted transverse strain assumes free isotropic contraction. Do not use for foam, necking or barreled compression.',
      table:[['time_s','strain','stress_MPa','log_strain','true_MPa','estimated_lateral_strain'],...data]};
  }
  function branch(rows) {
    const first=rows.find(r=>Math.abs(r[1])>1e-10);
    ok(first,'No loading.');
    const sign=Math.sign(first[1]),mode=sign===1?'tension':'compression';
    const table=[['series','mode','role','strain','stress_MPa']];
    let last=-1;
    for(const [,e,y] of rows){
      if(sign*e<last-1e-10)break;
      if(sign*e<=last)continue;
      last=sign*e;table.push(['case_1',mode,'fit',e,y]);
    }
    R.coupons(table.map(row=>row.join(',')).join('\n'));
    return table;
  }
  function friction(raw){
    const p=numericTable(raw,'time_s,slip_mm,pull_N,blank_N,N1_N,N2_N');
    const data=p.map(([t,x,f,d,a,b],i)=>{
      ok(a>0&&b>=0&&(!i||p[i-1][0]<t),'Use increasing time and positive clamping load. For one face, N2 = 0.');
      return [t,x,Math.abs(f-d)/(a+b)];
    });
    return {table:[['time_s','slip_mm','apparent_mu'],...data],
      summary:'Maximum apparent μ = '+fmt(Math.max(...data.map(r=>r[2])))+'\nUse a separate record per direction. Confirm actual motion before calling a peak breakaway.'};
  }
  function pairs(raw){
    const data=numericTable(raw,'pair,native,core');
    ok(data.length>=2 && new Set(data.map(x=>x[0])).size===data.length,'Use at least two independent, unique pairs.');
    const d=data.map(([,n,c])=>n-c),mean=sum(d)/d.length;
    const sd=Math.sqrt(sum(d.map(x=>(x-mean)**2))/(d.length-1));
    return {summary:'Mean paired change = '+fmt(mean)+'  ·  SD = '+fmt(sd)+'  ·  n = '+data.length+'\nSame response units as input. A blank percentage indicates a zero baseline.',
      table:[['pair','native','core','change','change_pct'],...data.map(([k,a,b],i)=>[k,a,b,d[i],b===0?'':100*d[i]/b])]};
  }
  return {scores,fitText,eight,relaxation,dynamic,transform,branch,friction,pairs,fmt,numericTable};
})();
if(typeof module!=='undefined')module.exports=Lab;
