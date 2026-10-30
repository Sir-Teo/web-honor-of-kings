#!/usr/bin/env python3
"""Bounded primitive clock observation plus explicitly authorized ordinary UI pause tap."""
from pathlib import Path
import subprocess,struct,json,time,datetime,hashlib,sys
REF=Path('/Users/teodev/Developer/hok-reference');out=REF/'recovered/arthur-solo/final-fresh-practice-clock-1029-hl';out.mkdir(exist_ok=False)
adb=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();maps=subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps']);(out/'maps-start.txt').write_bytes(maps)
ranges=[];bias=[]
for line in maps.decode().splitlines():
 f=line.split();lo,hi=[int(v,16)for v in f[0].split('-')];ranges.append((lo,hi,f[1]))
 if line.endswith('/app_libs/libGameCore.so')and f[2]=='00000000':bias.append(lo)
assert len(bias)==1;B=bias[0];q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def read(addr,n):
 global ranges
 if not any(lo<=addr and addr+n<=hi and 'r'in p for lo,hi,p in ranges):
  freshMaps=subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps']);updated=[];moduleBias=[]
  for line in freshMaps.decode().splitlines():
   f=line.split();lo,hi=[int(v,16)for v in f[0].split('-')];updated.append((lo,hi,f[1]))
   if line.endswith('/app_libs/libGameCore.so')and f[2]=='00000000':moduleBias.append(lo)
  assert moduleBias==[B];ranges=updated
  (out/('maps-refresh-'+str(time.monotonic_ns())+'.txt')).write_bytes(freshMaps)
 assert any(lo<=addr and addr+n<=hi and 'r'in p for lo,hi,p in ranges),(hex(addr),n)
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs=1 skip={addr} count={n} 2>/dev/null'"],timeout=5);assert len(b)==n;return b
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
for rv,n in [(0x3543984,64),(0x3543dd0,64)]:
 b=read(B+rv,n);assert b==data(rv,n);(out/('source-'+hex(rv)+'.bin')).write_bytes(b)
rows=[];t=time.monotonic();armed=False;armedKey=None;previousKey=None;previousClock=None;firstFresh=None
while time.monotonic()-t<120:
 try:
  alias=q(read(B+0x49afff0,8));holder=q(read(alias,8));root=q(read(holder,8));frame=q(read(root+0x3a0,8));gen0=read(frame+12,4);raw=read(frame+0x48,0x40);gen1=read(frame+12,4);assert gen0==gen1
  row=dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),monotonicNs=time.monotonic_ns(),root=hex(root),frame=hex(frame),generation=u(gen0),run=bool(raw[0]),completed5c=u(raw,0x14),logical80=u(raw,0x38),rawHex=raw.hex());rows.append(row)
  with (out/'observations.jsonl').open('a')as f:f.write(json.dumps(row)+'\n')
  print(json.dumps(row),flush=True)
  key=(row['root'],row['frame'],row['generation'])
  if key!=previousKey or (previousClock is not None and row['logical80']<previousClock):armed=False;armedKey=None
  if row['logical80']<15000:
   armed=True;armedKey=key
   if firstFresh is None:firstFresh=row
  previousKey=key;previousClock=row['logical80']
  if armed and armedKey==key and (out/'ui-pause-coordinate-verified').exists() and row['logical80']>=27720:
   cmd=[str(REF/'.venv/bin/python'),'tools/interaction/drive_android_joystick.py','--tap','215','280','--execute','--output',str(out/'pause-gesture.json')];subprocess.run(cmd,check=True,stdout=subprocess.DEVNULL);break
 except Exception as err:
  (out/'last-observation-error.txt').write_text(repr(err))
 time.sleep(.05)
(out/'maps-end.txt').write_bytes(subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps']))
(out/'summary.json').write_text(json.dumps(dict(pid=pid,bias=hex(B),source='Source-bound root3a0 Frame5c/80 primitive observation; mutable clock sequential, no fixed cadence assumption.',armedFreshClock=armed,firstFreshObservation=firstFresh,observations=rows,pauseAttempted=(out/'pause-gesture.json').exists()),indent=2)+'\n')
