#!/usr/bin/env python3
"""Read selected registered IL2CPP method-pointer arrays without invoking code."""
import argparse,json,subprocess,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('modules',type=Path);p.add_argument('output',type=Path);p.add_argument('--name',action='append',required=True);p.add_argument('--adb',type=Path,required=True);p.add_argument('--serial',required=True);p.add_argument('--package',required=True);p.add_argument('--pid',type=int,required=True);a=p.parse_args();rows=json.loads(a.modules.read_text());a.output.mkdir(parents=True,exist_ok=True);selected=[]
for name in a.name:
 row=next(x for x in rows if x['name']==name);target=a.output/(name+'-methods.bin');cmd=[sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(a.adb),'--serial',a.serial,'--package',a.package,'--pid',str(a.pid),'--address',row['methodPointerAddress'],'--length',str(row['methodCount']*8),'--output',str(target)];subprocess.run(cmd,check=True,stdout=subprocess.DEVNULL);selected.append({**row,'pointerFile':str(target.resolve()),'receiptFile':str(target.with_suffix(target.suffix+'.json').resolve())});print(name,row['methodCount'],flush=True)
(a.output/'manifest.json').write_text(json.dumps({'authority':'passive registered method-pointer arrays; no target invocation','modules':selected},indent=2)+'\n')
