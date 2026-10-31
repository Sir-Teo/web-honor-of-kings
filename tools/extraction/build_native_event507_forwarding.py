"""Portable retained event507 observer chain and original callback→message1219 fixtures.
No device access. Capture is an externally paused, host169 restored-frame observation.
"""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
CAP=REF/'android-runtime/flash-runtime-1031-p9wu0y6y/event507-forwarding-verified-1031'
s=(CAP/'summary.json').read_bytes();summary=json.loads(s)
assert all(summary[k] for k in ['stableUsedBytes','usedMappingsEqual','pidEqual','inventoryCompleteWithinDeclaredBounds'])
assert summary['context']['heroId']==169 and summary['frame']['frame5c']==428
assert summary['manager']['firstTarget']==hex(int(summary['bias'],16)+0x39b1a68)
assert len(summary['forwarding'])==1
receipts=[]
for path in sorted(CAP.glob('*.bin')):
 b=path.read_bytes();r=json.loads(Path(str(path)+'.json').read_text());assert sha(b)==r['sha256'] and len(b)==r['length']
 receipts.append(dict(name=path.name,bytesHex=b.hex(),receipt=r))
for r in receipts:
 if not r['name'].endswith('-end.bin'):
  end=next(x for x in receipts if x['name']==r['name'][:-4]+'-end.bin');assert r['bytesHex']==end['bytesHex']
regions=[(0x3931570,0xa0),(0x3931834,0x1fc),(0x3931a30,0xec),(0x3931dc4,0x14),(0x3b3bfac,0x44),(0x3dca334,0x10),(0x3dca308,0x2c),(0x3b19c54,0x44),(0x4530bc0,0x10),(0x4530b20,0xa0),(0x3ef8270,0x90)]
A=0x1000000;ROOTOBJ=A;CELL=A+0x1000;SYSTEM=A+0x2000;HOLDER=A+0x3000;PAY=A+0x4000;ACT=A+0x5000;Q=A+0x6000;QCELL=A+0x7000;VT=A+0x8000;MSG=A+0x9000;STACK=A+0xe000;STOP=0x3000000

def fixture(special,actor58,hostKey,actor64,actor68,disabled):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a in range(A,A+0x10000,4096):put(a,bytes(4096))
 for a,n in [(0x4530b20,0xa0),(0x3ef8270,0x90)]:put(a,data(a,n))
 put(STOP,bytes(64));put(MSG,bytes([0xaa])*20)
 for a,v in [(0x49afff0,A+0xb000),(A+0xb000,CELL),(0x4b83a58,CELL),(CELL,ROOTOBJ),(ROOTOBJ+0x2c8,SYSTEM),(SYSTEM+0xa8,HOLDER),(PAY,ACT),(0x4bb2d00,STOP+4),(0x4bc2c30,0x3ef8270),(0x49b1268,A+0xc000),(A+0xc000,QCELL),(QCELL,Q),(Q,VT),(VT+0x10,STOP+12),(0x4bd70a0,STOP+8)]:w(a,v)
 for a,v in [(ACT+0x34,0x12345678),(ACT+0x58,actor58),(HOLDER+0xb8,hostKey),(ACT+0x64,actor64),(ACT+0x68,actor68),(PAY+0x18,3),(PAY+0x1c,3300),(PAY+0x20,3750)]:w(a,v,'<I')
 w(ROOTOBJ+0x315,disabled,'<B');trace=[]
 def hook(u,a,n,_):
  if a==STOP:u.emu_stop()
  elif a==STOP+4:
   trace.append(dict(kind='declared-host-predicate',result=special));u.reg_write(UC_ARM64_REG_W0,int(special));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==STOP+8:
   trace.append(dict(kind='queue-allocation-boundary',size=u.reg_read(UC_ARM64_REG_W1)));u.reg_write(UC_ARM64_REG_X0,MSG);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==STOP+12:
   trace.append(dict(kind='queue-submit-virtual10-boundary',receiver=hex(u.reg_read(UC_ARM64_REG_X0))));u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,A+0xa000);u.reg_write(UC_ARM64_REG_X1,PAY);u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP)
 u.emu_start(0x4530b20,STOP+64,count=1000)
 accepted=(actor58 in [0,4]) if special else hostKey in [actor64,actor68]
 queued=accepted and not disabled
 assert len(trace)==(3 if queued else 1)
 out=bytes(u.mem_read(MSG,20))
 if queued:assert struct.unpack_from('<IIII',out)==(1219,0x12345678,3300,3750) and out[16]==3 and out[17:]==bytes([0xaa])*3
 else:assert out==bytes([0xaa])*20
 return dict(input=dict(declaredHostPredicate=special,actor58=actor58,hostKey=hostKey,actor64=actor64,actor68=actor68,queueDisabled315=bool(disabled),payloadSlot=3,payloadRemaining=3300,payloadTotal=3750),passesNativeFilter=accepted,queued=queued,trace=trace,messageBytesHex=out.hex())
fixtures=[fixture(*case,d)for case in [(True,0,2,1,3),(True,4,2,1,3),(True,1,2,1,3),(True,5,2,1,3),(False,0,2,2,3),(False,0,2,1,2),(False,0,2,1,3)]for d in [0,1]]
collectors=['tools/extraction/capture_native_event507_observers.py','tools/extraction/capture_native_event507_forwarding.py']
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),collectors=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in collectors],capture=dict(path=str(CAP),summarySha256=sha(s),summaryBytesHex=s.hex(),summary=summary,maps=[dict(name=n,bytesHex=(CAP/n).read_bytes().hex(),sha256=sha((CAP/n).read_bytes()))for n in ['maps-start.txt','maps-end.txt']],receipts=receipts),code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],relocations=[dict(slot=hex(a),target=hex(rel[a]))for a in [0x4bb7180,0x4b5b780,0x4bfda30,0x4bc2c30,0x4b83a58,0x49b1268,0x4bd70a0]],fixtures=fixtures,messageLayout=dict(id=1219,length=20,fields=[dict(offset=0,type='u32',value='1219'),dict(offset=4,type='u32',value='actor+34'),dict(offset=8,type='u32',value='payload+1c (remaining)'),dict(offset=12,type='u32',value='payload+20 (total)'),dict(offset=16,type='u8',value='payload+18 (slot)')],unwrittenOffsets=[17,18,19]),contract=['Observed restored host169 frame428 only: root EventManager owns one enabled507 main listener and zero once listeners; receiver+38 forwards into a distinct manager with its own one enabled507 main listener and zero once listeners.', 'First captured member dispatch3b3bfac selects3dca334 with adjustment0; thunk/GOT→3dca308 reads receiver+38 and dispatches507 via3931dc4. Second3b19c54 selects4530bc0→4530b20.', 'Original4530b20 filters payload owner: host predicate true permits actor+58 values0 or4; false requires host holder+b8 equal actor+64 or+68. Accepted branch forwards actor+34 plus payload18/1c/20 to3ef8270.', 'Original3ef8270 returns when root+315 nonzero; otherwise allocates20B, writes message1219 layout, and tail-submits queue virtual10. Fixtures execute unchanged original callback and writer with explicit host predicate/allocation/submission endpoints.', 'Queue submission is the endpoint of this proof. No direct ActionStop occurs in these captured native callbacks; no claim that message1219 consumers are harmless or UI-only.'],limits=['Sequential paused reads and guarded rereads are not atomic or historical registration proof. Full maps differ while every used mapping, used byte range, PID and frozen frame remain stable.', 'Observed host169 clone state does not establish event507 listeners for a live Angela/R cast or other registrations. No event507 callback was invoked on device.', 'Host predicate implementation, queue allocation internals, queue virtual10 implementation and downstream managed/outgoing message1219 consumers are outside fixture execution.', 'No inference that absence of direct ActionStop excludes downstream root mutation, nor that AngelaR3300 recovery and3750 root stop must both request cooldown.', 'Initial capture and first forwarding attempt are preserved externally; this proof uses corrected fresh verified capture only.'])
out=ROOT/'public/reference/native-combat/event507-forwarding.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures),receipts=len(receipts))))
