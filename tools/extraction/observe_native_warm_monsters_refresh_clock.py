#!/usr/bin/env python3
"""Bounded primitive clock observation plus explicitly authorized ordinary UI pause tap."""
from pathlib import Path
import subprocess,struct,json,time,datetime,hashlib,sys
REF=Path('/Users/teodev/Developer/hok-reference');out=REF/'recovered/arthur-solo/warm-monsters-refresh-clock-1029-hd';out.mkdir(exist_ok=False)
adb=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();maps=subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps']);(out/'maps-start.txt').write_bytes(maps)
ranges=[];bias=[]
for line in maps.decode().splitlines():
 f=line.split();lo,hi=[int(v,16)for v in f[0].split('-')];ranges.append((lo,hi,f[1]))
 if line.endswith('/app_libs/libGameCore.so')and f[2]=='00000000':bias.append(lo)
assert len(bias)==1;B=bias[0];q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def read(addr,n):
 assert any(lo<=addr and addr+n<=hi and 'r'in p for lo,hi,p in ranges)
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs=1 skip={addr} count={n} 2>/dev/null'"],timeout=5);assert len(b)==n;return b
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
for rv,n in [(0x3543984,64),(0x3543dd0,64)]:
 b=read(B+rv,n);assert b==data(rv,n);(out/('source-'+hex(rv)+'.bin')).write_bytes(b)

def observe():
 alias=q(read(B+0x49afff0,8));holder=q(read(alias,8));root=q(read(holder,8));frame=q(read(root+0x3a0,8));g0=read(frame+12,4);raw=read(frame+0x48,0x40);g1=read(frame+12,4);assert g0==g1
 return dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),monotonicNs=time.monotonic_ns(),root=hex(root),frame=hex(frame),generation=u(g0),run=bool(raw[0]),completed5c=u(raw,0x14),logical80=u(raw,0x38),rawHex=raw.hex())
def tap(label):
 subprocess.run([str(REF/'.venv/bin/python'),'tools/interaction/drive_android_joystick.py','--tap','215','280','--execute','--output',str(out/(label+'.json'))],check=True,stdout=subprocess.DEVNULL)
rows=[observe()];assert not rows[0]['run'];base=rows[0]['logical80'];tap('resume');started=time.monotonic()
try:
 while time.monotonic()-started<3:
  row=observe();rows.append(row)
  if row['logical80']>=base+66:break
finally:tap('pause')
rows.extend([observe(),observe()]);assert not rows[-1]['run'] and rows[-1]['logical80']==rows[-2]['logical80']
(out/'maps-end.txt').write_bytes(subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps']))
(out/'summary.json').write_text(json.dumps(dict(pid=pid,bias=hex(B),scope='Authorized ordinary UI short resume/pause after Monsters control; source primitive clock observations only, no exact birth-time or speed assumption.',observations=rows,logicalAdvance=rows[-1]['logical80']-base),indent=2)+'\n')
print(json.dumps(rows,indent=2))
