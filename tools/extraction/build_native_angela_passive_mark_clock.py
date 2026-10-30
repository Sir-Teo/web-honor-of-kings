#!/usr/bin/env python3
"""Replay the selected native mark timer from retained passive ARM64 captures."""
from pathlib import Path
import json, hashlib, struct
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2]
live=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark')
base=0x72faec6000
sha=lambda b:hashlib.sha256(b).hexdigest()
captures={};ranges=[];ins={}
def cap(name):
 b=(live/(name+'.bin')).read_bytes();r=json.loads((live/(name+'.bin.json')).read_text())
 assert r['pid']==3236 and r['length']==len(b) and r['sha256']==sha(b)
 captures[name]={'receipt':r,'bytesHex':b.hex()};return b,int(r['address'],16)-base
for name,a,n in [('actor-root-mark-clock-prefix',0x38770c4,0x1a0),('buffcomponent-mark-update',0x2fd6bbc,0x44),('mark-rule-clock-full',0x2b20180,0xac),('buffer-mark-elapsed-clock',0x2eba7ec,0x9c),('mark-init-tail',0x2eba760,0x3c),('mark-add-impl',0x2eba8a8,0x5c),('buffer-mark-tick',0x2eba29c,0x128)]:
 b,start=cap(name);assert start<=a and a+n<=start+len(b);b=b[a-start:a-start+n]
 rows=[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)]
 ins.update({int(i['rva'],16):(i['mnemonic'],i['operands'])for i in rows})
 ranges.append({'capture':name,'startRva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'instructions':rows})
for a,w in {0x38770d0:('mov','w19, w1'),0x387723c:('ldr','x0, [x20, #0x200]'),0x3877258:('mov','w1, w19'),0x387725c:('ldr','x8, [x8, #0x90]'),0x2fd6bf8:('ldr','x8, [x9, #0x6c0]'),0x2b201c0:('mov','w1, w19'),0x2b201c8:('ldr','x8, [x21, #0x668]'),0x2eba78c:('ldr','w8, [x8, #0x38]'),0x2eba798:('str','w8, [x20, #0x84]'),0x2eba850:('ldp','w8, w9, [x19, #0x80]'),0x2eba854:('add','w8, w8, w20'),0x2eba860:('b.ge','#0x2eba870'),0x2eba87c:('mov','w1, wzr'),0x2eba8f4:('str','wzr, [x20, #0x80]'),0x2eba2cc:('str','w9, [x19, #0x78]')}.items():assert ins[a]==w,(hex(a),ins.get(a))
slots={}
for name,target in [('mark-rule-clock-slot',0x2b20180),('mark-elapsed-update-slot',0x2eba7ec),('mark-setlayer-slot',0x2eba29c)]:
 b,_=cap(name);assert (struct.unpack_from('<Q',b)[0]&0xffffffffffffff)-base==target;slots[name]=hex(target)
b,_=cap('host-buff-component-vtable');assert(struct.unpack_from('<Q',b,0x90)[0]&0xffffffffffffff)-base==0x2fd6bbc
p=root/'public/reference/native-combat/angela-passive-mark.json';parent=json.loads(p.read_text());assert parent['markTable']['nativeConsumedFields']['lastMaxTimeWord38']==3000
out={'schema':1,'authority':'Offline replay of retained passive process captures; no game inputs, calls or writes','baseProof':{'path':str(p.relative_to(root)),'sha256':sha(p.read_bytes())},'context':{'pid':3236,'gameCoreLoadBias':hex(base),'capturesAtomic':False},'selectedMarkId':14200,'maxLayers':10,'lastMaxTime':3000,'clock':{'source':'ActorRoot Update incoming signed integer delta, forwarded unchanged through BuffComponent virtual90 and explicit mark-rule update','route':['38770c4 saves incoming w1 as w19; actor+200 virtual90 receives w19 at3877258..260','Captured BuffComponent vtable+90 selects2fd6bbc; it selects logic-unit6 and calls4ab76c0 with unchanged w1','4ab76c0 selects2b20180, which forwards saved delta into each mark via4ade668','4ade668 selects2eba7ec, which adds delta into mark+80 and compares with mark+84'],'upstreamFrameCadenceProved':False,'wallClockOrActionLocalClock':False},'initialization':{'layer':1,'elapsedOffset':'0x80','elapsed':0,'maxOffset':'0x84','maxSource':'config+0x38; zero maps to INT_MAX; selected14200 has3000'},'advance':{'operation':'elapsed = int32(elapsed + incomingDelta); if elapsed >= maxTime: SetLayer(0)','comparator':'signed >=','exactBoundaryClears':True,'layerSetterRva':'0x2eba29c','removalProved':False},'addLayer':{'operation':'SetLayer(min(current + delta, config.maxLayer)); elapsed = 0','refreshesAtMaxLayer':True,'refreshInstructionRva':'0x2eba8f4'},'distinctions':['The passive mark timer is an actor-owned mark update, separate from active142100 AGE repeat lifetime.','Expiry proves layer zeroing, not mark-object deletion or target ownership removal.','The selected target/originator grouping is in the base proof. Timer state belongs to each native mark object.'],'limits':['Battle/frame dispatcher to ActorRoot callback units, cadence and pause/time-scale behavior remain outside this join. Selected3000 is consumed in the same integer logical-delta domain; wall-time scheduling is not proved.','Relative order of mark-clock update and same-time AGE hit/ADDMARK/TRIGGERMARK dispatch remains unproved.','Generic authored track order to constructed runtime-array order remains unproved.','Negative deltas, signed overflow, dead-target removal and mark object pooling are not browser policies established here.'],'slotTargets':slots,'sourceCode':ranges,'captures':captures}
p=root/'public/reference/native-combat/angela-passive-mark-clock.json';p.write_text(json.dumps(out,indent=2)+'\n');print(p,sha(p.read_bytes()))
