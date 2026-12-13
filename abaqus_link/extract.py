"""Run with Abaqus 2024 Python. Global displacements, N and mm, one monotonic branch."""
import argparse
import csv
import math
from pathlib import Path
import re
from odbAccess import openOdb
from abaqusConstants import DOUBLE_PRECISION, JOB_STATUS_COMPLETED_SUCCESSFULLY

def region(root,name):
    if ':' in name:
        instance,key=name.upper().split(':',1)
        return root.instances[instance].nodeSets[key]
    key=name.upper()
    if key in root.nodeSets:
        return root.nodeSets[key]
    hits=[i.nodeSets[key] for i in root.instances.values() if key in i.nodeSets]
    if len(hits)!=1:
        raise ValueError('Missing or ambiguous set '+name+'. Use INSTANCE:SET.')
    return hits[0]

def values(frame,field,group):
    result={}
    for v in frame.fieldOutputs[field].getSubset(region=group).values:
        key=(v.instance.name.upper() if v.instance is not None else 'ASSEMBLY',v.nodeLabel)
        if key in result:
            raise ValueError('Duplicate nodal result '+str(key))
        result[key]=tuple(v.dataDouble if v.precision==DOUBLE_PRECISION else v.data)
    if not result:
        raise ValueError('Empty '+field+' selection in frame '+str(frame.incrementNumber))
    return result

def labels(path):
    result={}
    if path:
        with path.open(encoding='utf-8-sig',newline='') as f:
            for r in csv.DictReader(f):
                key=(r['instance'].upper(),int(r['node']))
                name=r['point'].strip()
                if key in result or name in result.values() or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,63}',name):
                    raise ValueError('Duplicate node or invalid point ID in map')
                result[key]=name
        if not result:
            raise ValueError('Empty map')
    return result

def count_nodes(group):
    if group.instanceNames is None:
        return len(group.nodes)
    return sum(len(a) for a in group.nodes)

def extract(db,args):
    if db.diagnosticData.jobStatus!=JOB_STATUS_COMPLETED_SUCCESSFULLY:
        raise ValueError('Only completed jobs may be compared.')
    root=db.rootAssembly
    load=region(root,args.load)
    base=region(root,args.base) if args.base else None
    track=region(root,args.track)
    nload,nbase,ntrack=count_nodes(load),count_nodes(base) if base is not None else 0,count_nodes(track)
    k=args.axis-1
    names=labels(args.map)
    step=db.steps[args.step]
    frames=step.frames
    if len(frames)<2 or abs(frames[0].frameValue)>1e-9 or abs(frames[-1].frameValue-step.timePeriod)>1e-6*step.timePeriod:
        raise ValueError('Require an initial and final field frame for the whole static step.')
    rows=[]
    prev=None
    coords={}
    def travel(u):
        data=[a[k] for a in u.values()]
        if max(data)-min(data)>1e-5:
            raise ValueError('Load/base must be a reference point or a face in uniform translation.')
        return sum(data)/len(data)
    for frame in frames:
        u=values(frame,'U',load)
        rf=values(frame,'RF',load)
        b=values(frame,'U',base) if base is not None else {}
        pts=values(frame,'U',track)
        if len(u)!=nload or u.keys()!=rf.keys() or len(b)!=nbase or len(pts)!=ntrack or set(u).intersection(b):
            raise ValueError('Check set counts, output coverage and distinct tool sets.')
        d=args.sign*(travel(u)-(travel(b) if b else 0.))
        force=args.sign*sum(x[k] for x in rf.values())
        if not math.isfinite(d+force) or (prev is not None and d<=prev):
            raise ValueError('Use a strictly increasing closure step. Check axis and sign.')
        prev=d
        if not coords:
            if names and names.keys()!=pts.keys():
                raise ValueError('The point map must cover exactly RC_TRACK. Found '+str(sorted(pts)))
            if not names:
                names={key:'P'+str(key[1]) for key in pts}
                if len(set(names.values()))!=len(names):
                    raise ValueError('Repeated node labels. Map instance,node,point explicitly.')
            for instance,label in pts:
                if instance=='ASSEMBLY' and instance not in root.instances:
                    node=next(n for n in root.nodes if n.label==label)
                else:
                    node=root.instances[instance].getNodeFromLabel(label=label)
                coords[(instance,label)]=tuple(node.coordinates)
        if pts.keys()!=coords.keys():
            raise ValueError('Tracking set changed during the step.')
        for key in sorted(pts,key=names.get):
            current=[a+c for a,c in zip(pts[key],coords[key])]
            axes=['xyz'.index(axis) for axis in args.plane]
            if len(current)<=max(axes) or not all(math.isfinite(x) for x in current):
                raise ValueError('Requested coordinates unavailable. Check projection.')
            rows.append([d,force,names[key]]+[current[j] for j in axes])
    print('Frames:',len(frames),' Landmarks:',len(names),' Projection:',args.plane,' Step:',args.step)
    return rows

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('odb')
    p.add_argument('out',type=Path)
    p.add_argument('--step',required=True)
    p.add_argument('--axis',type=int,choices=[1,2,3],default=2)
    p.add_argument('--sign',type=int,choices=[-1,1],default=-1)
    p.add_argument('--load',default='RC_LOAD')
    p.add_argument('--base')
    p.add_argument('--track',default='RC_TRACK')
    p.add_argument('--map',type=Path)
    p.add_argument('--plane',choices=['xy','xz','yz','xyz'],default='xy')
    args=p.parse_args()
    db=openOdb(path=args.odb,readOnly=True)
    try:
        rows=extract(db,args)
    finally:
        db.close()
    if args.out.exists():
        raise FileExistsError(args.out)
    pending=args.out.with_suffix(args.out.suffix+'.partial')
    with pending.open('x',newline='') as f:
        out=csv.writer(f)
        out.writerow(['deflection_mm','force_N','point','x_mm','y_mm']+(['z_mm'] if args.plane=='xyz' else []))
        out.writerows(rows)
    pending.rename(args.out)

if __name__=='__main__':
    main()
