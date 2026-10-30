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
for r,n in[(0x2d272a8,32),(0x2d26940,0x1c)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));assert alias==B+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==B+0x4c00f50;root=q(read('root-cell',holder,8));assert root
hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);assert host and u(read('host-generation',host+0xc,4))==gen;assert u(read('host-cfg',host+0x50,4))==169;assert u(read('host-type',host+0x58,4))==0
fh=read('frame-handle',root+0x3a0,16);frame=q(fh);frameGeneration=u(fh,8);assert frame and u(read('frame-generation',frame+0xc,4))==frameGeneration;frameVptr=q(read('frame-vptr',frame,8));read('frame-config54-58',frame+0x54,8);read('frame-rate70-78',frame+0x70,16);read('frame-constants',B+0x4c01e80,24)
ch=read('context-handle',root+0x400,16);ctx=q(ch);assert ctx and u(read('context-generation',ctx+0xc,4))==u(ch,8);d74=read('context-d74',ctx+0xd74,1)[0];rawMode=u(read('root-raw-mode310',root+0x310,4));selection=u(read('outer-selection4dc1d08',B+0x4dc1d08,4));forward=read('root-forward315',root+0x315,1)[0];table=b'';sh=read('cast-host-skill-handle',host+0x170,16);sc=q(sh);assert u(read('cast-host-skill-generation',sc+12,4))==u(sh,8);slh=read('cast-slot3-handle',sc+0xc0+3*24,16);sl=q(slh);assert u(read('cast-slot3-generation',sl+12,4))==u(slh,8);cfh=read('cast-slot3-config-handle',sl+0xe0,16);cf=q(cfh);cfb=read('cast-current-config',cf,0xa0);assert u(cfb,12)==u(cfh,8);assert u(read('cast-current-config-id',q(cfb,0x88),4))==16930;ah=read('cast-current-action-handle',cf+0x28,16);act=q(ah);assert act;assert u(read('cast-current-action-header',act,0x30),12)==u(ah,8);read('cast-current-action-clock',act+0x100,0x50);mgr=q(read('manager-pointer',root+0x460,8));mb=read('manager-header',mgr,0xa0);assert u(mb,0x9c)==56;row=read('current-U1E9-manager-record51',q(mb,0x80)+51*32,32);control=q(row,8);controlGen=u(row,16);assert control==0x6ee8969900 and controlGen==13996;cb=b''.join(read('U1E9-action-'+str(o),control+o,min(256,0x250-o))for o in range(0,0x250,256));assert u(cb,12)==controlGen;oh=read('U1E9-template-owner',q(cb,0x18),24);assert u(oh,12)==u(cb,0x20);tb=read('U1E9-template-header',q(oh,16),0x70);assert u(tb,8)==2000 and u(tb,0x3c)==8 and struct.unpack_from('<Q',tb,16)[0]==0xf0959657869d414d;count=u(cb,0x170)&0x7fff;assert 2<=count<=4;ap=q(cb,0x174)if u(cb,0x170)>>30 else control+0x174;actors=read('U1E9-actors',ap,count*24);actorInfo=[]
for j in range(count):
 ar=q(actors,j*24);generation=u(actors,j*24+8);info=dict(index=j,pointer=hex(ar),generation=generation)
 if ar:
  h=read('U1E9-actor-'+str(j)+'-header',ar,0x60);info.update(generationValid=u(h,12)==generation,cfg=u(h,0x50),type=u(h,0x58),camp=u(h,0x5c))
  if u(h,12)==generation and j==1:
   ch=read('U1E9-target-controller-handle',ar+0x158,16);ctrl=q(ch);assert u(read('U1E9-target-controller-header',ctrl,0x60),12)==u(ch,8);info.update(controller=hex(ctrl),controllerGeneration=u(ch,8),controlState50=u(read('U1E9-target-controller-state50',ctrl+0x50,4)))
 actorInfo.append(info)
assert q(actors)==host and u(actors,8)==u(hh,8);num=u(cb,0x1ac);assert num==8;handles=read('U1E9-track-handles',q(cb,0x190),num*24);tracks=[]
for j in range(num):
 tr=q(handles,j*24);rh=read('U1E9-track-'+str(j),tr,0x80);assert u(rh,12)==u(handles,j*24+8);tid=u(rh,0x74);info=dict(index=j,trackId74=tid,active7b=rh[0x7b],eligible79=rh[0x79],finished7c=rh[0x7c],timeFields68_70=rh[0x68:0x74].hex())
 if tid==3:
  n=u(rh,0x18)&0x7fff;assert n==1;event=q(read('U1E9-forbid-event-pointer',q(rh,0x1c),8))if u(rh,0x18)>>30 else q(rh,0x1c);eb=read('U1E9-forbid-event',event,0x80);template=read('U1E9-forbid-template',q(eb,0x10),0xd0);assert u(template,0x90)==1 and template[0xa4]==1 and template[0xa7]==1 and template[0xc8]==1;vt=read('U1E9-forbid-vtable',q(eb),0x100);methods={}
  for off in[0x18,0xb0,0xc0]:
   fn=q(vt,off);assert read('U1E9-forbid-method-'+hex(off),fn,64)==data(fn-B,64);methods[hex(off)]=hex(fn-B)
  info.update(event=hex(event),eventGeneration=u(eb,12),template=hex(q(eb,0x10)),methods=methods)
 tracks.append(info)
bag=q(cb,0x1d0);bh=read('U1E9-parameter-bag-header',bag,0x60);bn=u(bh,0x10)&0x7fff;assert bn<=16;bp=q(bh,0x14)if u(bh,0x10)>>30 else bag+0x14
if bn:
 for off in range(0,bn*0x90,256):read('U1E9-parameter-rows-'+str(off),bp+off,min(256,bn*0x90-off))
extra=dict(action=hex(control),generation=controlGen,templateNameHash=hex(struct.unpack_from('<Q',tb,16)[0]),templateDuration2000=u(tb,8),actionDuration120=u(cb,0x120),current148=u(cb,0x148),delta108=u(cb,0x108),rate=list(struct.unpack_from('<qq',cb,0x110)),actors=actorInfo,tracks=tracks,bagCount=bn);slots={hex(r):hex(q(read('dispatch-'+hex(r),B+r,8)))for r in[0x4b6bd38,0x4b83bc8,0x4b83b18]};samples=[]
for i in range(a.samples):
 b=read(f'sample-{i:02d}-frame48-d0',frame+0x48,0x88,False);r=receipts[-1];at=lambda o:u(b,o-0x48);samples.append(dict(index=i,receiptName=r['name'],beforeUtc=r['beforeUtc'],afterUtc=r['afterUtc'],monotonicBeforeNs=r['monotonicBeforeNs'],monotonicAfterNs=r['monotonicAfterNs'],running48=bool(b[0]),pending4a=bool(b[2]),lastDelta4c=at(0x4c),input54=at(0x54),step58=at(0x58),completed5c=at(0x5c),received60=at(0x60),speed70_78=list(struct.unpack_from('<qq',b,0x70-0x48)),logical80=at(0x80),bc=at(0xbc),c0=at(0xc0),deferCD=bool(b[0xcd-0x48]),bytesHex=b.hex()))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stableMappings=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(schemaVersion=1,scope='Bounded paused outer route selection and installed slot/source evidence; no native calls/hooks/writes/UI.',pid=int(pid),bias=hex(B),root=hex(root),host=hex(host),hostGeneration=gen,frame=hex(frame),frameGeneration=frameGeneration,frameVptr=hex(frameVptr),context=hex(ctx),contextD74=d74,rawRootMode310=rawMode,outerSelection4dc1d08=selection,houYiControlEvidence=extra,currentAction=hex(act),currentActionGeneration=u(ah,8),rootForward315=forward,dispatchSlots=slots,oldPausedActionEqualityRequired=False,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stableMappings,receipts=receipts,limits=['Read intervals bound observation time, not exact tick instants; sequential136byte snapshots are not atomic.','Frame progression and58/rate/lastDelta do not by themselves bind incoming wall-versus-drain route arguments.','UI owner separately records unpause/p retirement/pause restoration; collector performs no input or state mutation.','No fixed sampling sleep, code execution in target, callback/hook/write or memory scan.']);(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stableMappings;print(json.dumps({k:v for k,v in result.items()if k not in['receipts','samples']},indent=2));print(json.dumps([{k:v for k,v in s.items()if k!='bytesHex'}for s in samples],indent=2))
