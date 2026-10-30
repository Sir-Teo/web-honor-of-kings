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
for r,n in[(0x3e9426c,224),(0x3f39ad0,108)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));assert alias==B+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==B+0x4c00f50;root=q(read('root-cell',holder,8));assert root
hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);assert host and u(read('host-generation',host+0xc,4))==gen;assert u(read('host-cfg',host+0x50,4))==166;assert u(read('host-type',host+0x58,4))==0
fh=read('frame-handle',root+0x3a0,16);frame=q(fh);frameGeneration=u(fh,8);assert frame and u(read('frame-generation',frame+0xc,4))==frameGeneration;frameVptr=q(read('frame-vptr',frame,8));read('frame-config54-58',frame+0x54,8);read('frame-rate70-78',frame+0x70,16);read('frame-constants',B+0x4c01e80,24)
ch=read('context-handle',root+0x400,16);ctx=q(ch);assert ctx and u(read('context-generation',ctx+0xc,4))==u(ch,8);d74=read('context-d74',ctx+0xd74,1)[0];rawMode=u(read('root-raw-mode310',root+0x310,4));selection=u(read('outer-selection4dc1d08',B+0x4dc1d08,4));forward=read('root-forward315',root+0x315,1)[0];slots={hex(r):hex(q(read('dispatch-'+hex(r),B+r,8)))for r in[0x4bbe210,0x4bdef68,0x4b27438]};scale=read('display-scale4dc1c90',B+0x4dc1c90,4);fallback=read('display-fallback4d5e5c8',B+0x4d5e5c8,4);threshold=read('display-threshold10f3e78',B+0x10f3e78,8);alias=q(read('display-override-slot49b17e0',B+0x49b17e0,8));assert alias;flagPtr=q(read('display-override-pointer',alias,8));assert flagPtr;flag=read('display-override-byte',flagPtr,1)[0];displayObservations=[]
for i in range(2):
 previous=read(f'display-previous-time-{i}',B+0x4dc2658,8,False);prevReceipt=receipts[-1];elapsed=read(f'display-raw-elapsed-{i}',B+0x4dc1ca0,8,False);displayObservations.append({'previousDouble':struct.unpack('<d',previous)[0],'rawElapsedDouble':struct.unpack('<d',elapsed)[0],'previousReceipt':prevReceipt,'elapsedReceipt':receipts[-1]})
samples=[]
for i in range(a.samples):
 b=read(f'sample-{i:02d}-frame48-d0',frame+0x48,0x88,False);r=receipts[-1];at=lambda o:u(b,o-0x48);samples.append(dict(index=i,receiptName=r['name'],beforeUtc=r['beforeUtc'],afterUtc=r['afterUtc'],monotonicBeforeNs=r['monotonicBeforeNs'],monotonicAfterNs=r['monotonicAfterNs'],running48=bool(b[0]),pending4a=bool(b[2]),lastDelta4c=at(0x4c),input54=at(0x54),step58=at(0x58),completed5c=at(0x5c),received60=at(0x60),speed70_78=list(struct.unpack_from('<qq',b,0x70-0x48)),logical80=at(0x80),bc=at(0xbc),c0=at(0xc0),deferCD=bool(b[0xcd-0x48]),bytesHex=b.hex()))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stableMappings=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(schemaVersion=1,scope='Bounded paused displaydelta constants/flags/scale plus sequential mutable timestamps; no native calls/hooks/writes/UI.',pid=int(pid),bias=hex(B),root=hex(root),host=hex(host),hostGeneration=gen,frame=hex(frame),frameGeneration=frameGeneration,frameVptr=hex(frameVptr),context=hex(ctx),contextD74=d74,rawRootMode310=rawMode,outerSelection4dc1d08=selection,displayScale=struct.unpack('<f',scale)[0],displayFallback=u(fallback),displayThreshold=struct.unpack('<d',threshold)[0],displayOverrideAlias=hex(alias),displayOverridePointer=hex(flagPtr),displayOverrideFlag=flag,displayObservations=displayObservations,rootForward315=forward,dispatchSlots=slots,oldPausedActionEqualityRequired=False,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stableMappings,receipts=receipts,limits=['Read intervals bound observation time, not exact tick instants; sequential136byte snapshots are not atomic.','Frame progression and58/rate/lastDelta do not by themselves bind incoming wall-versus-drain route arguments.','UI owner separately records unpause/p retirement/pause restoration; collector performs no input or state mutation.','No fixed sampling sleep, code execution in target, callback/hook/write or memory scan.']);(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stableMappings;print(json.dumps({k:v for k,v in result.items()if k not in['receipts','samples']},indent=2));print(json.dumps([{k:v for k,v in s.items()if k!='bytesHex'}for s in samples],indent=2))
