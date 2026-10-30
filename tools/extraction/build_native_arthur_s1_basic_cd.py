#!/usr/bin/env python3
"""Arthur166160 operation0 modifier and positive Slot35 gate; original ARM64 host fixtures."""
from pathlib import Path
import json,hashlib,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');O=R/'public/reference/native-combat';sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest();enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff
source=json.loads((O/'arthur-s1-combat.json').read_bytes());assert source['self']['self166160']['parameters']==[0,1,1000,0,0]
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2c49000,0x1000),(0x40d4000,0x1000),(0x4bda000,0x1000),(0x4a4e000,0x1000),(0x4ac6000,0x1000),(0x1000000,0x3000),(0x2000000,0x2000),(0x3000000,0x1000)]:u.mem_map(a,n)
 u.mem_map(0x2faa000,0x1000)
 for a,n in[(0x2c4971c,0x32c),(0x2faad1c,0x7c),(0x40d46cc,0xc)]:u.mem_write(a,data(a,n))
 put=lambda a,f,*v:u.mem_write(a,struct.pack(f,*v));u.mem_write(0x3000000,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4bdadb0,0x40d46cc),(0x4a4ea48,0x3000000),(0x4ac61a8,0x3000000)]:put(a,'<Q',v)
 u.reg_write(UC_ARM64_REG_SP,0x2001800);u.reg_write(UC_ARM64_REG_X30,0x9000000)
 return u,put
fixtures=[]
for remaining,total,cache,ready in[(999,2000,950,False),(1000,2000,950,False),(1001,2000,950,False),(0,2000,0,False),(500,2000,950,True),(2000,100,950,False),(2147483647,2147483647,950,False),(-2147483648,0,950,False),(1500,2000,0,False),(1000,0,0,True)]:
 u,put=machine();cd=0x1000000;slot=0x1001000;put(cd+0x18,'<Q',slot)
 for o,n in[(0x3c,remaining),(0x40,total),(0x44,cache)]:put(cd+o,'<I',enc(n))
 put(slot+0x35,'<B',int(ready));u.reg_write(UC_ARM64_REG_X0,cd);u.reg_write(UC_ARM64_REG_W1,1000);u.reg_write(UC_ARM64_REG_W2,1);u.emu_start(0x2c4971c,0x9000000,count=5000)
 words={hex(o):struct.unpack('<I',u.mem_read(cd+o,4))[0]for o in[0x3c,0x40,0x44]};decode=lambda w:struct.unpack('<i',struct.pack('<I',((w>>13)|(w<<19))&0xffffffff))[0]
 fixtures.append(dict(before=dict(remainingMs=remaining,totalMs=total,cachedCalculatedMs=cache,ready=ready),after=dict(remainingMs=decode(words['0x3c']),totalMs=decode(words['0x40']),cachedCalculatedMs=decode(words['0x44']),ready=bool(u.mem_read(slot+0x35,1)[0])),encodedWordsAfter=words))
gates=[]
for ready in[False,True]:
 u,put=machine();slot=0x1001000;put(slot+0x35,'<B',int(ready));u.reg_write(UC_ARM64_REG_X0,slot);u.emu_start(0x2faad1c,0x2faad64 if ready else 0x9000000,count=1000);gates.append(dict(ready=ready,stoppedAt=hex(u.reg_read(UC_ARM64_REG_PC)),returnedFalse=not ready and u.reg_read(UC_ARM64_REG_W0)==0,passedReadyBitGate=ready))
code=[]
for name,a,n in [('operation0 dispatch w2one',0x37275bc,0x48),('whole subtract modifier',0x2c4971c,0x32c),('SkillSlot readiness early gate',0x2faad1c,0x7c),('encoded decoder',0x40d46cc,0xc)]:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
assert rel[0x4ac6300]==0x2c4971c
proof=dict(schemaVersion=1,authority='Exact166160 source record/dispatch plus original whole ARM64 modifier and actual SkillSlot readiness early-gate fixtures. No native target operations.',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n,sha256=sha((O/n).read_bytes()))for n in['arthur-s1-combat.json','basic-attack-cd-state.json']],request=source['self']['self166160'],sourceCode=code,fixtures=fixtures,readyGateFixtures=gates,
 contract=dict(alreadyReady='Source2c4975c..60 readsSlot35 and returnswithoutremaining/total/cachewrites whennonzero.',arithmetic='SUBW remaining−1000. Dispatchw2=1: ifresult>total, total=result before sign handling. Cache44 unchanged. Positive1000 request isnotaffectedbycache0 negative-request suppression.',negative='Strictlynegative SUBW result writesremaining0,total0,ready1 and callsreadynotification. Signed32wrap isretained.',zero='Exactzero storesremaining0 butpreservesreadyfalse andnormallypreservestotal. Itisnotreadyuntilanotheradmittedcountdown tick (includingdelta0) orotherreadywriter.',positive='Positive result preservesreadyfalse andcache; totalonlyrises ifthew2=1 comparisonrequiresit.',readyCheck='SkillSlot entry2faad1c checksvalidalternateconfig thenfallbackconfig; bothreadSlot35 at2faad4c/5c. Zero bitbranches2faad80 andreturns0 at2faad84. Nonzeroonlypasses thisgate; learnedlevel andmanylaterchecksremain.'),emulation=dict(stubs=['Diagnostic/ready notification calls no-op. Actual modifier arithmetic andencodedfields executeoriginalinstructions.','SlotA8=0 excludesother-slotnotifications. No sourcecallbackoverride admitted.'],targetCalls=0),limits=['An admitted successful166160 combineapplication iscaller-owned, notinferredfrompressingQ.','Thismodifierisnotanunconditionalreset anddoesnotcompletechargedattack/dash/marklifecycle.','Readybittrue isnecessaryatthissourcegate butnotproofallCast/attackgatespassed.','No Game/UI or target changes.'])
out=O/'arthur-s1-basic-cd.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
