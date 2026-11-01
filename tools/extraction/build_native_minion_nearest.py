#!/usr/bin/env python3
"""Recover ordinary nearest fallback kernel and priority enum source facts."""
from pathlib import Path
import hashlib,json,sys,struct,itertools
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import ELF
from native_minion_nearest_fixture import fixture,CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
fixtures=[]
for radius in [7000,8500]:
 for kind in [0,1,2]:
  for axis in ['x','z']:
   for sign in [-1,1]:
    for step in [-1,0,1]:
     c=dict(id=10,actorType=kind,dx=sign*(radius+step)if axis=='x'else 0,dz=sign*(radius+step)if axis=='z'else 0)
     f=fixture(radius,[c]);assert f['selected']==(10 if step<0 else 0);fixtures.append(f)
  for extra in [0,1]:
   c=dict(id=10,actorType=kind,dx=radius*3//5,dz=radius*4//5+extra,y=23456)
   f=fixture(radius,[c]);assert f['selected']==0;fixtures.append(f)
 for key,value in [('camp',1),('attackable',False),('receiver',False)]:
  f=fixture(radius,[dict(id=10,dx=1000,**{key:value})]);assert f['selected']==0;fixtures.append(f)
 for special in [dict(id=31),dict(id=10,actorType=1,monsterType=2,soldierType=3),dict(id=10,actorType=4,callActorVisible=False)]:
  f=fixture(radius,[dict(dx=1000,**special)]);assert f['selected']==0;fixtures.append(f)
 for c in [dict(id=10,actorType=1,monsterType=2,soldierType=25),dict(id=10,actorType=4,callActorVisible=True),dict(id=10,y=23456)]:
  f=fixture(radius,[dict(dx=0,**c)]);assert f['selected']==10;fixtures.append(f)
 f=fixture(radius,[dict(id=10,dx=1),dict(id=11,dx=2)],abandon=10);assert f['selected']==11;fixtures.append(f)
 for order in itertools.permutations([dict(id=10,dx=3000),dict(id=11,dx=2000),dict(id=12,dz=2000)]):
  f=fixture(radius,list(order));assert f['selected']==next(c['id']for c in order if c['id']!=10);fixtures.append(f)
assert len(fixtures)==116,len(fixtures)
code=[]
for a,n in CODE+[(0x2d16d14,0xc8),(0x2d16bfc,0x50),(0x3e8bf3c,0x3c),(0x2e0f850,0x3c),(0x2e0f8a0,0x10),(0x2e0f41c,0x84)]:
 b=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
organ=read(0x10e5cd1,21);assert organ==b'TargetPriority_Organ\0'
# Verify the actual registration block couples map key2 to this name. Calls
# allocate/find the enum row and assign strings; their implementation is not replayed.
from native_jungle_bt_sequence_fixture import machine
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
u,W,Q,I=machine();descriptor,entry,stack,stub=[0x18000000+i*4096 for i in range(4)]
for a in [descriptor,entry,stack,stub]:W(a,bytes(4096))
W(0x3e8bf3c,read(0x3e8bf3c,0x3c));W(0x202aae0,bytes.fromhex('c0035fd6'));Q(0x4beda28,stub);W(stub,bytes.fromhex('c0035fd6'));W(0x10e5cd1,organ);calls=[]
def hook(c,a,n,_):
 if a==stub:
  ptr=c.reg_read(UC_ARM64_REG_X1);calls.append(dict(kind='row',value=struct.unpack('<I',u.mem_read(ptr,4))[0]));c.reg_write(UC_ARM64_REG_X0,entry)
 if a==0x202aae0:
  addr=c.reg_read(UC_ARM64_REG_X1);length=c.reg_read(UC_ARM64_REG_W2);calls.append(dict(kind='string',rva=hex(addr),length=length))
u.hook_add(UC_HOOK_CODE,hook)
for r,v in [(UC_ARM64_REG_X19,descriptor),(UC_ARM64_REG_X20,0x4bed000),(UC_ARM64_REG_SP,stack+0xf00)]:u.reg_write(r,v)
u.emu_start(0x3e8bf3c,0x3e8bf78,count=64)
assert calls==[dict(kind='row',value=2),dict(kind='string',rva='0x1050002',length=29),dict(kind='string',rva='0x10e5cd1',length=20)]
paths=['native-minion-behavior/profile.json','native-combat/actor-collision-config.json','native-combat/basic-attack-destination.json']
p=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Complete ordinary nearest-selector initializer/callback/copier and original same-cell subtraction under prepared eligibility. Selected enum registration block separately replayed; no live app invocation.',
 dependencies=[dict(url='/reference/'+s,sha256=sha((ROOT/'public/reference'/s).read_bytes()))for s in paths],code=code,fixtures=fixtures,
 priorityEnum=dict(name='TargetPriority_Organ',value=2,nameRva='0x10e5cd1',nameBytesHex=organ.hex(),registrationCalls=calls,stubs=['Enum row lookup returns a prepared entry','String assignment calls record pointer/length only']),
 priorityDispatch=dict(rva='0x10f9b54',fileBytesHex=read(0x10f9b54,4).hex(),initializedBytesObserved=False,xorEBInterpretationHex=bytes(b^0xeb for b in read(0x10f9b54,4)).hex(),xorInterpretationAuthority='Analyst inference only; not used in any fixture or runtime policy'),
 contract=dict(distance='Unsigned64 nearest distance comparison with strict less-than best408, initialized to signed32 radius squared. Same-cell signed32 XZ subtraction, no target proxy radius; equal radius excluded and equal-distance candidate preserves earlier selection.',
 normal='Whole2e0e0dc initializer sets source handle, radius22c, excluded actorID244, allowed jungle soldier subtype400=25 and best squared408. Whole2e0ddf4 callback rejects source ID, matching camp, abandoned ID, unsupported attackability, jungle subtype mismatch and hidden call actors before ranking/receiver/store.',
 stubs=['Profiling no-op','Source camp-relation provider returns no override table','Shared target-attackability producer returns a declared bool','Source controller virtual200 receiver returns a declared bool','Actor position producers return prepared same-cell points'],sourceOwner='Prepared ordinary monster ActorType1/subtype1, valid current generation handles and no side-effecting candidate mutation.',
 game='23 normal lane keys use raw source iSightR as an explicit neutral browser sight input with the native nearest fallback arithmetic. Source effective sight installation, primary current-line selection, retention/reselection cadence and native enumeration remain separate.'),
 limits=['Siege numeric priority2 is bound, but its initialized four-byte category jump table is not observed. Do not use inferred XOR bytes as authenticated native runtime data.','Current Android emulator is unavailable; no app/emulator restart, target call or target write was performed to obtain jump data.','The original offline4e00608 probe with retained descriptor returns0xffffffff and leaves the jump encrypted; this does not rule out other loader/descriptor states.','Source effective sight modifiers/factory and current class/controller/tree selection remain unjoined; configured raw sight is a browser input policy.','Ordinary callback is the authored normal-tree fallback query, not the full primary current-line query or a complete BT scheduler.','Game candidate order is its stable unit order, with current enemy/liveness/structure-protection filters and no modeled neutral subtype25/summoned-actor category. No full native eligibility or current geometry claim.'])
out=ROOT/'public/reference/native-minion-behavior/nearest.json';data=(json.dumps(p,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),fixtures=len(fixtures),organPriority=2,written=int(changed))))
