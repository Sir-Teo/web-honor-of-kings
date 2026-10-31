#!/usr/bin/env python3
"""Whole literal Flash Leave through return with real geometry and common cleanup."""
from pathlib import Path
import json,struct,sys,hashlib
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction'
p=D/'build_native_flash_joint_teleport.py';s=p.read_text();ns={'__file__':str(p),'__name__':'flash_leave_import'};exec(compile(s[:s.index("if __name__=='__main__':")],str(p),'exec'),ns)
u=ns['u'];B=ns['B'];Q=ns['Q'];W=ns['W'];q=ns['q'];ensure=ns['ensure'];pg=ns['pg'];C=ns['C'];ACT=ns['ACT'];entity=ns['entity'];T=ns['T'];TV=ns['TV'];POS=ns['POS'];WORLD=ns['WORLD'];TPL=ns['ns']['TPL']
from core_code import data,dis,rel
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
for a,n in [(0x380ebc0,0xc44),(0x381221c,0xe18),(0x2384940,0x194),(0x238a840,0x444),(0x3819d00,0x67c),(0x381bb80,0x280)]:ensure(a,data(a,n))
S=B+0x894000;ensure(S,bytes.fromhex('c0035fd6')*32)
neutralSlots=[0x4b2a760,0x4b5e220,0x4b5e240,0x4b5e5f0,0x4b5e630]
for i,slot in enumerate(neutralSlots):ensure(slot,struct.pack('<Q',S+i*4))
Q(ns['DVT']+0xb8,S+32);Q(ns['DVT']+0x170,S+36)
ensure(0x49b0050,struct.pack('<Q',B+0x895000));Q(B+0x895000,0)
ensure(0x49b0038,struct.pack('<Q',B+0x895100));Q(B+0x895100,B+0x895200);u.mem_write(B+0x895200,bytes.fromhex('00000000000000000000000000010000'))
ensure(0x49b0020,struct.pack('<Q',B+0x895300));Q(B+0x895300,B+0x895400)
ensure(0x49b1568,struct.pack('<Q',B+0x895500));Q(B+0x895500,B+0x895600);W(B+0x895600,0)
ensure(0x4b83a58,struct.pack('<Q',B+0x86b000))
K=B+0x896000;Q(ACT+0x158,K);W(ACT+0x160,7);W(K+0xc,7);W(K+0x274,0)

# Pin the valid prepared navigation owner while native local refs balance.
W(B+0x60000+8,100)
seen=[];tail=[];fixtures=[];cleanupInput=None
def point(p):return list(struct.unpack('<iii',u.mem_read(p,12)))
def hook(uc,pc,size,_):
 global cleanupInput
 tail.append(hex(pc));del tail[:-12]
 if pc in [0x380f06c,0x380f090,0x380f098,0x380f518,0x380f5ac,0x380f800,0x381221c,0x238a840,0x3819d00,0x2384940,0x2384ad4,0x2384f1c]:seen.append(hex(pc))
 if pc==0x3819d00:cleanupInput=dict(current=point(POS),physicalB0=struct.unpack('<i',u.mem_read(T+0xb0,4))[0],physicalB4=struct.unpack('<i',u.mem_read(T+0xb4,4))[0])
 if pc==0x40fe164:
  ns['events'].append(dict(kind='cleanup-world-mode2',mode=uc.reg_read(UC_ARM64_REG_W2),point=point(uc.reg_read(UC_ARM64_REG_X1)),queries=ns['frozen_world'](point(uc.reg_read(UC_ARM64_REG_X1)))))
  uc.reg_write(UC_ARM64_REG_W0,1);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 if pc==0x379fb4c:
  seen.append('predicate-false');uc.reg_write(UC_ARM64_REG_W0,0);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 if pc==ns['STUB']:
  candidate=bytes(u.mem_read(uc.reg_read(UC_ARM64_REG_X1),16));u.mem_write(POS,candidate)
 if S<=pc<S+128:uc.reg_write(UC_ARM64_REG_W0,0)
u.hook_add(UC_HOOK_CODE,hook)
def run(c5,completed,current=[0,70,0],initial=[4000,70,0],b0=70,b4=30):
 ns['events'].clear();seen.clear();u.mem_write(C,bytes(4096));u.mem_write(TPL,ns['ns']['tpl']);Q(C,TPL);Q(C+0xe8,ACT);W(C+0xf0,7);W(ACT+0xc,7);W(ACT+8,10);Q(ACT+0x250,T);W(ACT+0x258,7);Q(ACT+0x2f0,entity);W(ACT+0x2f8,struct.unpack('<I',u.mem_read(entity+12,4))[0]);
 for off,p in [(0x84,current),(0x94,initial),(0xa4,current),(0x120,current),(0x58,[1000,0,0])]:u.mem_write(C+off,struct.pack('<iiiBBH',*p,0,1,0))
 Q(C+0x1e0,entity);W(C+0x1e8,struct.unpack('<I',u.mem_read(entity+12,4))[0]);u.mem_write(C+0xc5,bytes([c5]));u.mem_write(C+0x1a4,bytes([completed]));u.mem_write(POS,struct.pack('<iiiBBH',*current,0,1,0));W(T+0xb0,b0);W(T+0xb4,b4)
 H=B+0x897000;Q(H,ACT);W(H+8,7)
 try:pg['execute'](0x380ebc0,[C,H])
 except Exception:print('TAIL',tail);raise
 fixtures.append(dict(c5=bool(c5),completed=bool(completed),current=current,initial=initial,physicalB0=b0,physicalB4=b4,route=seen.copy(),physicalAfter=point(POS),physicalB0After=struct.unpack('<i',u.mem_read(T+0xb0,4))[0],cleanupInput=cleanupInput,events=ns['events'].copy(),returned=True))
for current,initial,b0,b4 in [([0,0,0],[4000,0,0],0,0),([0,70,0],[4000,70,0],70,30),([0,0,0],[4000,0,0],70,30),([0,-70,0],[4000,-70,0],70,30),([0,70,0],[4000,70,0],900,-30),([-13164,70,77],[-14164,70,77],70,30),([54000,70,0],[50000,70,0],70,30),([0,0,0],[4000,0,0],70,-30)]:
 for c5 in [0,1]:
  for completed in [0,1]:run(c5,completed,current,initial,b0,b4)
# Direct whole height callbacks demonstrate seeds and false outputs independently
# of the admitted wholeLeave path, which requires valid nav/world points.
heightFixtures=[]
for pos in [[0,70,0],[0,-70,0],[-90000,37,-90000]]:
 P=B+0x898000;H=P+0x100;u.mem_write(P,struct.pack('<iiiBBH',*pos,0,1,0));W(H,999)
 pg['execute'](0x2384940,[ACT+0x2f0,P,129,H]);heightFixtures.append(dict(rva='0x2384940',point=pos,seed=999,accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1),outputHeight=struct.unpack('<i',u.mem_read(H,4))[0]))
 W(H,999);HANDLE=H+0x100;Q(HANDLE,B+0x60000);W(HANDLE+8,struct.unpack('<I',u.mem_read(B+0x60000+12,4))[0]);pg['execute'](0x23850a4,[HANDLE,P,H,129,0]);heightFixtures.append(dict(rva='0x23850a4',point=pos,seed=999,accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1),outputHeight=struct.unpack('<i',u.mem_read(H,4))[0]))
cleanupFailureFixtures=[]
for b0,b4 in [(70,30),(900,-30),(0,0)]:
 current=[-90000,37,-90000];u.mem_write(C,bytes(4096));u.mem_write(TPL,ns['ns']['tpl']);Q(C,TPL);Q(C+0xe8,ACT);W(C+0xf0,7);u.mem_write(POS,struct.pack('<iiiBBH',*current,0,1,0));W(T+0xb0,b0);W(T+0xb4,b4);ns['events'].clear();seen.clear();pg['execute'](0x3819d00,[C])
 cleanupFailureFixtures.append(dict(current=current,physicalB0=b0,physicalB4=b4,physicalAfter=point(POS),physicalB0After=struct.unpack('<i',u.mem_read(T+0xb0,4))[0],requests=[e for e in ns['events']if e['kind']=='physical-virtual138']))
sha=lambda b:hashlib.sha256(b).hexdigest()
ranges=[('Whole MoveActor Leave',0x380ebc0,0xc44),('Whole movement-cache refresh',0x380b154,0x90),('Whole movement packet getter',0x380b1e4,0x18c),('Whole final correction',0x381221c,0xe18),('Whole shared height cleanup',0x3819d00,0x67c),('Literal cleanup selector',0x380f92c,0x5c),('Whole entity height callback',0x2384940,0x194),('Whole selected-nav height callback',0x23850a4,0xdc),('Entity repair accepted-point prefix',0x238a840,0xa0),('Whole state-entry predicate',0x379fb4c,0xac),('World bool-to-mode selector',0x40fe138,0x2c),('World mode wrapper',0x40fe164,0x8c)]
deps=[ROOT/'public/reference/native-combat'/n for n in ['flash-joint-teleport.json','flash-leave.json','flash-lifecycle.json','flash-initial-target.json','arthur-five-map-core.json','arthur-five-map-ground.json','world-region-grid-counts.json']]
proof=dict(schemaVersion=1,scope='Whole original literal Flash MoveActor Leave380ebc0 through native return; actual five-map point/ground/metadata, explicit statefalse/frozenworld-positive profile and neutral notifications.',
 generator=dict(path='tools/extraction/build_native_flash_leave_cleanup.py',sha256=sha(Path(__file__).read_bytes())),helper=dict(path='src/native-flash-leave-cleanup.ts',sha256=sha((ROOT/'src/native-flash-leave-cleanup.ts').read_bytes())),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],harnessDefinition=dict(path='tools/extraction/build_native_flash_joint_teleport.py',sha256=sha((D/'build_native_flash_joint_teleport.py').read_bytes()),oldPublishingCodeExecuted=False),
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in ranges],pointerFixups={hex(k):hex(rel[k])for k in [0x4b4ae78,0x4b4b138,0x4a54c28,0x4a54c00,0x4b43090,0x4a54d28,0x4bdde50]},
 admission=dict(literalTemplate=True,cachedC4=False,C6=False,C7=False,CD=False,flags190_191_192_1a5_1a6_1a7_1a8=False,entityAndControllerGenerationsValid=True,movementCacheEntityGenerationValid=True,controller274=0,parentNull=True,entityE4E7=0,statePredicateFalseNoComponentEntry=True,currentAndCorrectionCandidateNavPositive=True,frozenWorldBoth169EmptyProfiles=True),
 emulation=dict(wholeLeaveFixtures=fixtures,heightFixtures=heightFixtures,cleanupFailureFixtures=cleanupFailureFixtures,targetInvocations=0,pointOrGroundOutputStubs=0,endpointResultStubs=0,actualMapCount=5,
 adapters=['Prepared native actor/controller/transform handles with matching generations and pinned local navowner refs.','State predicate379fb4c returnsfalse for the explicitly selected no-component-state-entry profile; its whole body is retained as sourceguard evidence.','40fe138 and direct40fe164 mode2 acceptance derive from both frozen169empty-count profiles at actual native candidate rectangles; actualTLS not observed.','Notifications, controller commands and diagnostic gates are neutral nonmutating endpoints.','Physical virtual138 records source candidate and copies its packet to prepared POS storage so subsequent cleanup reads the preceding request; no candidate/result is supplied to native geometry.']),
 contract=dict(common='After C5true correction or C5false skip, false state predicate calls238a840. Nav/world-positive current skips generic repair, but380f56c still branches380f098:3819d00 always runs in this literal profile.',heightFailure='23850a4 seeds output=currentY. Boolfalse skips all B0 changes and clamp at381a004; it is not an instruction to use seed as newB0.',heightSuccess='Null parent:rawB0=groundHeight. Floor=wrap32(B0+B4); if currentY<floor request unchangedXZ withYfloor, otherwise no additional position request.',incomplete='381221c incomplete accepted-point2384940 writes destinationY=ground and rawB0=ground directly, withoutB4. Commoncleanup can then issue a second request at ground+B4.',completed='381221c completed accepted-current first re-requests current through postprocessor; commoncleanup then independently applies its ground+B4 floor.',c5False='C5false skips381221c but does not skip commoncleanup. BrowsercurrentY0/B0B4zero yields no position request; belowground/B4 cases can request upward movement.',repeats='Ordinary false-state profile238a840 repeatsnavpoint and directworldmode2; successfulrepairskip still proceeds tocleanup. Cleanup ground uses23850a4 and no41017d0. Metadata/postprocessor queries from381221c remain separate.'),
 limits=['This profile deliberately excludes invalid-current generic238a840 recovery, statepredicate true, parent transforms and mutation by notifications; unsupported is required when admissions fail.', 'Point/height geometry is actual retained five-map frame0/masks129/0/0 geometry; frozen empty world acceptance is a prepared profile, not currentTLS identity.', 'Physical storage is a host packet-copy adapter observing actual native request values, not execution of installed native position-storage implementation.', 'Direct false height fixtures show actual seeded outputs; the admitted positive-nav wholeLeave fixtures do not assert arbitrary invalid navowner behavior.', 'No live target calls, UI, native hooks/writes, skill-slot or paired native Flash cast observation.'])
out=ROOT/'public/reference/native-combat/flash-leave-cleanup.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),wholeLeaveCases=len(fixtures),heightCases=len(heightFixtures))))
