#!/usr/bin/env python3
"""Source-typed bound tower child/action/actor2/current-shape; passive only."""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');adb=[str(ref/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;rawq=lambda b,o=0:struct.unpack_from('<Q',b,o)[0];u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest();caps=[];guards=[]
assert subprocess.check_output(adb+['shell','pidof','com.levelinfinite.sgameGlobal.midaspay'],text=True).strip()=='3236'
sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import murmur64b

def read(name,address,n,guard=False):
 assert 0<address<1<<48 and 0<n<=65536
 bs=1
 while bs<4096 and address%(bs*2)==0 and n%(bs*2)==0:bs*=2
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/3236/mem bs={bs} skip={address//bs} count={n//bs} 2>/dev/null'"]);assert len(b)==n
 receipt={'name':name,'address':hex(address),'length':n,'sha256':sha(b),'timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'pid':3236,'method':'passive su0 procfs only; no target execution'};(a.output/(name+'.bin')).write_bytes(b);(a.output/(name+'.bin.json')).write_text(json.dumps(receipt,indent=2)+'\n');caps.append(receipt)
 if guard:guards.append((name,address,b))
 return b

def typed(name,ptr,allowed):
 vb=read(name+'-vtable',ptr,0x20,True);getter=q(vb,0x18);assert getter-BASE in allowed,(name,hex(getter-BASE));return hex(getter-BASE)

import concurrent.futures
r=read('root-cell',BASE+0x4c00f50,8,True);nr=q(r);manager=q(read('actor-manager',nr+0x388,8,True));h=read('actor-map-header',manager+0x2e70,64,True);n=u(h,0x1c);assert 0<n<=u(h,0x18)<=2048;rows=read('actor-map-rows',q(h),n*32,True)
entries=[(j,u(rows,j*32),q(rows,j*32+8),u(rows,j*32+16))for j in range(n)if q(rows,j*32+8)]
def header(e):
 j,key,p,g=e;return e,read(f'actor{j}-header',p,0x60)
with concurrent.futures.ThreadPoolExecutor(max_workers=8)as pool:headers=list(pool.map(header,entries))
targets=[]
for (j,key,ptr,g),b in headers:
 if u(b,0xc)!=g or u(b,0x34)!=key or u(b,0x5c)!=2 or u(b,0x58)not in [0,1]:continue
 ar=read(f'target{j}-root',ptr,0x400,True);tf=q(ar,0x250)
 if u(ar,0x248):
  prop=read(f'target{j}-transform-property',q(ar,0x268),0x58,True);idx=0
  if u(prop,0x50):idx=struct.unpack_from('<H',read(f'target{j}-transform-index',q(prop,0x30),4,True),2)[0]
  tf=q(read(f'target{j}-transform-element',q(prop,0x10)+idx*24,24,True))
 tr=read(f'target{j}-transform',tf,0xc0,True);point=read(f'target{j}-point',q(tr,0x60),16,True);en=read(f'target{j}-entity',q(ar,0x2f0),0x200,True)
 targets.append({'pointer':hex(ptr),'generation':g,'actorId':key,'heroOrCfgId':u(ar,0x50),'actorType':u(ar,0x58),'camp':2,'transform':hex(tf),'position':list(struct.unpack_from('<iii',point)),'entity':hex(q(ar,0x2f0)),'entityShapePropertyMode':u(en,0x60)})
changes=[]
for name,address,b in guards[:]:
 if read(name+'-end',address,len(b))!=b:changes.append(name)
result={'root':hex(nr),'targets':targets,'stableUsedBytes':not changes,'changes':changes,'receipts':caps};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
