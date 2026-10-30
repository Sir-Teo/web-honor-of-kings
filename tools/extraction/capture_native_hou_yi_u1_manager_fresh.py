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
for r,n in[(0x2d26670,32),(0x3502cb8,80),(0x2d2514c,12)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));assert alias==B+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==B+0x4c00f50;root=q(read('root-cell',holder,8));assert root
hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);assert host and u(read('host-generation',host+0xc,4))==gen;assert u(read('host-cfg',host+0x50,4))==169;assert u(read('host-type',host+0x58,4))==0
fh=read('frame-handle',root+0x3a0,16);frame=q(fh);frameGeneration=u(fh,8);assert frame and u(read('frame-generation',frame+0xc,4))==frameGeneration;frameVptr=q(read('frame-vptr',frame,8));read('frame-config54-58',frame+0x54,8);read('frame-rate70-78',frame+0x70,16);read('frame-constants',B+0x4c01e80,24)
ch=read('context-handle',root+0x400,16);ctx=q(ch);assert ctx and u(read('context-generation',ctx+0xc,4))==u(ch,8);d74=read('context-d74',ctx+0xd74,1)[0];rawMode=u(read('root-raw-mode310',root+0x310,4));selection=u(read('outer-selection4dc1d08',B+0x4dc1d08,4));forward=read('root-forward315',root+0x315,1)[0];table=b'';sh=read('cast-host-skill-handle',host+0x170,16);sc=q(sh);assert u(read('cast-host-skill-generation',sc+12,4))==u(sh,8);slh=read('cast-slot3-handle',sc+0xc0+3*24,16);sl=q(slh);assert u(read('cast-slot3-generation',sl+12,4))==u(slh,8);cfh=read('cast-slot3-config-handle',sl+0xe0,16);cf=q(cfh);cfb=read('cast-current-config',cf,0xa0);assert u(cfb,12)==u(cfh,8);assert u(read('cast-current-config-id',q(cfb,0x88),4))==16930;ah=read('cast-current-action-handle',cf+0x28,16);act=q(ah);assert act;assert u(read('cast-current-action-header',act,0x30),12)==u(ah,8);read('cast-current-action-clock',act+0x100,0x50);manager=q(read('action-manager-pointer',root+0x460,8));mb=read('action-manager-header',manager,0xa0);num=u(mb,0x9c);assert 0<num<=256;rowptr=q(mb,0x80);rows=b''.join(read('action-manager-rows-'+str(o),rowptr+o,min(256,num*32-o))for o in range(0,num*32,256));actions=[]
for j in range(num):
 ptr=q(rows,j*32+8);generation=u(rows,j*32+16)
 if not ptr:continue
 ahb=read('action-'+str(j)+'-header',ptr,0x30)
 if u(ahb,12)!=generation:continue
 owner=q(ahb,0x18);ob=read('action-'+str(j)+'-owner',owner,24);assert u(ob,12)==u(ahb,0x20);tp=q(ob,16);tb=read('action-'+str(j)+'-template-header',tp,0x40);duration=u(tb,8);tracks=u(tb,0x3c);entry=dict(index=j,pointer=hex(ptr),generation=generation,template=hex(tp),nameHash=hex(struct.unpack_from('<Q',tb,16)[0]),duration=duration,trackCount=tracks)
 if(duration,tracks)in[(1200,20),(12500,24)]:
  b=b''.join(read('selected-action-'+str(j)+'-'+str(o),ptr+o,min(256,0x250-o))for o in range(0,0x250,256));n=u(b,0x170)&0x7fff;assert n<=16;ap=q(b,0x174)if u(b,0x170)>>30 else ptr+0x174;actors=b''.join(read('selected-action-'+str(j)+'-actors-'+str(o),ap+o,min(256,n*24-o))for o in range(0,n*24,256));entry.update(clock148=u(b,0x148),delta108=u(b,0x108),rate=list(struct.unpack_from('<qq',b,0x110)),actors=[dict(pointer=hex(q(actors,k*24)),generation=u(actors,k*24+8))for k in range(n)],trackArray=hex(q(b,0x190)),runtimeTrackCount=u(b,0x1ac))
 actions.append(entry)
extra=dict(manager=hex(manager),count=num,actions=actions);slots={hex(r):hex(q(read('dispatch-'+hex(r),B+r,8)))for r in[0x4b6bd38,0x4b83bc8,0x4b83b18]};samples=[]
for i in range(a.samples):
 b=read(f'sample-{i:02d}-frame48-d0',frame+0x48,0x88,False);r=receipts[-1];at=lambda o:u(b,o-0x48);samples.append(dict(index=i,receiptName=r['name'],beforeUtc=r['beforeUtc'],afterUtc=r['afterUtc'],monotonicBeforeNs=r['monotonicBeforeNs'],monotonicAfterNs=r['monotonicAfterNs'],running48=bool(b[0]),pending4a=bool(b[2]),lastDelta4c=at(0x4c),input54=at(0x54),step58=at(0x58),completed5c=at(0x5c),received60=at(0x60),speed70_78=list(struct.unpack_from('<qq',b,0x70-0x48)),logical80=at(0x80),bc=at(0xbc),c0=at(0xc0),deferCD=bool(b[0xcd-0x48]),bytesHex=b.hex()))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stableMappings=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(schemaVersion=1,scope='Bounded paused outer route selection and installed slot/source evidence; no native calls/hooks/writes/UI.',pid=int(pid),bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),frame=hex(frame),frameGeneration=frameGeneration,frameVptr=hex(frameVptr),context=hex(ctx),contextD74=d74,rawRootMode310=rawMode,outerSelection4dc1d08=selection,houYiActionManagerEvidence=extra,currentAction=hex(act),currentActionGeneration=u(ah,8),rootForward315=forward,dispatchSlots=slots,oldPausedActionEqualityRequired=False,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stableMappings,receipts=receipts,limits=['Read intervals bound observation time, not exact tick instants; sequential136byte snapshots are not atomic.','Frame progression and58/rate/lastDelta do not by themselves bind incoming wall-versus-drain route arguments.','UI owner separately records unpause/p retirement/pause restoration; collector performs no input or state mutation.','No fixed sampling sleep, code execution in target, callback/hook/write or memory scan.']);(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stableMappings;print(json.dumps({k:v for k,v in result.items()if k not in['receipts','samples']},indent=2));print(json.dumps([{k:v for k,v in s.items()if k!='bytesHex'}for s in samples],indent=2))
