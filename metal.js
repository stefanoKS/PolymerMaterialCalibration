'use strict';
const Metal=(()=>{
  const R=typeof module==='undefined'?Rubber:require('./engine');
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const positive=v=>Number.isFinite(v)&&v>0;
  const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
  const demo='strain,stress_MPa,transverse\n'+[
    [0,0,0],[.0002,40,-.00006],[.0004,80,-.00012],[.0006,120,-.00018],
    [.0008,160,-.00024],[.001,200,-.0003],[.0012,240,-.00036],
    [.0015,245,-.0005],[.003,255,-.00124],[.005,265,-.00224],[.01,288,-.0047],
    [.02,312,-.0096],[.04,342,-.019],[.08,372,-.037],[.12,390,-.055],
    [.16,397,-.071],[.18,392,-.08]].join('\n');
  function fit(csv,o={}){
    const elastic=o.elasticOnly, eng=['strain','stress_MPa'], raw=['delta_mm','force_N'], direct=['plastic_strain','true_MPa'];
    const data=R.read(csv,[eng,[...eng,'transverse'],raw,[...raw,'transverse'],direct]);
    const table='true_MPa' in data[0], force='force_N' in data[0];
    const {limit,onset,max,area,gauge}=o;
    let E=o.E,nu=o.nu,rmse=null,proof=null,peak=null,load=null,correction=null;
    const warnings=[],curve=[],plastic=[];
    if(table){
      check(!elastic,'A hardening table requires elastic + plastic mode.');
      data.forEach((r,i)=>plastic.push({p:R.numeric(r.plastic_strain,i+2),s:R.numeric(r.true_MPa,i+2)}));
    }else{
      if(force) check(positive(area)&&positive(gauge),'Enter measured area and extensometer gauge length.');
      data.forEach((r,i)=>{
        const v=k=>R.numeric(r[k],i+2);
        const e=force?v('delta_mm')/gauge:v('strain'), s=force?v('force_N')/area:v('stress_MPa');
        check(Number.isFinite(e)&&Number.isFinite(s)&&s>=0&&e>=0&&(!i||e>curve[i-1].e),'Check units and increasing tensile strain at row '+(i+2));
        curve.push({e,s,t:r.transverse===undefined?null:v('transverse')});
      });
      check(curve[0].e===0&&curve[0].s===0,'Supply a zeroed tensile branch starting at (0, 0).');
      check(positive(limit),'Define the verified upper strain of the elastic interval.');
      const a=curve.filter(r=>r.e<=limit);
      check(a.length>=4&&a.at(-1).s>0&&limit<=curve.at(-1).e,'Use at least three nonzero elastic readings and an in-range limit.');
      const xx=sum(a,r=>r.e*r.e);
      if(E==null)E=sum(a,r=>r.e*r.s)/xx;
      if(nu==null&&a[0].t!=null) {
        check(a[0].t===0,'Zero the transverse gauge.');
        nu=-sum(a,r=>r.e*r.t)/xx;
      }
      check(positive(E),'Check Young’s modulus.');
      rmse=Math.sqrt(sum(a,r=>(r.s-r.e*E)**2)/a.length);
      if(rmse>.01*a.at(-1).s)warnings.push('Elastic residual exceeds 1% of window end stress. Check seating, gauge and fit interval.');
      peak=curve.reduce((b,r)=>r.s>b.s?r:b);
      if(positive(area))load=peak.s*area;
      if(load>=5000)warnings.push('Peak reaches or exceeds the reported 5 kN capacity. Review coupon size and equipment.');
      else if(load>=500&&(o.capacity==='both'||Number(o.capacity)===500))warnings.push('Peak reaches or exceeds 500 N. Review the 5 kN setup and fixture ratings.');
      if(!elastic){
        check(positive(onset)&&onset>=limit&&onset<peak.e,'Choose a measured yield onset at or above the elastic limit and before peak load.');
        const end=max==null?peak.e:Math.min(peak.e,max);
        check(end>onset,'Uniform strain limit must exceed the first yield strain.');
        const uniform=curve.filter(r=>r.e<=end);
        if(uniform.length<curve.length)warnings.push((curve.length-uniform.length)+' readings beyond the uniform cutoff or first maximum load excluded.');
        const start=uniform.findIndex(r=>Math.abs(r.e-onset)<=1e-10);
        check(start>=0,'Use an actual strain reading for onset. For raw data use gauge extension divided by original gauge length.');
        for(let i=1;i<uniform.length;i++){
          const a=uniform[i-1],b=uniform[i],d=r=>r.s-E*(r.e-.002);
          if(d(a)>0&&d(b)<=0){proof=a.s+(b.s-a.s)*d(a)/(d(a)-d(b));break;}
        }
        for(const r of uniform.slice(start)){
          const s=r.s*(1+r.e),p=Math.log1p(r.e)-s/E;
          if(!plastic.length){
            correction=p;
            check(Math.abs(p)<=.0001,'First point differs from the elastic line by more than 0.0001 true strain. Review onset or provide a calibrated true plastic table.');
          }
          plastic.push({p:plastic.length?p:0,s});
        }
      }
    }
    check(positive(E)&&Number.isFinite(nu)&&nu> -1&&nu<.5,'Supply E in MPa and an elastic Poisson ratio between −1 and 0.5, or suitable measured strains.');
    if(!elastic){
      check(plastic.length>=2&&plastic[0].p===0,'At least two plastic rows are needed, starting at zero plastic strain.');
      plastic.forEach(({s,p},i)=>{
        const prev=plastic[i-1];
        check(positive(s)&&Number.isFinite(p)&&(!i||(p>prev.p&&s>=prev.s)),'Hardening row '+(i+1)+' needs increasing plastic strain and nondecreasing positive true stress. Review noise or localization.');
      });
    }
    return {E,nu,rmse,peak,proof,load,correction,plastic,curve,warnings};
  }
  function card(f,name,synthetic=false){
    check(/^[A-Za-z][A-Za-z0-9_]{0,59}$/.test(name),'Choose a material name starting with a letter. Use only letters, digits and underscores.');
    const pair=(x,y)=>x.toExponential(12)+', '+y.toExponential(12);
    const lines=['** RC METAL / '+(synthetic?'SYNTHETIC DEMO ONLY':'CANDIDATE - VERIFY BEFORE USE'),
      '** N, mm, MPa. Isotropic. No rate, thermal, damage or reverse-loading calibration.',
      '*MATERIAL, NAME='+(synthetic?'DEMO_':'')+name,'*ELASTIC',pair(f.E,f.nu)];
    if(f.plastic.length)lines.push('*PLASTIC, HARDENING=ISOTROPIC',...f.plastic.map(r=>pair(r.s,r.p)));
    return lines.join('\n')+'\n';
  }
  const toCSV=f=>'plastic_strain,true_MPa\n'+f.plastic.map(r=>[r.p,r.s].join(',')).join('\n')+'\n';
  return {fit,card,demo,toCSV};
})();
if(typeof module!=='undefined')module.exports=Metal;
