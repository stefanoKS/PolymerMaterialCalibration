"""abaqus python tests/check_history.py path/to/history.odb output.csv"""
from odbAccess import openOdb
import math,sys,csv
from pathlib import Path
from abaqusConstants import JOB_STATUS_COMPLETED_SUCCESSFULLY
msg=Path(sys.argv[1]).with_suffix('.msg')
if msg.is_file():
    report=msg.read_text(errors='replace').upper()
    assert 'ZERO PIVOT WHEN PROCESSING' not in report and 'NUMERICAL SINGULARITY' not in report, 'Unresolved constraints in solver log'
db=openOdb(path=sys.argv[1],readOnly=True)
rows=[]
q=[0.]*3
times=[.1,1.,10.]
mod=[.25,.14,.06]
last=peak=0.
try:
    assert db.diagnosticData.jobStatus==JOB_STATUS_COMPLETED_SUCCESSFULLY
    for step in ['RAMP','HOLD','RETURN','RECOVER']:
        previous=0.
        for frame in db.steps[step].frames:
            if frame.incrementNumber==0:
                continue
            t=frame.frameValue
            dt=t-previous
            previous=t
            forces=[0.]*3
            top={3,4,7,8}
            for value in frame.fieldOutputs['RF'].values:
                if value.nodeLabel%10 in top:
                    forces[value.nodeLabel//10]+=value.data[0]
            g=next(v.data[0] for v in frame.fieldOutputs['U'].values if v.nodeLabel==3)
            peak=max(peak,g)
            for j,tau in enumerate(times):
                z=dt/tau
                q[j]=math.exp(-z)*q[j]-(g-last)*math.expm1(-z)/z
            last=g
            eta=1-.5*math.erf(.275*(peak**2-g**2)/(.05+.22*.275*peak**2))
            damage=.55*g*eta
            small=.01*(.55*g+sum(x*y for x,y in zip(q,mod)))
            rows.append([step,t,g,*forces,damage,small,abs(damage-forces[0]),abs(small-forces[1]),abs(damage-forces[2])])
finally:
    db.close()
with open(sys.argv[2],'x',newline='') as f:
    w=csv.writer(f)
    w.writerow(['step','step_s','gamma','M_MPa','V_MPa_at_gamma_div_100','combined_MPa','M_theory','V_linear','M_abs_error','V_abs_error','combined_distance_to_equilibrium'])
    w.writerows(rows)
for r in rows:
    if r[1] in (.1,100.):
        print(r)
err=[max(r[k] for r in rows) for k in [8,9]]
print('frames',len(rows),'worst differences M, V',err,'final combined equilibrium difference',rows[-1][-1])
assert len(rows)==240 and err[0]<.0001 and err[1]<.000002
assert rows[-1][-1]<.0001 and rows[19][5]>rows[19][3]
