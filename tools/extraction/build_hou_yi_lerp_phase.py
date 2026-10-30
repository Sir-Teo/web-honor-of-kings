#!/usr/bin/env python3
"""Bounded display-world phase proof. Original host ARM64 only; no target access."""
from pathlib import Path
import json, hashlib, sys, struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2]
E=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(E/'angela-s3-particle-transform'))
from core_code import data, dis, rel, p
sha=lambda b:hashlib.sha256(b).hexdigest()
ranges=[
 ('display selects world and enters read context',0x35469a4,0x50),
 ('display update precedes packet callback',0x3546a60,0x78),
 ('World step virtual68 then periodic work then virtual118',0x35c76c4,0x4c),
 ('LerpWorld virtual118 implementation',0x35c97ec,0x68),
 ('fast list two passes',0x35ca1b4,0x88),
 ('slow list accumulation and two passes',0x35ca23c,0xb8),
 ('Entity first pass and component suppression',0x392c9f4,0x1a0),
 ('Entity second pass',0x392cb94,0xf8),
 ('Lerp primary update suppression',0x389d040,0x60),
 ('Lerp position path',0x389d89c,0x448),
 ('Lerp rotation path',0x389dcf8,0x210),
 ('quaternion fallback rate path',0x389cda4,0x88),
 ('Lerp displayed position getter offset composition',0x389df28,0xbc),
 ('Lerp displayed quaternion getter',0x389cf9c,0x14),
 ('Lerp forward target setter',0x389cca4,0xbc),
 ('Lerp initialization rates',0x389c4c8,0x74),
 ('adapter frame state initializer',0x3710338,0x280),
 ('per-world replay phase call virtual120',0x3713c64,0x3c),
 ('Lerp World virtual120 recorder forwarding',0x35ca3f4,0x48),
 ('SyncLogicPosition candidate execute',0x221bbf8,0x84),
 ('SyncLogicPosition candidate receiver',0x382c510,0x44),
]
code=[{'name':name,'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex(),'assembly':dis(a,n)} for name,a,n in ranges]
slots={hex(s):hex(rel[s]) for s in [0x4b2d728,0x4b2da08,0x4b2db28,0x4b2dc28,0x4b2dc38,0x4b5b108,0x4b5b118,0x4b52970,0x4b52980,0x4bf0db8,0x4b52830,0x4b52990,0x4b4b920]}
assert slots['0x4b2d728']=='0x35c76c4' and slots['0x4b52970']=='0x389d89c'
# Execute the complete source LerpTransform primary-update dispatcher. The three
# called arithmetic stages are explicit stubs: this proves only gating/order/ABI.
def fixture(delta,position_suppressed,rotation_suppressed):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for addr,n in [(0x389d000,0x1000),(0x4b52000,0x1000),(0x4bf0000,0x1000),(0x50000000,0x2000),(0x60000000,0x1000)]:u.mem_map(addr,n)
 u.mem_write(0x389d040,data(0x389d040,0x60));stubs={0x60000100:'position',0x60000200:'quaternion',0x60000300:'offset'}
 for slot,address in [(0x4b52970,0x60000100),(0x4b52980,0x60000200),(0x4bf0db8,0x60000300)]:
  u.mem_write(slot,struct.pack('<Q',address));u.mem_write(address,bytes.fromhex('c0035fd6'))
 u.reg_write(UC_ARM64_REG_X0,0x50000000);u.reg_write(UC_ARM64_REG_W1,delta);u.reg_write(UC_ARM64_REG_W2,int(position_suppressed));u.reg_write(UC_ARM64_REG_W3,int(rotation_suppressed));u.reg_write(UC_ARM64_REG_SP,0x50001f00);u.reg_write(UC_ARM64_REG_X30,0x60000f00)
 calls=[]
 def hook(uc,a,n,user):
  if a in stubs:calls.append({'stage':stubs[a],'receiverOffset':uc.reg_read(UC_ARM64_REG_X0)-0x50000000,'deltaU32':uc.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook);u.emu_start(0x389d040,0x60000f00,count=80)
 expected=([]if position_suppressed else['position'])+([]if rotation_suppressed else['quaternion'])+['offset']
 assert [c['stage']for c in calls]==expected
 assert all(c['deltaU32']==delta and c['receiverOffset']==(192 if c['stage']=='offset' else 0)for c in calls)
 return {'deltaU32':delta,'positionSuppressed':position_suppressed,'rotationSuppressed':rotation_suppressed,'calls':calls,'arithmeticStagesStubbed':True}
fixtures=[fixture(d,p,r)for d in[0,1,20,66,100]for p in[False,True]for r in[False,True]]
dep=R/'public/reference/native-projectiles/hou-yi-actor2-render-bridge.json'
assert sha(dep.read_bytes())=='e7a32001dbb0fe5d1240e02fb96003d2807001a9e3a9b7ec2552e4d2be2b5e67'
proof={'schemaVersion':1,'authority':'Bounded GameCore source and host ARM64 dispatcher fixtures; no native calls, UI, hooks or writes.', 'dependency':{'url':'/reference/native-projectiles/hou-yi-actor2-render-bridge.json','sha256':sha(dep.read_bytes())},'artifact':{'path':str(p),'sha256':sha(p.read_bytes()),'qualification':'Derived live-code ELF retains earlier non-atomic acquisition provenance; this analysis did not capture or execute the target.'},'callSlots':slots,
 'phase':{'packetProducer':'3546958 selects adapter virtual68 displayWorld, enters adapter virtual88 context, calls World step35c76c4 with incoming delta before packet callback3f3981c; leaves via adapter virtual90.', 'worldStep':['World virtual68','periodic World work35c8780','World virtual118'], 'displayVirtual118':['valid World+2f8 receiver382d124 (semantics not admitted)','fast list35ca1b4, entries World+298/count2b4','slow list35ca23c, entries World+2b8/count2d4 with accumulated World+310'], 'listPasses':['each Entity first pass392c9f4','each Entity second pass392cb94'], 'primaryUpdate':'Entity first pass aggregates component virtualB8 flags and calls primary virtual108(delta,positionSuppressed,rotationSuppressed). Lerp implementation389d040 updates unsuppressed stages then offset state unconditionally.'},
 'position':{'target':'pointer at LerpTransform+140','current':'base Transform getter4b523f8','update':'389d89c','notSimpleFixedFraction':True,'requirements':['tagged-vector coordinate conversion','XZ distance and snap threshold from fields18c and190','context virtualC8 predicate','signed MULW(speedAC,delta) divided by1000','source Y/owner flags and optional height handling','final tagged position notification','offset state atC0 included by displayed getter389df28'],'fullArithmeticAdmitted':False},
 'quaternion':{'target':'LerpTransform+168','displayed':'LerpTransform+178','producer':'389cca4 calls base forward setter then converts signed raw forward toFloat32*global scale and calls4bef828→4323248; stores computed quaternion168. Raw forward is NOT directly a quaternion.','update':'389dcf8 handles pending forward158 then optional valid interpolator128 or fallback389cda4','fallback':'rotation rate188 and incomingdelta through native quaternion helper4bef848; zero rate snaps target to displayed178','activeType5InputsAdmitted':False},
 'transferBoundary':{'adapterFrameInitializer':'3710338→3713960→per-World virtual120→35ca3f4 invokes recorder2b10d40 and2b10dfc. This is not yet proof of which replay operation transfers a selected actorType5 transform.','candidateRejectedAsProof':'Registered SyncLogicPosition221bbf8 forwards source vector to382c510, which only validates Entity handle80/gen88 and stores vector68. No positive installer or direct LerpTransform target assignment was established. Name similarity is insufficient.','open':['logical EntityID/generation→matching display Entity replay','original type5 fast/slow list classification and source delta producer','replay position target140 and forward/quaternion target168 installer','per-component suppression and active interpolator/rate state','actor2 display packet virtualID→exact managed target root']},
 'hostFixtures':fixtures,'code':code,'admission':{'displayUpdateBeforePacket':True,'sourceSelectivePrimaryStageOrder':True,'logicalPoseToPreparedRenderPacket':False,'currentActor2PoseOrPhaseObserved':False,'wholeActor2ParticleCacheResolved':False}}
out=R/'public/reference/native-projectiles/hou-yi-lerp-phase.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
