"""abaqus python tests/check_metal.py path/to/rcjob.odb output.csv (Abaqus 2024)."""
import csv, sys
from pathlib import Path
from odbAccess import openOdb

file=Path(__file__).resolve().parent.parent/'abaqus_link'/'demo'/'hardening.csv'
with file.open() as f:
    hard=[(float(row['plastic_strain']),float(row['true_MPa'])) for row in csv.DictReader(f)]

def target(p,le):
    if not p:
        return 200000*le
    for (a,s),(b,t) in zip(hard,hard[1:]):
        if a<=p<=b:
            return s+(t-s)*(p-a)/(b-a)
    raise ValueError('Outside hardening data')

db=openOdb(path=sys.argv[1],readOnly=True)
try:
    rows=[]
    for frame in db.steps['CLOSE'].frames:
        if frame.incrementNumber==0:
            continue
        field=frame.fieldOutputs
        def data(key):
            return [v.data for v in field[key].values if v.elementLabel==2]
        s,p,le=map(data,['S','PEEQ','LE'])
        assert len(s)==len(p)==len(le)==8
        for j in range(8):
            ref=target(p[j],le[j][0])
            err=abs(s[j][0]-ref)
            assert max(abs(x) for x in s[j][1:]) < .01
            rows.append([frame.incrementNumber,j+1,le[j][0],p[j],s[j][0],ref,err])
    assert len(rows)==160 and min(r[3] for r in rows)==0 and max(r[3] for r in rows)>.008
    print('Metal points:',len(rows),'maximum difference, MPa:',max(r[-1] for r in rows))
    assert max(r[-1] for r in rows)<.01
    with open(sys.argv[2],'x',newline='') as f:
        w=csv.writer(f)
        w.writerow(['increment','ip','LE11','PEEQ','S11_MPa','expected_MPa','abs_error_MPa'])
        w.writerows(rows)
finally:
    db.close()
