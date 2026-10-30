#!/usr/bin/env python3
"""Narrow typed AGE metadata reads. Never executes target code or controls UI."""
import argparse,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
p=argparse.ArgumentParser()
for n in['pid','bias','root','host','generation','hero']:p.add_argument('--'+n,type=lambda x:int(x,0),required=True)
p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
REF=Path('/Users/teodev/Developer/hok-reference');adb=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';sha=lambda b:hashlib.sha256(b).hexdigest();q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;w=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==str(a.pid)
def maps():return subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{a.pid}/maps'])
m=maps();(a.output/'maps-start.txt').write_bytes(m);ranges=[]
for line in m.decode().splitlines():
 f=line.split();lo,hi=map(lambda x:int(x,16),f[0].split('-'));ranges.append((lo,hi,f[1],line))
assert any(lo==a.bias and '/app_libs/libGameCore.so' in line and line.split()[2]=='00000000'for lo,_,_,line in ranges)
guards=[];receipts=[];used=[]
def read(name,addr,n,guard=True):
 assert 0<n<=256 and any(lo<=addr and addr+n<=hi and 'r'in perm for lo,hi,perm,_ in ranges)
 bs=1
 while bs<4096 and addr%(bs*2)==0 and n%(bs*2)==0:bs*=2
 before=datetime.datetime.now(datetime.timezone.utc).isoformat();b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{a.pid}/mem bs={bs} skip={addr//bs} count={n//bs} 2>/dev/null'"]);assert len(b)==n
 (a.output/(name+'.bin')).write_bytes(b);used.append((addr,n));receipts.append(dict(name=name,address=hex(addr),length=n,sha256=sha(b),beforeUtc=before,afterUtc=datetime.datetime.now(datetime.timezone.utc).isoformat()))
 if guard:guards.append((name,addr,b))
 return b
sys.path.insert(0,str(REF/'recovered'));from angela_death_static import read as source
for r,n in[(0x3c51e94,0x7c),(0x25cae60,0x6c)]:assert read('source-'+hex(r),a.bias+r,n)==source(r,n)
alias=q(read('root-got',a.bias+0x49afff0,8));assert alias==a.bias+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==a.bias+0x4c00f50;assert q(read('root-cell',holder,8))==a.root
ctx=q(read('host-context',a.root+0x2c8,8));player=q(read('host-holder',ctx+0xa8,8));handle=read('host-handle',player+0xe0,16);assert q(handle)==a.host and w(handle,8)==a.generation;assert w(read('host-generation',a.host+12,4))==a.generation;assert w(read('host-config',a.host+0x50,4))==a.hero
frame=q(read('frame-pointer',a.root+0x3a0,16));read('frame-generation',frame+12,4);frameBody=read('frame-paused-body48',frame+0x48,0x40);assert not frameBody[0]
reg=q(read('class-registry-global',a.bias+0x4c00cd8,8));rh=read('class-registry-header',reg,32);array=q(rh);count=w(rh,28);capacity=w(rh,24);assert 0<count<=capacity<=65536;classes=[];cache={}
for name,key in[('AGE::SkillUseCacheTick',0x0d544a85),('AGETemplate::SkillUseCacheTick',0x93302c55)]:
 lo=0;hi=count;found=None;path=[]
 for _ in range(18):
  if lo>=hi:break
  mid=(lo+hi)//2;path.append(mid)
  if mid not in cache:cache[mid]=read('registry-row-'+str(mid),array+mid*16,16)
  row=cache[mid];h=w(row)
  if key<h:hi=mid
  elif h<key:lo=mid+1
  else:found=row;break
 assert found;desc=q(found,8);head=read(name+'-descriptor',desc,32);assert w(head,24)==key;nb=read(name+'-name',q(head,16),64).split(b'\0')[0];assert nb==name.encode();makers=read(name+'-makers150-168',desc+0x150,32);classes.append(dict(name=nb.decode(),hash=hex(key),descriptor=hex(desc),registryPath=path,makers=[hex(q(makers,o)-a.bias)if q(makers,o)else None for o in[0,8,16,24]]))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==str(a.pid);lines=set(end.decode().splitlines());stableMaps=all(any(lo<=addr and addr+n<=hi and line in lines for lo,hi,_,line in ranges)for addr,n in used)
summary=dict(authority='Passive typed registry metadata only; no target calls, hooks, writes, UI or process launch',pid=a.pid,bias=hex(a.bias),root=hex(a.root),host=hex(a.host),hostGeneration=a.generation,hero=a.hero,frameRunning48=bool(frameBody[0]),frame5c=w(frameBody,0x14),logical80=w(frameBody,0x38),classes=classes,stableUsedBytes=not changed,changedRanges=changed,usedMappingsEqual=stableMaps,mapsEqual=m==end,receipts=receipts,limits=['Sequential reads are not atomic or event delivery observations. Existing process must match explicit caller identities; no current Action, camera setting, cast or subscriber observed.'])
(a.output/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');assert not changed and stableMaps;print(json.dumps({k:v for k,v in summary.items()if k!='receipts'},indent=2))
