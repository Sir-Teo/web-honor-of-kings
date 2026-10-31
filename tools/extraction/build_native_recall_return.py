#!/usr/bin/env python3
"""Retain Recall MoveCity's synchronous Enter route, without a live cast."""
import hashlib,json,struct,sys
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('MoveCity constructor',0x2e62ca0,0x68),('MoveCity Enter',0x2e6230c,0x124),
 ('MoveCity Leave',0x2e6243c,0x80),('MoveCity Update wrapper',0x2e624c8,0x48),
 ('MoveCity return worker',0x2e6253c,0x548),('Actor position and direction commit route',0x38781b0,0x84),
 ('component immediate position and direction dispatch',0x389b900,0x1a0)]
links={0x4a04ee0:0x2e62ca0,0x47569e0+0xb0:0x2e62430,0x4adbc50:0x2e6230c,
 0x4adbc90:0x2e6253c,0x4b4ff70:0x38781b0,0x4b525d8:0x389b900,
 0x4b2a750:0x358e244,0x4b2a760:0x358e2b0}
assert all(rel[k]==v for k,v in links.items())
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
def write(a,b):
 for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
  if p not in pages:u.mem_map(p,4096);pages.add(p)
 u.mem_write(a,b)
def q(a,v):write(a,struct.pack('<Q',v))
def w(a,v):write(a,struct.pack('<I',v))
event,template,context,actor,handle=range(0x200000,0x205000,0x1000)
for a in [event,template,context,actor,handle,0x300000]:write(a,bytes(0x1000))
write(0x2e6230c,data(0x2e6230c,0x124));write(0x400000,bytes(0x1000))
for index,slot in enumerate([0x4a4e9c8,0x4ad03f0,0x4adbc90,0x4ab5270]):
 q(slot,0x400000+index*4)
q(event+0x10,template);q(context,0x205000);q(handle,actor);w(handle+8,17)
w(actor+0xc,17);w(actor+8,1)
observed=[]
def hook(uc,pc,size,user):
 if not 0x400000<=pc<0x400010:return
 index=(pc-0x400000)//4
 if index==1:
  assert uc.reg_read(UC_ARM64_REG_W1)==0
  uc.reg_write(UC_ARM64_REG_X0,handle)
 if index==2:
  observed.append(dict(cachedActor=hex(struct.unpack('<Q',bytes(uc.mem_read(event+0x38,8)))[0]),
   cachedGeneration=struct.unpack('<I',bytes(uc.mem_read(event+0x40,4)))[0],
   activeByte=uc.mem_read(event+0x50,1)[0],contextArgument=hex(uc.reg_read(UC_ARM64_REG_X1))))
 uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
u.hook_add(UC_HOOK_CODE,hook)
u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.reg_write(UC_ARM64_REG_X0,event)
u.reg_write(UC_ARM64_REG_X1,context);u.reg_write(UC_ARM64_REG_X30,0x400100)
u.emu_start(0x2e6230c,0x400100,count=300)
assert observed==[dict(cachedActor=hex(actor),cachedGeneration=17,activeByte=1,contextArgument=hex(context))]
proof=dict(schemaVersion=1,authority='Retained native instructions and one original MoveCity Enter host fixture; no live Recall or native target invocation.',
 source=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),
 dependencies=[dict(path='public/reference/native-combat/recall-source.json',sha256=sha((ROOT/'public/reference/native-combat/recall-source.json').read_bytes()))],
 pointerFixups={hex(k):hex(v) for k,v in links.items()},
 code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l)) for n,a,l in regions],
 fixture=dict(kind='original Enter with admitted literal self0, valid target and neutral logger',
  stubbed=['logger','target handle lookup','return worker (call observed only)','inherited duration Enter'],returnWorkerCalls=observed),
 contract=dict(enter='Enter caches the self actor handle and generation, sets active byte, then synchronously calls the return worker.',
  returnRoute='2e6253c prepares a destination and passes position/direction to38781b0 through4b4ff70. The component389b900 dispatches position virtual138 and direction virtual148 in that same call.',
  timeline='The packaged MoveCity segment starts at7000ms and lasts200ms. Its position commit belongs to Enter; this is not a200ms interpolation.',
  remaining='Leave removes actor-control state8 unless the worker recorded a rejected return. Internal destination, admission predicates and downstream virtual consumers are separate boundaries.'),
 limits=['Enter fixture observes the worker call, not worker destination execution.','Source timeline uses Action time; map speed branch and scheduler determine wall time.','No binding of native spawn/destination coordinates to the browser spawn.','No live cast acceptance, slot teardown, shield/damage or animation observation.'],
 generator=dict(path='tools/extraction/build_native_recall_return.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/recall-return.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
