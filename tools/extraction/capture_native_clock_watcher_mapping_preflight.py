#!/usr/bin/env python3
"""Bounded primitive clock observation plus explicitly authorized ordinary UI pause tap."""
from pathlib import Path
import subprocess,struct,json,time,datetime,hashlib,sys
REF=Path('/Users/teodev/Developer/hok-reference');out=REF/'recovered/arthur-solo/clock-watcher-mapping-preflight-1029-hj';out.mkdir(exist_ok=False)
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

# Explicit host-side guard-path exercise: empty local range cache forces a fresh procfs map query. This is not target-state mutation.
ranges=[];observations=[]
for ordinal in range(2):
 alias=q(read(B+0x49afff0,8));holder=q(read(alias,8));root=q(read(holder,8));frame=q(read(root+0x3a0,8));g0=read(frame+12,4);raw=read(frame+0x48,0x40);g1=read(frame+12,4);assert g0==g1
 observations.append(dict(ordinal=ordinal,root=hex(root),frame=hex(frame),generation=u(g0),run=bool(raw[0]),frame5c=u(raw,0x14),logical80=u(raw,0x38),utc=datetime.datetime.now(datetime.timezone.utc).isoformat()))
assert observations[0]['frame']==observations[1]['frame'] and observations[0]['frame5c']==observations[1]['frame5c'] and not observations[1]['run']
(out/'summary.json').write_text(json.dumps(dict(pid=pid,bias=hex(B),qualification='Read-only host local-range-cache miss preflight. Actual fresh procfs mapping/module guard and root/frame reads; no UI/action/timing-window claim.',observations=observations,mappingRefreshCount=len(list(out.glob('maps-refresh-*.txt')))),indent=2)+'\n');print(json.dumps(observations))
