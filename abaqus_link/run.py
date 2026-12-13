"""Stage a fresh Abaqus/Standard job from a trusted deck and native material include."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess

HERE = Path(__file__).resolve().parent

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('deck', type=Path)
    p.add_argument('material', type=Path)
    p.add_argument('folder', type=Path, help='New scratch folder. Existing folders are never reused.')
    p.add_argument('--abaqus', default='abaqus')
    p.add_argument('--cpus', type=int, default=1)
    p.add_argument('--step', required=True)
    p.add_argument('--axis', choices=['1','2','3'], default='2')
    p.add_argument('--sign', choices=['-1','1'], default='-1')
    p.add_argument('--load', default='RC_LOAD')
    p.add_argument('--base')
    p.add_argument('--track', default='RC_TRACK')
    p.add_argument('--map', type=Path)
    p.add_argument('--plane', choices=['xy','xz','yz','xyz'], default='xy')
    args=p.parse_args()
    solver=shutil.which(args.abaqus)
    if not solver or args.cpus < 1:
        p.error('Check the Abaqus launcher and CPU count.')
    files={'rcjob.inp':args.deck,'material.inp':args.material,'extract.py':HERE/'extract.py'}
    options=[]
    for key in ['step','axis','sign','load','base','track','plane']:
        value=getattr(args,key)
        if value is None:
            continue
        if not re.fullmatch(r'[a-zA-Z0-9_.:-]+',value):
            p.error('Use simple names for steps and sets.')
        options+=['--'+key,value]
    if args.map:
        files['points.csv']=args.map
        options+=['--map','points.csv']
    for f in files.values():
        if not f.is_file():
            p.error('Missing '+str(f))
    includes=[re.sub(r'[\s"]','',s.lower()) for s in args.deck.read_text(encoding='utf-8-sig').splitlines() if s.strip().lower().startswith('*include')]
    if includes!=['*include,input=material.inp']:
        p.error('Use a standalone deck containing one *INCLUDE, INPUT=material.inp')
    folder=args.folder.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    hashes={}
    for name,f in files.items():
        dest=folder/name
        shutil.copyfile(f,dest)
        hashes[name]=hashlib.sha256(dest.read_bytes()).hexdigest()
    (folder/'manifest.json').write_text(json.dumps(dict(sha256=hashes,extract=options,launcher=solver,cpus=args.cpus),indent=2))
    subprocess.run([solver,'job=rcjob','cpus='+str(args.cpus),'interactive'],cwd=folder,check=True)
    stat=folder/'rcjob.sta'
    if not stat.exists() or 'THE ANALYSIS HAS COMPLETED SUCCESSFULLY' not in stat.read_text(errors='replace').upper():
        raise SystemExit('Job incomplete. Inspect .sta, .dat and .msg in '+str(folder))
    subprocess.run([solver,'python','extract.py','rcjob.odb','candidate.csv',*options],cwd=folder,check=True)
    # On Windows the launcher can return success even when the Python script raised.
    if not (folder/'candidate.csv').is_file() or not (folder/'candidate.csv').read_bytes().startswith(b'deflection_mm,force_N,point,'):
        raise SystemExit('Extraction failed. Check the Abaqus Python diagnostics in the console.')
    print('Import into CLD & shape:',folder/'candidate.csv')

if __name__=='__main__':
    main()
