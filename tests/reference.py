"""Independent references for the actual JavaScript engines. Requires NumPy, SciPy and Node."""
from pathlib import Path
import json
import subprocess
import numpy as np
from scipy.integrate import quad
from scipy.optimize import least_squares, nnls, brentq
from scipy.special import erf

ROOT = Path(__file__).resolve().parents[1]
rng = np.random.default_rng(24218)
runner = r"""
const R=require('./engine'), H=require('./history'), L=require('./lab'), V=require('./volume'), M=require('./metal');
const run=([kind,...args])=>{
 if(kind==='stress')return args[0].map(([id,c,mode,e])=>[R.stress(id,c,{mode,e}),H.energy({id,c},{mode,e})]);
 if(kind==='fit')return R.fit(R.coupons(args[0]),[args[1]])[0];
 if(kind==='eta')return args[0].map(([w,W,r,m,beta])=>H.eta(w,W,{r,m,beta}));
 if(kind==='soft')return H.solve(args[0],'neo',true).damage;
 if(kind==='eight')return args[0].map(a=>L.eight(...a));
 if(kind==='metal')return M.fit(...args);
 if(kind==='volume')return V.analyze(...args);
 if(kind==='linear')return R.linear(...args);
 return L[kind](...args);
};
console.log(JSON.stringify(JSON.parse(require('node:fs').readFileSync(0,'utf8')).map(run)));
"""

def js(*jobs):
    proc = subprocess.run(["node", "-e", runner], input=json.dumps(jobs, allow_nan=False),
                          cwd=ROOT, text=True, stdout=subprocess.PIPE, check=True)
    return json.loads(proc.stdout)

def table(header, rows):
    return header+'\n'+'\n'.join(','.join(map(str,r)) for r in rows)

def energy(model, c, mode, e):
    # Independent principal stretches. All paths are isochoric.
    a = 1. + e
    if mode == 'biaxial':
        l = [a,a,a**-2]
    elif mode == 'planar':
        l = [a,1/a,np.ones_like(a)]
    elif mode == 'shear':
        b = np.sqrt(1 + e**2/4)
        l = [b+e/2, b-e/2, np.ones_like(a)]
    else:
        l = [a,a**(-.5),a**(-.5)]
    def invariant(n):
        return sum(v**n for v in l)-3
    u = invariant(2)
    if model == 'neo':
        return c[0]*u
    if model == 'mr':
        return c[0]*u + c[1]*invariant(-2)
    if model == 'yeoh':
        return sum(coeff*u**(i+1) for i,coeff in enumerate(c))
    if model == 'ogden':
        return sum(2*c[k]*invariant(c[k+1])/c[k+1]**2 for k in (0,2))
    if model == 'ab':
        coefficients = [1/2,1/20,11/1050,19/7000,519/673750]
        return c[0]*sum(b*((3+u)**i-3**i)/c[1]**(2*i-2) for i,b in enumerate(coefficients,1))
    raise ValueError(model)

def stress(model,c,mode,e):
    # Complex-step differentiation avoids subtracting nearly equal energy values.
    return energy(model,c,mode,np.asarray(e)+1e-25j).imag/1e-25/(2 if mode=='biaxial' else 1)

limits = dict(tension=1.1,compression=-.4,biaxial=.5,planar=1.1,shear=1.1)
laws = dict(neo=[.41],mr=[.37,.06],yeoh=[.45,-.02,.009],ogden=[.34,-1.89,.90,2.34],ab=[.43,2.8])
points = [(id,c,k,e) for id,c in laws.items() for k,lim in limits.items()
          for e in [0,lim*1e-7,lim,*(rng.uniform(0,1,24)*lim)]]
# A list comprehension using an explicit inner vector also tests zero and tiny strains.
expected = np.array([(stress(*p),energy(*p)) for p in points])
actual = np.array(js(['stress',points])[0])
np.testing.assert_allclose(actual,expected,rtol=2e-11,atol=1e-13)
print('Stress and energy pairs',len(points),'max absolute errors',np.max(abs(expected-actual),axis=0))

linear=[]
for size in range(1,8):
    A=rng.normal(size=(29,size))*np.geomspace(.001,100,size)
    y=rng.normal(size=29)
    linear.append((A,y))
for (A,y),out in zip(linear,js(*[['linear',A.T.tolist(),y.tolist()] for A,y in linear])):
    np.testing.assert_allclose(out,np.linalg.lstsq(A,y,rcond=None)[0],rtol=2e-9,atol=1e-10)
assert js(['linear',[[1,2,3],[2,4,6]],[1,2,3]])==[None]
print('Scaled least squares 1-7 columns and singular rejection passed')

def problem(id,c,noise):
    rows=[]
    data=[]
    for i,(k,lim) in enumerate(limits.items()):
        e=np.linspace(0,lim,23 if not noise else 18+i*3)
        s=stress(id,c,k,e)
        if noise:
            s=s*(1+rng.normal(0,.002,len(e)))
        data.append((k,e,s))
        rows.extend([k,k,'fit',x,y] for x,y in zip(e,s))
    def residual(coeff):
        return np.concatenate([(stress(id,coeff,k,e)-s)/max(abs(s))/np.sqrt(len(e)) for k,e,s in data])
    return ['fit',table('series,mode,role,strain,stress_MPa',rows),id], residual

special=[[.21,-2.29,.46,3.35],[.30,1.20,.38,4.70],[.28,2.22,.73,3.19],
         [.52,-6.73,.44,-2.19],[.62,-.263,.11,1.32],[.8,.25,.1,.5],[.6,-2,.4,2]]
cases=list(laws.items())+[('ogden',c) for c in special]+[('ab',[.62,x]) for x in (1.68,16,100)]
answers=js(*[problem(id,c,False)[0] for id,c in cases])
for (id,c),out in zip(cases,answers):
    assert not out.get('error'),out
    np.testing.assert_allclose(out['c'],c,rtol=2e-6,atol=1e-8,err_msg=id)
    assert out['fit']<1e-7,out['fit']
print('Exact fits',len(cases),'max normalized RMSE (%)',max(out['fit'] for out in answers))
noisy=[problem(id,c,True) for id,c in laws.items()]
gaps=[]
for (id,c),(_,fun),out in zip(laws.items(),noisy,js(*[r[0] for r in noisy])):
    opt=least_squares(fun,c,ftol=1e-13,gtol=1e-13,xtol=1e-13)
    assert opt.success
    gap=abs(np.linalg.norm(fun(out['c']))-np.linalg.norm(opt.fun))
    assert gap<2e-9,(id,gap)
    np.testing.assert_allclose(out['fit'],100*np.linalg.norm(fun(out['c']))/np.sqrt(5),atol=2e-10)
    gaps.append(gap)
print('Noisy fits vs scipy.optimize.least_squares, largest weighted norm gap',max(gaps))

z=np.r_[0,np.geomspace(1e-12,10,100)]
eta=js(['eta',[[0,float(x),1.7,1,0] for x in z]])[0]
np.testing.assert_allclose(eta,1-erf(z)/1.7,rtol=0,atol=3e-15)
soft=[]
for r,m,b in [(1.55,.033,.43),(3.82,.005,.12),(2.01,.17,.041)]:
    rows=[['A','shear','fit',0,0,0]]
    peak=0
    for a in [.35,.83,1.42]:
        for e in np.r_[np.linspace(0,a,21)[1:],np.linspace(a,0,21)[1:]]:
            W=.37*e*e
            peak=max(peak,W)
            y=.74*e*(1-erf((peak-W)/(m+b*peak))/r)
            rows.append(['A','shear','fit',len(rows),e,y])
    out=js(['soft',table('series,mode,role,time_s,strain,stress_MPa',rows)])[0]
    np.testing.assert_allclose([out['r'],out['m'],out['beta']],[r,m,b],rtol=2e-6)
    soft.append(out['fit'])
print('Mullins erf points',len(z),'3 parameter recoveries, worst RMSE (MPa)',max(soft))

times=[.018,.13,.75,8.,32.,100.]
coefs=[.62,.14,.05,0,.16,.05,0]
t=np.r_[0,np.geomspace(.002,160,42)]
g=np.interp(t,[0,.09,4,7,8,160],[0,.014,.014,.002,.012,.012])
# Integrate every prior linear ramp independently rather than updating branch states.
def ramp(i,tau):
    return sum(quad(lambda x:np.exp((x-t[i])/tau),t[j],t[j+1],epsabs=1e-15)[0]
               *(g[j+1]-g[j])/(t[j+1]-t[j]) for j in range(i))
B=np.array([[g[i],*[ramp(i,k) for k in times]] for i in range(len(t))])
h=np.geomspace(.0003,300,33)
w=2j*np.pi*h[:,None]*times
D=np.column_stack((np.ones(len(h)),w/(1+w)))
for kind,A,sigma in [('relaxation',B,2e-7),('dynamic',np.vstack([D.real,D.imag]),2e-5)]:
    y=A@coefs+rng.normal(0,sigma,len(A))
    if kind=='relaxation':
        y[0]=0
        csv=table('time_s,gamma,tau_MPa',zip(t,g,y))
    else:
        csv=table('Hz,storage_MPa,loss_MPa',zip(h,*np.split(y,2)))
    out=js([kind,csv,times])[0]
    ref=nnls(A,y)[0]
    reported=[out['eq']]+[next((v*out['G'] for v,tau in out['terms'] if tau==k),0) for k in times]
    np.testing.assert_allclose(reported,ref,atol=1e-9,rtol=1e-8)
    print(kind,'six fixed times vs SciPy NNLS, max modulus gap (MPa)',max(abs(ref-reported)))

def inverse(a):
    return brentq(lambda x:1/np.tanh(x)-1/x-a,1e-5,2/(1-a))
x=np.linspace(-.55,1,29)
q=np.sqrt((np.exp(2*x)+2*np.exp(-x))/3)
eight=.41*(np.exp(2*x)-np.exp(-x))*np.array([inverse(a/3.4) for a in q])/q/inverse(1/3.4)
np.testing.assert_allclose(js(['eight',[[v,.41,3.4] for v in x]])[0],eight,atol=1e-11)
p=np.linspace(0,14,10)
bulk=js(['volume',table('pressure_MPa,J',zip(p,1-p/1750)),dict(kind='hydro',limit=14)])[0]
np.testing.assert_allclose([bulk['slope'],bulk['D']],[1750,2/1750],rtol=1e-12)
eps=np.r_[0,.0002,.0007,.001,.0015,.005,.01,.02,.05,.08]
s=np.r_[eps[:5]*168000,265.,290.,306.,328.,317.]
metal=js(['metal',table('strain,stress_MPa,transverse',zip(eps,s,-.26*eps)),dict(limit=.001,onset=.0015)])[0]
np.testing.assert_allclose([metal['E'],metal['nu']],[168000,.26],rtol=1e-12)
assert len(metal['plastic'])==5 and metal['plastic'][0]['p']==0
for a,b,row in zip(eps[5:-1],s[5:-1],metal['plastic'][1:]):
    np.testing.assert_allclose([row['s'],row['p']],[b*(1+a),np.log(1+a)-b*(1+a)/168000],rtol=1e-12)
print('Eight-chain inverse Langevin, hydrostatic modulus and metal hardening passed')
