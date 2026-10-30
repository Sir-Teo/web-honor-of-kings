#!/usr/bin/env python3
"""Bounded passive FrameSynchr snapshots. UI/state changes belong to native owner."""
import argparse,datetime,hashlib,json,struct,subprocess,sys,time
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--samples',type=int,default=10);p.add_argument('--manager-capture',type=Path,required=True);a=p.parse_args();assert 2<=a.samples<=32;a.output.mkdir(parents=True,exist_ok=False)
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
for r,n in[(0x2ef5f24,0x54),(0x2eff2a4,0x60),(0x2d272a8,32)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));assert alias==B+0x4b83a58;holder=q(read('root-alias',alias,8));assert holder==B+0x4c00f50;root=q(read('root-cell',holder,8));assert root
hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);assert host and u(read('host-generation',host+0xc,4))==gen;assert u(read('host-cfg',host+0x50,4))==169;assert u(read('host-type',host+0x58,4))==0
fh=read('frame-handle',root+0x3a0,16);frame=q(fh);frameGeneration=u(fh,8);assert frame and u(read('frame-generation',frame+0xc,4))==frameGeneration;frameVptr=q(read('frame-vptr',frame,8));read('frame-config54-58',frame+0x54,8);read('frame-rate70-78',frame+0x70,16);read('frame-constants',B+0x4c01e80,24)
ch=read('context-handle',root+0x400,16);ctx=q(ch);assert ctx and u(read('context-generation',ctx+0xc,4))==u(ch,8);d74=read('context-d74',ctx+0xd74,1)[0];rawMode=u(read('root-raw-mode310',root+0x310,4));selection=u(read('outer-selection4dc1d08',B+0x4dc1d08,4));forward=read('root-forward315',root+0x315,1)[0];table=b'';sh=read('cast-host-skill-handle',host+0x170,16);sc=q(sh);assert u(read('cast-host-skill-generation',sc+12,4))==u(sh,8);slh=read('cast-slot3-handle',sc+0xc0+3*24,16);sl=q(slh);assert u(read('cast-slot3-generation',sl+12,4))==u(slh,8);cfh=read('cast-slot3-config-handle',sl+0xe0,16);cf=q(cfh);cfb=read('cast-current-config',cf,0xa0);assert u(cfb,12)==u(cfh,8);assert u(read('cast-current-config-id',q(cfb,0x88),4))==16930;ah=read('cast-current-action-handle',cf+0x28,16);act=q(ah);assert act;assert u(read('cast-current-action-header',act,0x30),12)==u(ah,8);read('cast-current-action-clock',act+0x100,0x50);execH=read('root-config48-context-handle',cf+0x48,16);rootCtx=q(execH);ctxHead=read('root-selected-context-header',rootCtx,0xd0);assert u(ctxHead,12)==u(execH,8);read('root-config64',cf+0x64,4);read('root-config-actual-virtualA8',q(cfb)+0xa8,8)
manager=q(read('manager-pointer',root+0x460,8));mh=read('manager-header',manager,0xa0);prior=json.loads(a.manager_capture.read_bytes());assert prior['stableUsedBytes']and prior['usedMappingsEqual']and prior['currentAction']==hex(act)and prior['currentActionGeneration']==u(ah,8);m=prior['houYiActionManagerEvidence'];roots=[x for x in m['actions']if x['pointer']==hex(act)];assert len(roots)==1;candidates=[x for x in m['actions']if x['nameHash']=='0xadc69bafbdff352d'and x['clock148']<=roots[0]['clock148']];assert len(candidates)==1;selected=candidates[0];currentCount=u(mh,0x9c);assert 0<currentCount<=256;managerRows=b''.join(read('manager-current-rows-'+str(o),q(mh,0x80)+o,min(256,currentCount*32-o))for o in range(0,currentCount*32,256));hits=[k for k in range(currentCount)if q(managerRows,k*32+8)==int(selected['pointer'],16)and u(managerRows,k*32+16)==selected['generation']];assert len(hits)==1;row=managerRows[hits[0]*32:(hits[0]+1)*32];child=q(row,8);childGen=u(row,16);cb=b''.join(read('child-full-'+str(o),child+o,min(256,0x250-o))for o in range(0,0x250,256));assert u(cb,12)==childGen;owner=q(cb,0x18);oh=read('child-template-owner',owner,24);assert u(oh,12)==u(cb,0x20);tp=q(oh,16);tb=read('child-template-header',tp,0x70);assert u(tb,8)==12500 and u(tb,0x3c)==24;num=u(cb,0x1ac);assert num==24;th=b''.join(read('child-track-handles-'+str(o),q(cb,0x190)+o,min(256,num*24-o))for o in range(0,num*24,256));tracks=[]
def physical(label,actor,generation):
 h=read(label+'-actor-header',actor,0x60);assert u(h,12)==generation;fields=read(label+'-actor248-278',actor+0x248,0x30);mode=u(fields);ix=0
 if mode:
  prop=q(fields,0x20);pb=read(label+'-transform-property',prop,0x58)
  if u(pb,0x50):ix=struct.unpack_from('<H',read(label+'-transform-index',q(pb,0x30),4),2)[0]
  hand=read(label+'-transform-handle',q(pb,0x10)+ix*24,16)
 else:hand=fields[8:24]
 t=q(hand);tg=u(hand,8);tf=read(label+'-physical-transform',t,0xa0);assert u(tf,12)==tg;point=read(label+'-physical-point',q(tf,0x60),16);return dict(actor=hex(actor),generation=generation,cfg=u(h,0x50),type=u(h,0x58),transform=hex(t),transformGeneration=tg,index=ix,pointHex=point.hex(),forwardHex=tf[0x90:0x9e].hex())
for j in range(num):
 tr=q(th,j*24);gen=u(th,j*24+8);rb=read('child-track-'+str(j),tr,0x80);assert u(rb,12)==gen;tid=u(rb,0x74);entry=dict(index=j,trackId74=tid,runtime=hex(tr),generation=gen,active7b=rb[0x7b],eligible79=rb[0x79],finished7c=rb[0x7c],resultFields68_78=rb[0x68:0x78].hex())
 if tid in[3,4,8,9,11,17]:
  count=u(rb,0x18)&0x7fff;entry['eventCount']=count
  if count:
   ev=q(read('track-'+str(tid)+'-event-pointer',q(rb,0x1c),8))if u(rb,0x18)>>30 else q(rb,0x1c);eb=read('track-'+str(tid)+'-event-header',ev,0x38);entry['event']=hex(ev);entry['eventGeneration']=u(eb,12);entry['template']=hex(q(eb,0x10));entry['eventVptr']=hex(q(eb))
   if tid==3:
    raw=b''.join(read('motion-event-'+str(o),ev+o,min(256,0x268-o))for o in range(0,0x268,256));template=b''.join(read('motion-template-'+str(o),q(eb,0x10)+o,min(256,0x180-o))for o in range(0,0x180,256));assert u(template,0xb0)==2 and u(template,0xcc)==2 and u(template,0xd8)==400000 and u(template,0xe0)==17500;comp=raw[0x38:];mc=q(comp,0x60);evt=read('motion-event-vtable',q(eb),0x100);methods={}
    for off in[0x18,0xa8,0xb0,0xb8,0xc0,0xc8,0xd0,0xd8,0xe0]:
     method=q(evt,off);methods[hex(off)]=hex(method-B);assert read('motion-event-method-'+hex(off),method,64)==data(method-B,64)
    detail=dict(component=hex(ev+0x38),target=hex(q(comp,0x20)),targetGeneration=u(comp,0x28),context=hex(mc),destination48Hex=comp[0x48:0x56].hex(),storedDirectionE8Hex=comp[0xe8:0xf6].hex(),field108=u(comp,0x108),previous228=u(comp,0x228),effective1ec=u(comp,0x1ec),completion1e5=comp[0x1e5],template133=template[0x133],actualMethods=methods,currentHostPhysical=physical('current-host',host,u(hh,8)))
    if mc:
     read('motion-selected-context-header',mc,0x20);src=read('motion-context-source130',mc+0x130,16);detail.update(source=hex(q(src)),sourceGeneration=u(src,8))
     if q(src):detail['sourcePhysical']=physical('motion-source',q(src),u(src,8))
    if q(comp,0x20):detail['targetPhysical']=physical('motion-target',q(comp,0x20),u(comp,0x28))
    entry['motion']=detail
 tracks.append(entry)
read('current-level-d72',ctx+0xd72,1);extra=dict(rootAction=hex(act),rootContext=hex(rootCtx),rootContextC8=u(ctxHead,0xc8),child=hex(child),childGeneration=childGen,childClock148=u(cb,0x148),childDelta108=u(cb,0x108),childRate=list(struct.unpack_from('<qq',cb,0x110)),template=hex(tp),templateNameHash=hex(struct.unpack_from('<Q',tb,16)[0]),tracks=tracks);slots={hex(r):hex(q(read('dispatch-'+hex(r),B+r,8)))for r in[0x4b6bd38,0x4b83bc8,0x4b83b18]};samples=[]
for i in range(a.samples):
 b=read(f'sample-{i:02d}-frame48-d0',frame+0x48,0x88,False);r=receipts[-1];at=lambda o:u(b,o-0x48);samples.append(dict(index=i,receiptName=r['name'],beforeUtc=r['beforeUtc'],afterUtc=r['afterUtc'],monotonicBeforeNs=r['monotonicBeforeNs'],monotonicAfterNs=r['monotonicAfterNs'],running48=bool(b[0]),pending4a=bool(b[2]),lastDelta4c=at(0x4c),input54=at(0x54),step58=at(0x58),completed5c=at(0x5c),received60=at(0x60),speed70_78=list(struct.unpack_from('<qq',b,0x70-0x48)),logical80=at(0x80),bc=at(0xbc),c0=at(0xc0),deferCD=bool(b[0xcd-0x48]),bytesHex=b.hex()))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stableMappings=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(schemaVersion=1,scope='Bounded paused outer route selection and installed slot/source evidence; no native calls/hooks/writes/UI.',pid=int(pid),bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),frame=hex(frame),frameGeneration=frameGeneration,frameVptr=hex(frameVptr),context=hex(ctx),contextD74=d74,rawRootMode310=rawMode,outerSelection4dc1d08=selection,houYiFlightEvidence=extra,currentAction=hex(act),currentActionGeneration=u(ah,8),rootForward315=forward,dispatchSlots=slots,oldPausedActionEqualityRequired=False,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stableMappings,receipts=receipts,limits=['Read intervals bound observation time, not exact tick instants; sequential136byte snapshots are not atomic.','Frame progression and58/rate/lastDelta do not by themselves bind incoming wall-versus-drain route arguments.','UI owner separately records unpause/p retirement/pause restoration; collector performs no input or state mutation.','No fixed sampling sleep, code execution in target, callback/hook/write or memory scan.']);(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stableMappings;print(json.dumps({k:v for k,v in result.items()if k not in['receipts','samples']},indent=2));print(json.dumps([{k:v for k,v in s.items()if k!='bytesHex'}for s in samples],indent=2))
