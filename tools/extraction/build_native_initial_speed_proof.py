#!/usr/bin/env python3
"""Retain bounded passive initial movement callback evidence; never invokes target."""
import argparse,hashlib,json,struct
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));p.add_argument('--output',type=Path,default=Path('public/reference/native-combat/initial-movement-speed.json'));a=p.parse_args();d=a.reference/'android-runtime';bias=0x72faec6000;md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);sha=lambda x:hashlib.sha256(x).hexdigest()
def read(name):
 f=d/(name+'.bin');r=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert j['sha256']==sha(r)and j['length']==len(r);return r,j
ranges=[]
for name,lo,hi in [
 ('movement-ActorRoot-complete-component-region',0x3876ae8,0x3876bf0),
 ('movement-HeroControler-start-body',0x35a40dc,0x35a4114),
 ('movement-MonsterControler-stage80-body',0x359e81c,0x359e85c),
 ('movement-base-controler-init-body',0x35860c0,0x358633c),
 ('ActorPropertyBindById-body',0x2fcc010,0x2fcc094),
 ('movement-actor-control-speed-hook-body',0x3596070,0x3596264),
 ('movement-player-code',0x38025f4,0x3802614),
 ('movement-ActorUpdateFunction-update-body',0x2d71268,0x2d71294),
 ('movement-ActorRoot-complete-component-region',0x387ff2c,0x387ff90),
 ('movement-register-actor-update-body',0x25e3bd4,0x25e3c50),
]:
 r,j=read(name);base=int(j['address'],16)-bias;assert base<=lo<hi<=base+len(r),(name,hex(base),hex(lo),hex(hi));b=r[lo-base:hi-base];ranges.append({'name':name,'rva':hex(lo),'length':len(b),'sha256':sha(b),'receipt':j,'sliceOffset':lo-base,'instructions':[{'rva':hex(i.address),'bytes':i.bytes.hex(),'operation':i.mnemonic+' '+i.op_str}for i in md.disasm(b,lo)]})
data=[]
for name in ['movement-base-controler-start-slot','movement-HeroControler-vtable','movement-MonsterControler-vtable','movement-native-min-speed-pointer','movement-native-min-speed-value','movement-ActorRoot-stage80-vfunc','movement-actor-control-speed-hook-slot','movement-ActorUpdateFunction-vtable','movement-CActorManager-vtable']:
 r,j=read(name);data.append({'name':name,'receipt':j,'hex':r.hex()})
r,j=read('movement-actor-control-property-callback-array');off=0xf0;b=r[off:off+16];assert struct.unpack('<QQ',b)==(bias+0x35962ac,0);data.append({'name':'exact-member-pointer-pair49ef030','receipt':j,'sliceOffset':off,'hex':b.hex(),'qualification':'Slice is a member-function pair; surrounding tuples are not assigned property IDs.'})
r,j=read('movement-native-min-speed-value');assert struct.unpack('<i',r)[0]==1200
out={'schemaVersion':1,'authority':'Bounded existing-process read receipts and packaged native code; no calls, writes or gameplay entered','codeVersion':'12.1.1.6','loadBias':hex(bias),'ranges':ranges,'data':data,
 'initialNotification':{'rootStage':'ActorRoot virtual80→3876ae8 validates controler handle+158 and calls its virtual80 at3876be8.','hero':'HeroControler vtable48af800 virtual80→35a40dc calls slot4b2a0c0.','monster':'MonsterControler vtable48ae810 virtual80→359e81c calls same slot.','common':'4b2a0c0→35860c0 constructs delegate from exact member pair49ef030 and this controler; binds property15 through4aeb650→2fcc010.','immediate':'Generic binder2fcc010 appends delegate to property+104 then invokes it with propertyId immediately at2fcc080.','refresh':'49ef030→35962ac→slot4b2ad20→3596070 reads ActorRoot valuewrapper+188 virtualF0 (property15), selects max(value,1200), passes unchanged into movement base setter4b4a768→38025f4 onActorRoot+140.','minimum':{'value':1200,'rva':'0x4c023fc','pointerSlot':'0x4b30228','comparison':'signed comparison; select floor only if property15<1200'},'encoding':'Setter38025f4 stores incoming integer ROR19 atPlayerMovement+c0; no scale applied.','controllerMirror':'Refresh also writes chosen integer intoActorRoot+2f0 controller+c8 child+68 when valid.'},
 'additionalClockEdge':{'class':'ActorUpdateFunction','constructor':'2d71120→vtable4747498','callback':'virtual68→2d71268 validates ActorRoot handle+18 and tailcallsActorRoot virtual90 with incoming integerw1 unchanged.','limits':['The owner-handle installation and scheduler that invoke this function remain unbound.','Root registration387ff2c uses root4d8+28 dispatcher25e3bd4 keyed byActorType, but its selected callback map population remains unbound.']},
 'limits':['This proves the ordinary HeroControler/MonsterControler lifecycle callback path and immediate speed transfer when those component handles are installed; concrete active-mode component factory installation remains separate.','Actual GameCore root is null at retained legal-screen capture; no active battle instance or native callback execution is claimed.','ValueProperty can include modifiers and dynamic calculator policy; the callback reads effective property15, not an unconditional raw HeroCfg value.','Native displacement and Unity/render position conversion are separate evidence.','Static negative xref results are not absence proof because portions of live text are rewritten.']}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,indent=2)+'\n');print(a.output)
