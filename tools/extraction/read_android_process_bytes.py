#!/usr/bin/env python3
"""Read a bounded byte range from an explicitly selected authorized Android PID.
No ptrace, target calls, writes, UI actions, app restarts or lifecycle changes.
Requires an existing emulator su0 context. Preserves a receipt for provenance.
"""
import argparse,datetime,hashlib,json,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--adb',type=Path,required=True);p.add_argument('--serial',required=True);p.add_argument('--package',required=True);p.add_argument('--pid',type=int,required=True);p.add_argument('--address',type=lambda x:int(x,0),required=True);p.add_argument('--length',type=int,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();assert a.pid>0 and a.address>=0 and 0<a.length<=1048576
adb=[str(a.adb),'-s',a.serial];procs=subprocess.check_output(adb+['shell','pidof',a.package],text=True).split();assert str(a.pid)in procs,'Explicit PID no longer belongs to selected package'
# One remote command string preserves the shell redirection, excluding toybox dd
# progress diagnostics from the binary data carrier.
block=1
while block<4096 and a.address%(block*2)==0 and a.length%(block*2)==0:block*=2
command=f"su 0 sh -c 'dd if=/proc/{a.pid}/mem bs={block} skip={a.address//block} count={a.length//block} 2>/dev/null'"
result=subprocess.run(adb+['exec-out',command],capture_output=True,check=True);assert len(result.stdout)==a.length,('Short/diagnostic-contaminated read',len(result.stdout),a.length)
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_bytes(result.stdout);receipt={'authority':'passive observation of selected running Android process','timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'serial':a.serial,'package':a.package,'pid':a.pid,'address':hex(a.address),'length':a.length,'sha256':hashlib.sha256(result.stdout).hexdigest(),'method':'existing su0 procfs read; no ptrace or target invocation','output':str(a.output.resolve()),'limits':['Addresses and pointer values are specific to this process lifetime.','Bytes may change while reading; no freeze or atomic snapshot claimed.']};a.output.with_suffix(a.output.suffix+'.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt))
