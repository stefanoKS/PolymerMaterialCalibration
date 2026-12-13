"""Run in the fresh job folder with abaqus python path/to/tests/check_volume.py."""
import csv
from odbAccess import openOdb
from abaqusConstants import JOB_STATUS_COMPLETED_SUCCESSFULLY

db=openOdb(path='pressure.odb',readOnly=True)
out=[]
try:
    assert db.diagnosticData.jobStatus==JOB_STATUS_COMPLETED_SUCCESSFULLY
    for f in db.steps['VOLUME'].frames:
        if f.incrementNumber==0:
            continue
        fields=f.fieldOutputs
        for k,mode in enumerate(['hydrostatic','confined']):
            top=set(range(5+10*k,9+10*k))
            lower=set(range(1+10*k,5+10*k))
            reaction=sum(v.data[2] for v in fields['RF'].values if v.nodeLabel in lower)
            h=10+sum(v.data[2] for v in fields['U'].values if v.nodeLabel in top)/4
            J=(h/10)**(1 if k else 3)
            Jfe=next(v.data for v in fields['EVOL'].values if v.elementLabel==k+1)/1000
            area=100 if k else h*h
            axial=reaction/area
            hydro=2000*(1-J)
            expected=hydro+(2/3)*(1-J*J)/J**(5/3) if k else hydro
            stresses=next(v.data for v in fields['S'].values if v.elementLabel==k+1)
            p=-sum(stresses[:3])/3
            assert abs(axial-20*f.frameValue)<.0001
            out.append([mode,f.incrementNumber,J,Jfe,axial,expected,p,hydro,abs(axial-expected),abs(p-hydro),abs(Jfe-J)])
finally:
    db.close()
with open('volume_checks.csv','x',newline='') as f:
    w=csv.writer(f)
    w.writerow(['mode','frame','kinematic_J','EVOL_ratio','reaction_per_current_area_MPa','expected_axial_MPa','mean_pressure_MPa','expected_pressure_MPa','axial_abs_error_MPa','pressure_abs_error_MPa','J_abs_error'])
    w.writerows(out)
print('End states',out[-2:])
errors=[max(r[i] for r in out) for i in (8,9,10)]
print('Frames across both states',len(out),'max errors',errors)
assert len(out)==20 and max(errors[:2])<.0001 and errors[2]<.000001
print('PASS volume check')
