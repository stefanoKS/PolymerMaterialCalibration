/* Independent incompressible stress models. Unit system: N, mm, MPa. */
'use strict';
const Rubber = (() => {
  const titles = {neo:'Neo-Hooke', mr:'Mooney–Rivlin', yeoh:'Yeoh', ogden:'Ogden N = 2',ab:'Arruda–Boyce'};
  const keys = {neo:['C10'], mr:['C10','C01'], yeoh:['C10','C20','C30'], ogden:['μ1','α1','μ2','α2'],ab:['μ','λm']};
  const modes = ['tension','compression','planar','biaxial','shear'];
  function ensure(test, msg) { if (!test) throw new Error(msg); }
  function numeric(v, line) {
    ensure(typeof v==='string' && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v) && isFinite(+v),
      'Expected a decimal number at row '+line+'. Use a decimal point.');
    return +v;
  }
  function read(csv, layouts) {
    const lines=csv.trim().split(/\r\n?|\n/);
    ensure(lines.length>1 && lines.length<=50001,'Supply a header and 1–50,000 rows.');
    const sep = lines[0].includes('\t')?'\t':lines[0].includes(';')?';':',';
    const split=s=>s.split(sep).map(x=>x.trim().replace(/^"([^"]*)"$/,'$1').trim());
    const header=split(lines[0]);
    const schema=layouts.find(cols=>cols.length===header.length && cols.every(c=>header.includes(c)));
    ensure(schema,'Required columns: '+layouts.map(l=>l.join(',')).join(' OR '));
    return lines.slice(1).map((s,i)=>{
      const fields=split(s);
      ensure(fields.length===header.length && fields.every(x=>x && !x.includes('"')),'Missing or extra value at row '+(i+2));
      return Object.fromEntries(header.map((name,j)=>[name,fields[j]]));
    });
  }

  function coupons(csv) {
    const base=['series','mode','role'];
    const data=read(csv,[[...base,'strain','stress_MPa'],[...base,'delta_mm','gauge_mm','force_N','area_mm2']]);
    const byId=new Map();
    data.forEach((r,i)=>{
      const n=i+2, val=k=>numeric(r[k],n), raw='delta_mm' in r;
      const {series,mode,role}=r;
      ensure(/^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/.test(series),'Use short alphanumeric series IDs at row '+n);
      ensure(modes.includes(mode) && ['fit','check'].includes(role),'Unknown mode or role at row '+n);
      if (raw) {
        ensure(mode!=='biaxial','Reduce biaxial rig forces to per-axis nominal stress first.');
        ensure(val('area_mm2')>0 && val('gauge_mm')>0,'Area and gauge must be positive at row '+n);
      }
      const e=raw?val('delta_mm')/val('gauge_mm'):val('strain');
      const y=raw?val('force_N')/val('area_mm2'):val('stress_MPa');
      const sign=mode==='compression'?-1:1;
      ensure(sign*e>=0 && sign*y>=0 && e>-.99 && e<=20 && isFinite(y),
        'Sign or strain range at row '+n+'. Use signed fractions and MPa. Compression has two negative signs.');
      if(!byId.has(series)) byId.set(series,{series,mode,role,points:[],scale:0});
      const g=byId.get(series);
      ensure(g.mode===mode && g.role===role,'Mixed mode or role in '+series);
      if(g.points.length) ensure(Math.abs(e)>Math.abs(g.points.at(-1).e),
        'Use one monotonic loading branch per series. Check row '+n);
      g.points.push({mode,e,y});
      g.scale=Math.max(g.scale,Math.abs(y));
    });
    const groups=[...byId.values()];
    for (const g of groups) ensure(g.points.length>=3 && g.scale>0,'Need 3+ points and nonzero stress for '+g.series);
    ensure(groups.some(g=>g.role==='fit'),'Select at least one fit series.');
    return groups;
  }

  // P = dW/dlambda for uniaxial and planar loading, half dW/dlambda for equibiaxial.
  // In bonded shear, the reported stress is tangential force / original loaded area.
  function terms(mode,e) {
    const l=1+e;
    const p=n=>-2*l*Math.expm1(-n*Math.log1p(e));
    const d=e*(l+1)/l;
    switch(mode){
      case 'tension': case 'compression': return [p(3),1/l,e*e*(l+2)/l];
      case 'planar': return [p(4),1,d*d];
      case 'biaxial': return [p(6),l*l,d*d*(2+1/(l*l))];
      case 'shear': return [2*e,1,e*e];
      default: throw new Error('Unknown mode');
    }
  }
  function og(mode,e,a) {
    const l=1+e;
    if(mode==='shear') {
      const u=Math.asinh(e/2);
      return 4*Math.sinh(a*u)/(a*Math.sqrt(4+e*e));
    }
    const b=mode==='planar'?1:mode==='biaxial'?2:0.5;
    const z=a*Math.log1p(e);
    return 2*(Math.expm1(z)-Math.expm1(-b*z))/(a*l);
  }
  function basis(id,{mode,e}) {
    const [p,r,x]=terms(mode,e);
    if(id==='neo') return [p];
    if(id==='mr') return [p,p*r];
    return [p,2*p*x,3*p*x*x];
  }
  const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
  // Five terms in Abaqus' Arruda-Boyce convention. Its mu is not G0.
  const chain=z=>1+z*(1/5+z*(11/175+z*(19/875+z*519/67375)));
  function stress(id,c,p) {
    ensure(Object.hasOwn(keys,id)&&c.length===keys[id].length&&c.every(Number.isFinite),'Check model and parameters.');
    ensure(modes.includes(p.mode)&&Number.isFinite(p.e)&&(p.mode==='shear'||p.e> -1),'Invalid deformation.');
    if(id==='ogden')ensure(c[1]!==0&&c[3]!==0,'Both exponents must be nonzero.');
    if(id==='ab'){
      ensure(c[1]>1,'Locking stretch must exceed 1.');
      const [v,,x]=terms(p.mode,p.e);
      return c[0]*v*chain((3+x)/c[1]**2)/2;
    }
    if(id==='ogden')return c[0]*og(p.mode,p.e,c[1])+c[2]*og(p.mode,p.e,c[3]);
    return dot(basis(id,p),c);
  }
  function arruda(points,y){
    const t=points.map(p=>{const [v,,x]=terms(p.mode,p.e);return [p.w*v/2,3+x];});
    let a=Math.max(1.001,...t.map(r=>Math.sqrt(r[1]/3)*1.0001)), b=100;
    const trial=L=>{
      const v=t.map(([k,x])=>k*chain(x/(L*L)));
      const mu=dot(v,y)/dot(v,v);
      return {loss:v.reduce((s,x,i)=>s+(mu*x-y[i])**2,0),mu};
    };
    // Search in reciprocal stretch. Include both endpoints and refine every sampled valley.
    const grid=Array.from({length:49},(_,i)=>1/b+i*(1/a-1/b)/48);
    const losses=grid.map(x=>trial(1/x).loss);
    let index=losses.indexOf(Math.min(...losses)), L=1/grid[index],loss=losses[index];
    for(let j=0;j<grid.length;j++){
      if(losses[j]>losses[j-1]||losses[j]>losses[j+1])continue;
      if(j>0&&losses[j]===losses[j-1]&&losses[j]===losses[j+1])continue;
      let lo=grid[Math.max(j-1,0)],hi=grid[Math.min(j+1,grid.length-1)];
      for(let i=0;i<62;i++){
        const m=lo+(hi-lo)/3,n=hi-(hi-lo)/3;
        if(trial(1/m).loss<trial(1/n).loss)hi=n;else lo=m;
      }
      const current=2/(lo+hi),value=trial(current).loss;
      if(value<loss){L=current;loss=value;}
    }
    return [trial(L).mu,L];
  }

  // Column-normalized modified Gram-Schmidt, with reorthogonalization.
  function linear(cols,y) {
    const q=[],r=[],sizes=cols.map(x=>Math.sqrt(dot(x,x)));
    if(sizes.some(x=>!isFinite(x)||x===0)) return null;
    for(let j=0;j<cols.length;j++) {
      const v=cols[j].map(x=>x/sizes[j]);
      r[j]=Array(cols.length).fill(0);
      for(let pass=0;pass<2;pass++) for(let i=0;i<j;i++) {
        const t=dot(v,q[i]);
        r[i][j]+=t;
        for(let k=0;k<v.length;k++) v[k]-=t*q[i][k];
      }
      r[j][j]=Math.sqrt(dot(v,v));
      if(r[j][j]<1e-7) return null;
      q.push(v.map(x=>x/r[j][j]));
    }
    const c=q.map(x=>dot(y,x));
    for(let j=c.length-1;j>=0;j--){
      for(let k=j+1;k<c.length;k++) c[j]-=r[j][k]*c[k];
      c[j]/=r[j][j];
    }
    return c.map((x,j)=>x/sizes[j]);
  }
  // Refine distinct low-loss grid seeds with bounded two-dimensional Nelder–Mead.
  // Evaluate fresh coordinates after projection and keep the best grid result as a fallback.
  function refine2(seeds,evaluate,step=.25,starts=5) {
    const sorted=seeds.filter(x=>x&&Number.isFinite(x.loss)).sort((a,b)=>a.loss-b.loss);
    let best=sorted[0];
    const chosen=[];
    for(const seed of sorted){
      if(chosen.some(s=>Math.hypot(s.x-seed.x,s.y-seed.y)<.9))continue;
      chosen.push(seed);
      if(chosen.length===starts)break;
    }
    for(const s of chosen){
      const trial=(x,y)=>{
        const item=evaluate(x,y,s);
        if(!item||!Number.isFinite(item.loss))return {x,y,loss:Infinity};
        if(item.loss<best.loss)best=item;
        return item;
      };
      const neighbor=(dx,dy)=>{
        const point=trial(s.x+dx,s.y+dy);
        return isFinite(point.loss)&&Math.hypot(point.x-s.x,point.y-s.y)>1e-12?point:trial(s.x-dx,s.y-dy);
      };
      const t=[s,neighbor(step,0),neighbor(0,step)];
      for(let i=0;i<180;i++){
        t.sort((a,b)=>a.loss-b.loss);
        const [a,b,c]=t;
        if(Math.max(Math.hypot(a.x-c.x,a.y-c.y),Math.hypot(a.x-b.x,a.y-b.y))<1e-10)break;
        const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
        const move=f=>trial(x+f*(x-c.x),y+f*(y-c.y));
        const r=move(1);
        if(r.loss<a.loss){
          const extended=move(2);
          t[2]=extended.loss<r.loss?extended:r;
        }else if(r.loss<b.loss)t[2]=r;
        else {
          const contracted=move(r.loss<c.loss?.5:-.5);
          if(contracted.loss<Math.min(c.loss,r.loss))t[2]=contracted;
          else for(let j=1;j<3;j++)t[j]=trial((a.x+t[j].x)/2,(a.y+t[j].y)/2);
        }
      }
    }
    return best;
  }

  // Variable projection. Eliminate the two nonnegative moduli for each exponent pair.
  function ogden(points,y) {
    const cache=new Map();
    const rows=points.map(({mode,e,w})=>{
      if(mode==='shear')return [Math.asinh(e/2),4*w/Math.hypot(2,e),0];
      const u=Math.log1p(e);
      return [u,2*w/(1+e),mode==='planar'?1:mode==='biaxial'?2:.5];
    });
    function column(a) {
      if(!cache.has(a)) {
        const v=new Float64Array(rows.length);
        let n=0,t=0;
        for(let i=0;i<rows.length;i++){
          const row=rows[i],z=row[0]*a;
          const k=v[i]=row[1]*(row[2]?Math.expm1(z)-Math.expm1(-row[2]*z):Math.sinh(z))/a;
          n+=k*k;t+=k*y[i];
        }
        if(cache.size>=48)cache.delete(cache.keys().next().value);
        cache.set(a,{v,n,t});
      }
      return cache.get(a);
    }
    function attempt(a,b,seed) {
      if(seed){
        const bound=(p,s)=>s>0?Math.max(.25,Math.min(8,p)):Math.max(-8,Math.min(-.25,p));
        a=bound(a,seed.x);b=bound(b,seed.y);
        if(b-a<.25) {
          a=Math.max(seed.x>0?.25:-8,Math.min(seed.y>0?7.75:-.5,(a+b-.25)/2));
          b=a+.25;
        }
      }
      if(b-a<.25-1e-10)return null;
      const A=column(a),B=column(b);
      let ab=0;
      for(let i=0;i<y.length;i++)ab+=A.v[i]*B.v[i];
      const det=A.n*B.n-ab*ab;
      if(!(det>1e-10*A.n*B.n)) return null;
      let u=(A.t*B.n-ab*B.t)/det, v=(B.t*A.n-ab*A.t)/det;
      if(det<1e-5*A.n*B.n){
        const solved=linear([A.v,B.v],y);
        if(!solved)return null;
        [u,v]=solved;
      }
      if(u<=0 || v<=0) {
        [u,v]=A.t**2/A.n>B.t**2/B.n?[A.t/A.n,0]:[0,B.t/B.n];
      }
      let loss=0;
      for(let k=0;k<points.length;k++) loss+=(u*A.v[k]+v*B.v[k]-y[k])**2;
      return {loss,x:a,y:b,u,v};
    }
    const grid=[-.25,.25];
    for(let a=-8;a<=8;a+=.5)if(a!==0)grid.push(a);
    const seeds=[];
    for(const a of grid)for(const b of grid)if(b>a)seeds.push(attempt(a,b));
    let best=refine2(seeds,attempt,.25,6);
    // Projection can flatten the simplex on a bound. Restart just inside at smaller scales.
    if(best&&best.loss>1e-23)for(const step of [.04,.004,.0004]){
      best=refine2([best],attempt,step,1);
      if(best.loss<1e-23)break;
    }
    return best?[best.u,best.x,best.v,best.y]:null;
  }

  function fit(groups,ids=Object.keys(titles)) {
    const train=groups.filter(g=>g.role==='fit');
    const points=train.flatMap(g=>{
      const w=1/(g.scale*Math.sqrt(g.points.length));
      return g.points.map(p=>({...p,w}));
    });
    const y=points.map(p=>p.y*p.w);
    // Replicates improve precision but do not add independent deformation states.
    const states=new Set(points.filter(p=>p.e!==0).map(p=>p.mode+':'+p.e)).size;
    const range={};
    for(const g of groups) range[g.mode]=Math.max(range[g.mode]||0,Math.abs(g.points.at(-1).e));
    return ids.map(id=>{
      ensure(Object.hasOwn(keys,id),'Check model and parameters.');
      const count=keys[id].length;
      const fail=msg=>({id,error:msg});
      if(points.filter(p=>p.e!==0).length<=count) return fail('Too few nonzero observations');
      if(states<count)return fail('Too few distinct deformation states');
      const c=id==='ab'?arruda(points,y):id==='ogden'?ogden(points,y):linear(keys[id].map((_,j)=>points.map(p=>basis(id,p)[j]*p.w)),y);
      if(!c||!c.every(Number.isFinite)) return fail('Parameters unresolved');
      const G=id==='ab'?c[0]*chain(3/c[1]**2):id==='ogden'?c[0]+c[2]:2*(c[0]+(id==='mr'?c[1]:0));
      if(!Number.isFinite(G)||!(G>0))return fail('Nonpositive initial shear modulus');
      // Screen the input range only. This is not Abaqus Drucker stability testing.
      for(const [mode,max] of Object.entries(range)) {
        let last=0;
        for(let k=1;k<=200;k++) {
          const s=mode==='compression'?-1:1;
          const next=s*stress(id,c,{mode,e:s*max*k/200});
          if(!isFinite(next)||next<=last)return fail('Nonpositive slope in '+mode);
          last=next;
        }
      }
      const curves=groups.map(g=>{
        const predicted=g.points.map(p=>stress(id,c,p));
        const rmse=Math.sqrt(g.points.reduce((s,p,i)=>s+(p.y-predicted[i])**2,0)/g.points.length);
        return {predicted,rmse,pct:100*rmse/g.scale};
      });
      if(curves.some(x=>!Number.isFinite(x.pct)))return fail('Parameters unresolved');
      function score(role) {
        const errors=curves.filter((_,i)=>groups[i].role===role).map(x=>x.pct);
        return errors.length?Math.sqrt(dot(errors,errors)/errors.length):null;
      }
      const warnings=[];
      if(id==='ab'&&c[1]>99)warnings.push('Locking stretch is poorly constrained. Compare Neo-Hooke.');
      if(id==='ab'&&Object.entries(range).some(([mode,e])=>Math.sqrt(1+terms(mode,mode==='compression'?-e:e)[2]/3)>.95*c[1]))warnings.push('The observed range approaches or exceeds the fitted chain limit.');
      if(id==='ogden'&&train.every(g=>g.mode==='shear'||g.mode==='planar'))warnings.push('Planar and shear tests cannot identify the signs of the Ogden exponents.');
      if(id==='ogden'&&Math.min(c[0],c[2])<G*.01)warnings.push('One Ogden term has little support. Prefer a simpler law.');
      if(id==='ogden'&&(c[3]-c[1]<.250001||[c[1],c[3]].some(a=>Math.abs(a)===8||Math.abs(a)===.25)))warnings.push('Exponent search reached a bound.');
      if(id==='mr'&&c.some(v=>v<0))warnings.push('Negative Mooney coefficient. Examine out-of-range stability.');
      return {id,c,G,curves,fit:score('fit'),check:score('check'),warnings};
    });
  }
  function card(result,name,bulk,synthetic=false) {
    ensure(result && !result.error,'Select a resolved fit.');
    ensure(/^[A-Za-z][A-Za-z0-9_]{0,59}$/.test(name),'Use a short material name starting with a letter, then letters, digits or underscores.');
    ensure(bulk===null || (Number.isFinite(bulk) && bulk>0 && isFinite(2/bulk)),'Enter a positive measured K in MPa or leave blank.');
    const {id,c}=result;
    ensure(Object.hasOwn(keys,id)&&c.length===keys[id].length&&c.every(Number.isFinite),'Check model and parameters.');
    ensure(id!=='ogden'||(c[1]!==0&&c[3]!==0),'Both exponents must be nonzero.');
    ensure(id!=='ab'||c[1]>1,'Locking stretch must exceed 1.');
    const modulus=id==='ogden'?c[0]+c[2]:id==='mr'?c[0]+c[1]:c[0];
    ensure(modulus>0&&Number.isFinite(modulus),'Nonpositive initial shear modulus');
    const keyword={neo:'NEO HOOKE',mr:'MOONEY-RIVLIN',yeoh:'YEOH',ogden:'OGDEN, N=2',ab:'ARRUDA-BOYCE'}[id];
    const ds={neo:1,mr:1,yeoh:3,ogden:2,ab:1}[id];
    const values=[...c,bulk===null?0:2/bulk,...Array(ds-1).fill(0)];
    return [
      '** RUBBER CALIB / '+(synthetic?'SYNTHETIC DEMO ONLY':'CANDIDATE - VERIFY BEFORE USE'),
      '** MPa, mm, N. Incompressible stress fit. No time or friction terms.',
      bulk===null?'** Incompressible Abaqus/Standard. Use compatible hybrid solids.':'** K0 supplied separately. Recheck finite compressibility in solver.',
      '*MATERIAL, NAME='+(synthetic?'DEMO_':'')+name,
      '*HYPERELASTIC, '+keyword,
      values.map(x=>x===0?'0.':x.toExponential(10)).join(', '),''
    ].join('\n');
  }

  function compare(csv) {
    const rows=read(csv,[['phase','x','test_N','fea_N']]), byPhase=new Map();
    rows.forEach((r,i)=>{
      ensure(['compression','insertion','dwell','breakaway','withdrawal'].includes(r.phase),'Unexpected phase at row '+(i+2));
      const x=numeric(r.x,i+2), y=numeric(r.test_N,i+2), f=numeric(r.fea_N,i+2);
      if(!byPhase.has(r.phase)) byPhase.set(r.phase,[]);
      const p=byPhase.get(r.phase);
      ensure(x>=0 && (!p.length||x>p.at(-1).x),'Use increasing nonnegative travel or time within '+r.phase);
      p.push({x,y,f});
    });
    return [...byPhase].map(([phase,p])=>{
      ensure(p.length>=2,'Supply at least two points per phase.');
      const peak=k=>p.reduce((a,b)=>b[k]>a[k]?b:a);
      const t=peak('y'),m=peak('f'),last=p.at(-1);
      ensure(t.y>0 && m.f>0,'Orient both force columns so resistance is positive.');
      const area=k=>p.slice(1).reduce((s,b,i)=>s+(b.x-p[i].x)*(b[k]+p[i][k])/2,0);
      return {phase,p,test:t.y,fea:m.f,peakPct:100*(m.f-t.y)/t.y,shift:m.x-t.x,
        error:100*Math.sqrt(p.reduce((s,b)=>s+(b.f-b.y)**2,0)/p.length)/t.y,
        endTest:last.y,endFE:last.f,workTest:area('y'),workFE:area('f')};
    });
  }
  return {titles,keys,modes,coupons,fit,stress,card,compare,linear,refine2,read,numeric};
})();
if(typeof module!=='undefined')module.exports=Rubber;
