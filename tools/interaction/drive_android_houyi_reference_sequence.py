#!/usr/bin/env python3
"""Declared bounded SDK tap sequence; same explicitly authorized Android UI mechanism."""
from pathlib import Path
import argparse,subprocess,time,json,datetime
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--mode',choices=['cast-and-pause','advance-and-pause'],required=True);p.add_argument('--after-cast-ms',type=int,default=80);p.add_argument('--execute',action='store_true');a=p.parse_args();assert 0<=a.after_cast_ms<=250;assert not a.output.exists();adb=['/Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb','-s','emulator-5554'];package='com.levelinfinite.sgameGlobal.midaspay';size=subprocess.check_output(adb+['shell','wm','size'],text=True);assert 'Physical size: 1280x720'in size and'Override size:'not in size;pid=subprocess.check_output(adb+['shell','pidof',package],text=True).strip();assert pid.isdecimal();window=subprocess.check_output(adb+['shell','dumpsys','window'],text=True);focus=[x for x in window.splitlines()if'mCurrentFocus='in x];assert len(focus)==1 and package in focus[0]
steps=[dict(kind='tap',point=[215,281])]
if a.mode=='cast-and-pause':steps.extend([dict(kind='wait-ms',duration=700),dict(kind='tap',point=[1160,425])])
steps.extend([dict(kind='wait-ms',duration=a.after_cast_ms),dict(kind='tap',point=[215,281])]);commands=[]
for s in steps:
 commands.append('input touchscreen tap '+' '.join(map(str,s['point']))if s['kind']=='tap'else'sleep '+str(s['duration']/1000))
record=dict(scope='Ordinary observed Android SDK taps and bounded scheduling sleeps. No target code invocation/hooks/memory writes. UI pause must be verified separately.',authorizedInput='User explicitly authorized ADB emulator gestures',pid=int(pid),display=[1280,720],steps=steps,mode='execute'if a.execute else'dry-run',preconditionsPassed=True,plannedCommands=commands,beforeUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),beforeMonotonicNs=time.monotonic_ns())
if a.execute:
 result=subprocess.run(adb+['shell','; '.join(commands)],capture_output=True,text=True,check=True,timeout=8);record.update(returnCode=result.returncode,stdout=result.stdout,stderr=result.stderr)
record.update(afterUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),afterMonotonicNs=time.monotonic_ns());a.output.write_text(json.dumps(record,indent=2)+'\n');print(json.dumps(record,indent=2))
