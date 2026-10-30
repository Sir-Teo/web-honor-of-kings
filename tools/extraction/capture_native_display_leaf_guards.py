#!/usr/bin/env python3
"""Bounded passive FrameSynchr snapshots. UI/state changes belong to native owner."""
import argparse,datetime,hashlib,json,struct,subprocess,sys,time
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--samples',type=int,default=10);a=p.parse_args();assert 2<=a.samples<=32;a.output.mkdir(parents=True,exist_ok=False)
REF=Path('/Users/teodev/Developer/hok-reference');adb=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();assert pid.isdecimal();sha=lambda b:hashlib.sha256(b).hexdigest();q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def maps():return subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps'])
mp=maps();(a.output/'maps-start.txt').write_bytes(mp);ranges=[];biases=[]
for line in mp.decode().splitlines():
 f=line.split();lo,hi=(int(v,16)for v in f[0].split('-'));ranges.append((lo,hi,f[1],line))
 if line.endswith('/app_libs/libGameCore.so')and f[2]=='00000000':biases.append(lo)
assert len(biases)==1;B=biases[0];guards=[];receipts=[];used=[]
def read(name,addr,n,guard=True):
 assert 0<n<=0x100 and any(lo<=addr and addr+n<=hi and'r'in perm for lo,hi,perm,_ in ranges),(name,hex(addr),n)
 used.append((addr,n));bs=1
 while bs<4096 and addr%(bs*2)==0 and n%(bs*2)==0:bs*=2
 beforeUtc=datetime.datetime.now(datetime.timezone.utc).isoformat();before=time.monotonic_ns();b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={bs} skip={addr//bs} count={n//bs} 2>/dev/null'"]);after=time.monotonic_ns();afterUtc=datetime.datetime.now(datetime.timezone.utc).isoformat();assert len(b)==n
 (a.output/(name+'.bin')).write_bytes(b);receipts.append(dict(name=name,address=hex(addr),length=n,sha256=sha(b),beforeUtc=beforeUtc,afterUtc=afterUtc,monotonicBeforeNs=before,monotonicAfterNs=after))
 if guard:guards.append((name,addr,b))
 return b
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
for r,n in[(0x3546958,64)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));assert alias==B+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==B+0x4c00f50;root=q(read('root-cell',holder,8));assert root
hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);assert host and u(read('host-generation',host+0xc,4))==gen;assert u(read('host-cfg',host+0x50,4))==166;assert u(read('host-type',host+0x58,4))==0
fh=read('frame-handle',root+0x3a0,16);frame=q(fh);frameGeneration=u(fh,8);assert frame and u(read('frame-generation',frame+0xc,4))==frameGeneration;frameVptr=q(read('frame-vptr',frame,8));read('frame-config54-58',frame+0x54,8);read('frame-rate70-78',frame+0x70,16);read('frame-constants',B+0x4c01e80,24)
ch=read('context-handle',root+0x400,16);ctx=q(ch);assert ctx and u(read('context-generation',ctx+0xc,4))==u(ch,8);d74=read('context-d74',ctx+0xd74,1)[0];rawMode=u(read('root-raw-mode310',root+0x310,4));selection=u(read('outer-selection4dc1d08',B+0x4dc1d08,4));forward=read('root-forward315',root+0x315,1)[0];adapter=q(read('display-adapter-root2b0',root+0x2b0,8));assert adapter;head=read('display-adapter-header',adapter,0x20);vptr=q(head);vt=read('display-adapter-vtable50-a8',vptr+0x50,0x58);v68=q(vt,0x18);assert B<=v68<B+0x4a00000;assert read('display-adapter-virtual68-code',v68,64)==data(v68-B,64);worldRef=read('display-world-ref',adapter+0x38,16);world=q(worldRef);worldGen=u(worldRef,8);assert world and u(read('display-world-generation',world+0xc,4))==worldGen;worldHead=read('display-world-header',world,0x20);worldVptr=q(worldHead);read('display-world-vtable118-128',worldVptr+0x118,16);read('display-world-fast-slow-lists298-2d8',world+0x298,64);read('display-world-counts310-318',world+0x310,8);logicalHandle=read('host-logical-entity-handle',host+0x2f0,16);logical=q(logicalHandle);logicalGen=u(logicalHandle,8);assert logical and u(read('host-logical-entity-generation',logical+0xc,4))==logicalGen;logicalId=u(read('host-logical-entity-actorId100',logical+0x100,4));fastHeader=read('display-fast-list-header',world+0x298,0x20);fast=q(fastHeader);fastCount=u(fastHeader,0x1c);assert fast and 0<fastCount<=16;fastRows=b''.join(read(f'display-fast-list-rows-{off}',fast+off,min(256,fastCount*32-off))for off in range(0,fastCount*32,256));fastEntries=[]
for i in range(fastCount):
 ent=q(fastRows,i*32+8);assert ent;eh=read(f'fast-entity-{i}-header',ent,0x30);eid=u(read(f'fast-entity-{i}-actorId100',ent+0x100,4));fastEntries.append({'index':i,'entity':hex(ent),'generation':u(eh,12),'vptr':hex(q(eh)),'actorId':eid})
matches=[r for r in fastEntries if r['actorId']==logicalId];assert len(matches)<=1;selected=None
if matches:
 ent=int(matches[0]['entity'],16);mode=u(read('matched-entity-mode28',ent+0x28,4));selected={'entity':hex(ent),'mode28':mode}
 if mode==0:element=read('matched-entity-inline-transform-handle',ent+0x30,24)
 else:
  prop=q(read('matched-entity-transform-property-pointer',ent+0x48,8));pb=read('matched-entity-transform-property',prop,0x58);idx=0
  if u(pb,0x50):idx=struct.unpack_from('<H',read('matched-entity-transform-index',q(pb,0x30),4),2)[0]
  element=read('matched-entity-transform-element',q(pb,0x10)+idx*24,24);selected.update(property=hex(prop),index=idx)
 transform=q(element);th=read('matched-transform-header',transform,0xc0);assert u(th,12)==u(element,8);tail=read('matched-transform-target140-and-rates',transform+0x140,0x58);read('matched-transform-current-tagged-point',q(th,0x60),14);read('matched-transform-target-tagged-point',q(tail),14);tv=q(th);read('matched-transform-vtable',tv,0x100);owner=q(th,0x10);assert owner and u(read('matched-transform-owner-generation',owner+0xc,4))==u(th,0x18);read('matched-transform-owner-flagsE7',owner+0xe7,1);read('matched-transform-owner-flagsF3',owner+0xf3,1);extraVT=read('matched-transform-vtable100-200',tv+0x100,0x100);methods={}
 for off in[0x108,0x1c0,0x1f0]:
  fn=q(extraVT,off-0x100);assert B<=fn<B+0x4a00000;assert read(f'matched-transform-method-{off:x}',fn,64)==data(fn-B,64);methods[hex(off)]=hex(fn-B)
 selected['methods']=methods
 inverseAlias=q(read('display-inverse-scale-slot49b0428',B+0x49b0428,8));inversePointer=q(read('display-inverse-scale-pointer',inverseAlias,8));inverseBytes=read('display-inverse-scale-float',inversePointer,4);scalePointer=q(read('display-coordinate-scale-slot4bf8168',B+0x4bf8168,8));scaleBytes=read('display-coordinate-scale-float',scalePointer,4);selected['inverseCoordinateScale']=struct.unpack('<f',inverseBytes)[0];selected['coordinateScale']=struct.unpack('<f',scaleBytes)[0]
 selected.update(transform=hex(transform),generation=u(th,12),vptr=hex(tv),owner=hex(owner),rateAC=struct.unpack_from('<i',th,0xac)[0],rate18c=struct.unpack_from('<f',tail,0x4c)[0],rate190=struct.unpack_from('<i',tail,0x50)[0])
leafSlots={}
for r in[0x4b52970,0x4b523f8,0x4b52448]:
 fn=q(read('display-leaf-slot-'+hex(r),B+r,8));assert B<=fn<B+0x4a00000;assert read('display-leaf-code-'+hex(r),fn,64)==data(fn-B,64);leafSlots[hex(r)]=hex(fn-B)
for r,n in[(0x389d4e0,40),(0x434950c,64),(0x4349570,16)]:assert read('display-extra-code-'+hex(r),B+r,n)==data(r,n)
offsetFlag=None;offsetValue=None
if matches:
 offsetFlag=read('matched-transform-offset-flag120',transform+0x120,1)[0]
 if offsetFlag==0:
  offsetPtr=q(read('display-default-offset-slot4bf8140',B+0x4bf8140,8));offsetValue=read('display-default-offset-value',offsetPtr,16).hex()
read('optional-replay-class-name102e464',B+0x102e464,64);read('optional-replay-class-cell4d59fc0',B+0x4d59fc0,8)
slots={'adapterVirtual68':hex(v68)};samples=[]
for i in range(a.samples):
 b=read(f'sample-{i:02d}-frame48-d0',frame+0x48,0x88,False);r=receipts[-1];at=lambda o:u(b,o-0x48);samples.append(dict(index=i,receiptName=r['name'],beforeUtc=r['beforeUtc'],afterUtc=r['afterUtc'],monotonicBeforeNs=r['monotonicBeforeNs'],monotonicAfterNs=r['monotonicAfterNs'],running48=bool(b[0]),pending4a=bool(b[2]),lastDelta4c=at(0x4c),input54=at(0x54),step58=at(0x58),completed5c=at(0x5c),received60=at(0x60),speed70_78=list(struct.unpack_from('<qq',b,0x70-0x48)),logical80=at(0x80),bc=at(0xbc),c0=at(0xc0),deferCD=bool(b[0xcd-0x48]),bytesHex=b.hex()))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stableMappings=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(schemaVersion=1,scope='Bounded paused outer route selection and installed slot/source evidence; no native calls/hooks/writes/UI.',pid=int(pid),bias=hex(B),root=hex(root),host=hex(host),hostGeneration=gen,frame=hex(frame),frameGeneration=frameGeneration,frameVptr=hex(frameVptr),context=hex(ctx),contextD74=d74,rawRootMode310=rawMode,outerSelection4dc1d08=selection,logicalEntity=hex(logical),logicalActorId=logicalId,fastEntries=fastEntries,matchedTransform=selected,displayLeafSlots=leafSlots,displayOffsetFlag120=offsetFlag,displayDefaultOffsetHex=offsetValue,displayWorld=hex(world),displayWorldGeneration=worldGen,displayWorldVptr=hex(worldVptr),displayAdapter=hex(adapter),displayAdapterVptr=hex(vptr),displayAdapterVirtual68=hex(v68-B),rootForward315=forward,dispatchSlots=slots,oldPausedActionEqualityRequired=False,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stableMappings,receipts=receipts,limits=['Read intervals bound observation time, not exact tick instants; sequential136byte snapshots are not atomic.','Frame progression and58/rate/lastDelta do not by themselves bind incoming wall-versus-drain route arguments.','UI owner separately records unpause/p retirement/pause restoration; collector performs no input or state mutation.','No fixed sampling sleep, code execution in target, callback/hook/write or memory scan.']);(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stableMappings;print(json.dumps({k:v for k,v in result.items()if k not in['receipts','samples']},indent=2));print(json.dumps([{k:v for k,v in s.items()if k!='bytesHex'}for s in samples],indent=2))
