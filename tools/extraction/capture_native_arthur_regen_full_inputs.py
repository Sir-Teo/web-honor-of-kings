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
for r,n in[(0x35a5dd0,8),(0x2fc1d40,0x34),(0x2fd0a28,0xbc),(0x2fcbebc,0x9c)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));assert alias==B+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==B+0x4c00f50;root=q(read('root-cell',holder,8));assert root
hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);assert host and u(read('host-generation',host+0xc,4))==gen;assert u(read('host-cfg',host+0x50,4))==166;assert u(read('host-type',host+0x58,4))==0
fh=read('frame-handle',root+0x3a0,16);frame=q(fh);frameGeneration=u(fh,8);assert frame and u(read('frame-generation',frame+0xc,4))==frameGeneration;frameVptr=q(read('frame-vptr',frame,8));read('frame-config54-58',frame+0x54,8);read('frame-rate70-78',frame+0x70,16);read('frame-constants',B+0x4c01e80,24)
ch=read('context-handle',root+0x400,16);ctx=q(ch);assert ctx and u(read('context-generation',ctx+0xc,4))==u(ch,8);d74=read('context-d74',ctx+0xd74,1)[0];rawMode=u(read('root-raw-mode310',root+0x310,4));selection=u(read('outer-selection4dc1d08',B+0x4dc1d08,4));forward=read('root-forward315',root+0x315,1)[0];table=b'';sh=read('cast-host-skill-handle',host+0x170,16);sc=q(sh);assert u(read('cast-host-skill-generation',sc+12,4))==u(sh,8);slh=read('cast-slot3-handle',sc+0xc0+3*24,16);sl=q(slh);assert u(read('cast-slot3-generation',sl+12,4))==u(slh,8);cfh=read('cast-slot3-config-handle',sl+0xe0,16);cf=q(cfh);cfb=read('cast-current-config',cf,0xa0);assert u(cfb,12)==u(cfh,8);assert u(read('cast-current-config-id',q(cfb,0x88),4))==16630;ah=read('cast-current-action-handle',cf+0x28,16);act=q(ah);assert act;assert u(read('cast-current-action-header',act,0x30),12)==u(ah,8);read('cast-current-action-clock',act+0x100,0x50);ctrlh=read('actor-controller-handle',host+0x158,16);ctrl=q(ctrlh);ct=read('controller-header',ctrl,0x60);assert u(ct,12)==u(ctrlh,8);cv=q(ct);cg=q(read('controller-virtual1d8',cv+0x1d8,8));assert read('controller-current-getter-code',cg,16)==data(cg-B,16);mh=read('default-mode-handle',ctrl+0x418,16);mode=q(mh);origin=dict(controller=hex(ctrl),getter=hex(cg-B),mode=hex(mode),modeGeneration=u(mh,8));fn=q(read('slot-origin-GOT4aead80',B+0x4aead80,8));assert fn==B+0x2fc1d40
if mode:
 mb=read('default-mode-header',mode,0x30);origin['modeGenerationValid']=u(mb,12)==u(mh,8)
 if origin['modeGenerationValid']:
  oh=read('default-mode-slot3-actor',mode+0xb0,24);op=q(oh);origin['slot3ActorPointer']=hex(op);origin['slot3ActorGeneration']=u(oh,8)
  if op:origin['slot3ActorGenerationValid']=u(read('slot3-origin-actor-header',op,0x60),12)==u(oh,8)
wh=read('value-wrapper-handle',host+0x188,16);wp=q(wh);wb=read('value-wrapper-first100',wp,0x100);assert u(wb,12)==u(wh,8);vt=q(wb);vb=read('value-wrapper-vtable80-110',vt+0x80,0x98);methods={}
for off in[0x80,0x88,0x90,0xf8,0x100,0x108,0x110]:
 fn=q(vb,off-0x80);methods[hex(off)]=hex(fn-B);assert read('wrapper-method-'+hex(off),fn,32)==data(fn-B,32)
ph=read('property16-handle',wp+0x420,16);prop=q(ph);pb=read('property16-first100',prop,0x100)+read('property16-last48',prop+0x100,0x48);assert u(pb,12)==u(ph,8)and u(pb,0x84)==16 and q(pb,0xa0)==wp and u(pb,0xa8)==u(wh,8);provider=q(pb,0xb8);pr=read('property16-provider',provider,0x70);pvt=q(pr);pc=q(read('property16-provider-virtual10',pvt+0x10,8));assert read('property16-provider-call-code',pc,64)==data(pc-B,64);callback=q(pr,0x20);assert read('property16-callback-code',callback,128)==data(callback-B,128)
regen=dict(wrapper=hex(wp),wrapperGeneration=u(wh,8),wrapperVtable=hex(vt),methods=methods,clockB0=u(wb,0xb0),property16=hex(prop),propertyGeneration=u(ph,8),provider=hex(provider),providerActive68=pr[0x68],providerVirtual10=hex(pc-B),callback=hex(callback-B),rawWords={hex(o):hex(u(pb,o))for o in[0x48,0x64,0x8c]},levelOwner78=hex(q(wb,0x78)))
controllerF0=q(read('controller-virtualF0',cv+0xf0,8));assert read('controller-virtualF0-code',controllerF0,0x80)==data(controllerF0-B,0x80);origin['controllerF0']=hex(controllerF0-B)
read('value-wrapper100-200',wp+0x100,0x100);read('value-wrapper200-300',wp+0x200,0x100);read('value-modifier-header',wp+0xae8,0x20);lh=read('value-level-handle',wp+0x78,16);lp=q(lh);lb=read('value-level-header',lp,0x30);assert u(lb,12)==u(lh,8);regen['levelGeneration']=u(lh,8)
cmptr=q(pb,0xd0);cmb=read('property16-conversion-map',cmptr,0x30);cmcount=u(cmb,0x1c);assert cmcount<=8;regen['conversionCount']=cmcount
if cmcount:read('property16-conversion-entries',q(cmb),cmcount*8)
for r,n in[(0x2fcf204,0x5c),(0x2fcefb0,0x64),(0x2fcf014,0x168),(0x3877144,0x28)]:
 for o in range(0,n,256):assert read('regen-extra-source-'+hex(r+o),B+r+o,min(256,n-o))==data(r+o,min(256,n-o))
for r in[0x4aebb08,0x4ac4b48,0x4ac4b58]:read('regen-slot-'+hex(r),B+r,8)
extra=dict(origin=origin,regen=regen);slots={hex(r):hex(q(read('dispatch-'+hex(r),B+r,8)))for r in[0x4b6bd38,0x4b83bc8,0x4b83b18]};samples=[]
for i in range(a.samples):
 b=read(f'sample-{i:02d}-frame48-d0',frame+0x48,0x88,False);r=receipts[-1];at=lambda o:u(b,o-0x48);samples.append(dict(index=i,receiptName=r['name'],beforeUtc=r['beforeUtc'],afterUtc=r['afterUtc'],monotonicBeforeNs=r['monotonicBeforeNs'],monotonicAfterNs=r['monotonicAfterNs'],running48=bool(b[0]),pending4a=bool(b[2]),lastDelta4c=at(0x4c),input54=at(0x54),step58=at(0x58),completed5c=at(0x5c),received60=at(0x60),speed70_78=list(struct.unpack_from('<qq',b,0x70-0x48)),logical80=at(0x80),bc=at(0xbc),c0=at(0xc0),deferCD=bool(b[0xcd-0x48]),bytesHex=b.hex()))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stableMappings=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(schemaVersion=1,scope='Bounded paused outer route selection and installed slot/source evidence; no native calls/hooks/writes/UI.',pid=int(pid),bias=hex(B),root=hex(root),host=hex(host),hostGeneration=gen,frame=hex(frame),frameGeneration=frameGeneration,frameVptr=hex(frameVptr),context=hex(ctx),contextD74=d74,rawRootMode310=rawMode,outerSelection4dc1d08=selection,originAndRegenEvidence=extra,currentAction=hex(act),currentActionGeneration=u(ah,8),rootForward315=forward,dispatchSlots=slots,oldPausedActionEqualityRequired=False,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stableMappings,receipts=receipts,limits=['Read intervals bound observation time, not exact tick instants; sequential136byte snapshots are not atomic.','Frame progression and58/rate/lastDelta do not by themselves bind incoming wall-versus-drain route arguments.','UI owner separately records unpause/p retirement/pause restoration; collector performs no input or state mutation.','No fixed sampling sleep, code execution in target, callback/hook/write or memory scan.']);(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stableMappings;print(json.dumps({k:v for k,v in result.items()if k not in['receipts','samples']},indent=2));print(json.dumps([{k:v for k,v in s.items()if k!='bytesHex'}for s in samples],indent=2))
