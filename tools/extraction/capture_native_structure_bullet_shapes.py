#!/usr/bin/env python3
"""Finite source ActorManager map→type5 ActorRoot→Entity current-shape snapshots.
Passive only; no target calls/writes/hooks/input. UI gestures are separate.
"""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,concurrent.futures,time
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest()
p=argparse.ArgumentParser();p.add_argument('--prefix',required=True);p.add_argument('--samples',type=int,default=1);a=p.parse_args();assert a.prefix.replace('-','').isalnum() and 1<=a.samples<=300
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/structure-bullet-shapes'/a.prefix;out.mkdir(parents=True,exist_ok=False);adb=[str(ref/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];assert subprocess.check_output(adb+['shell','pidof','com.levelinfinite.sgameGlobal.midaspay'],text=True).strip()=='3236'
receipts=[]
def read(name,address,n):
 assert 0<address<1<<48 and 0<n<=65536
 bs=1
 while bs<4096 and address%(bs*2)==0 and n%(bs*2)==0:bs*=2
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/3236/mem bs={bs} skip={address//bs} count={n//bs} 2>/dev/null'"])
 assert len(b)==n
 path=out/(name+'.bin');path.write_bytes(b);r={'name':name,'address':hex(address),'length':n,'sha256':sha(b),'timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'pid':3236,'method':'passive su0 procfs read, no target execution'};path.with_suffix('.bin.json').write_text(json.dumps(r,indent=2)+'\n');receipts.append(r);return b
rootcell=read('root-cell',BASE+0x4c00f50,8);nr=q(rootcell);assert nr
hc=q(read('host-context',nr+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hosthandle=read('host-handle',hp+0xe0,16);host=q(hosthandle);hg=u(hosthandle,8);hb=read('host-root',host,0x318);assert u(hb,0xc)==hg and u(hb,0x50)==169 and u(hb,0x58)==0,'Expected source host HouYi169';mgr=q(read('manager',nr+0x388,8));result={'schemaVersion':1,'authority':'Finite source-derived ActorManager type5 current-shape read; sequential snapshots only, no native query/cast execution observed.','root':hex(nr),'host':hex(host),'hostGeneration':hg,'heroId':169,'manager':hex(mgr),'samples':[]}
for s in range(a.samples):
 tag=f's{s:03d}';h=read(tag+'-map-header',mgr+0x2e70,64);n=u(h,0x1c);cap=u(h,0x18);assert 0<n<=cap<=2048;rows=read(tag+'-map-rows',q(h),n*32);entries=[]
 for j in range(n):
  b=rows[j*32:(j+1)*32];ptr=q(b,8);gen=u(b,16)
  if ptr:entries.append((j,u(b),ptr,gen))
 def actor(e):
  j,key,ptr,gen=e;b=read(tag+f'-actor{j}',ptr,0x60);return e,b
 with concurrent.futures.ThreadPoolExecutor(max_workers=8)as pool:heads=list(pool.map(actor,entries))
 found=[]
 for (j,key,ptr,gen),b in heads:
  if u(b,0xc)!=gen or u(b,0x34)!=key or u(b,0x58)!=5:continue
  ar=read(tag+f'-bullet{j}-root',ptr,0x390);row={'mapIndex':j,'actorId':key,'pointer':hex(ptr),'generation':gen,'cfgId':u(ar,0x50),'actorType':u(ar,0x58),'camp':u(ar,0x5c),'entity':hex(q(ar,0x2f0)),'rootVtable':hex(q(ar))};ep=q(ar,0x2f0);eg=u(ar,0x2f8)
  if not ep:row['entityValid']=False;found.append(row);continue
  en=read(tag+f'-bullet{j}-entity',ep,0x300);row['entityValid']=u(en,0xc)==eg
  if not row['entityValid']:found.append(row);continue
  mode=u(en,0x60);row['shapePropertyMode']=mode
  if mode==0:sh=en[0x68:0x80]
  else:row['shapeStatus']='indexed-property-not-decoded';found.append(row);continue
  sp=q(sh);sg=u(sh,8);row.update(shapePointer=hex(sp),shapeGeneration=sg)
  if not sp:row['shapeStatus']='empty-direct-property'
  else:
   sb=read(tag+f'-bullet{j}-shape',sp,0xe0);row['shapeValid']=u(sb,0xc)==sg;row['shapeVtable']=hex(q(sb));row['shapeRawFlag30']=sb[0x30];row['shapeRatio34']=u(sb,0x34);row['shapeLocalCenter38']=list(struct.unpack_from('<iii',sb,0x38));row['shapeDimensions84']=list(struct.unpack_from('<iii',sb,0x84));row['shapeOwner']=hex(q(sb,0x18));row['shapeOwnerGeneration']=u(sb,0x20)
   if row['shapeValid']:
    vt=q(sb);vb=read(tag+f'-bullet{j}-shape-vtable',vt,0xb0);kind=q(vb,0xa0);row['kindGetter']=hex(kind);row['kindGetterRva']=hex(kind-BASE);read(tag+f'-bullet{j}-shape-kind-code',kind,16)
  end=read(tag+f'-bullet{j}-root-end',ptr,0x60);eend=read(tag+f'-bullet{j}-entity-end',ep,0x80);row['stableIdentity']=u(end,0xc)==gen and u(end,0x34)==key and eend[0x60:0x80]==en[0x60:0x80];found.append(row)
 result['samples'].append({'index':s,'mapPhysicalCount':n,'bullets':found})
 (out/'summary.json').write_text(json.dumps({**result,'receipts':receipts},indent=2)+'\n')
 print(json.dumps({'sample':s,'count':n,'bullets':found}),flush=True)
endroot=read('root-cell-end',BASE+0x4c00f50,8);endhost=read('host-root-end',host,0x60);result['stableRootAndHost']=endroot==rootcell and u(endhost,0xc)==hg and u(endhost,0x50)==169;result['receipts']=receipts;(out/'summary.json').write_text(json.dumps(result,indent=2)+'\n')
