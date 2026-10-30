#!/usr/bin/env python3
"""Exact XML class/method hashing→registered ObjAgent predicates, host fixtures only."""
from pathlib import Path
import json,sys,struct,itertools,hashlib
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
from native_jungle_ai_skill_fixture import fixture
from unicorn import *
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()
cap=REF/'recovered/arthur-solo/current-xml-method-crc-table-1029-ga';summary=json.loads((cap/'summary.json').read_bytes());table=(cap/'XML-method-CRC-table-full.bin').read_bytes();assert table==(cap/'XML-method-CRC-table-full-end.bin').read_bytes() and sha(table)==summary['crcTable']['sha256'];assert summary['stableUsedBytes']and summary['usedMappingsEqual']
tab=struct.unpack('<256I',table)
def hashname(s):
 b=s.encode();v=0xffffffff
 for c in b+bytes([len(b)&255]):v=tab[(v^c)&255]^(v>>8)
 return v
# Whole original hash uses strlen as its only explicit host callee stub.
def hashfixture(s):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x3e8f000,0x4546000,0x4da5000,0x10000000,0x10001000]:u.mem_map(a,4096)
 u.mem_write(0x3e8f68c,read(0x3e8f68c,0x54));u.mem_write(0x4546450,bytes.fromhex('c0035fd6'));u.mem_write(0x4da5238,table);u.mem_write(0x10000000,s.encode()+b'\0')
 def hook(c,a,n,_):
  if a==0x4546450:c.reg_write(UC_ARM64_REG_X0,len(s.encode()))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_SP,0x10001ff0);u.reg_write(UC_ARM64_REG_LR,0x10001000);u.emu_start(0x3e8f68c,0x10001000,count=3000);v=u.reg_read(UC_ARM64_REG_W0);assert v==hashname(s);return dict(text=s,hash=v)
hashes=[hashfixture(s)for s in ['behaviac::ObjAgent','IsSkillCDReady','RealUseSkill','IsUseSkillCompleted','']];assert [h['hash']for h in hashes[:4]]==[0xa1dce39f,0x67fd7259,0x135ca219,0x10be384f]
fixtureRows=[fixture('completed',list(v))for v in itertools.product(['valid','null','stale'],repeat=2)]+[fixture('ready',[sv,bv,c,r])for sv,bv,c,r in itertools.product(['valid','null','stale'],['valid','null','stale'],[False,True],[0,1,255])]
code=[]
for label,a,n in [('XMLActionMethodResultOptionload',0x2674f54,0x1ac),('XMLmethodparserwrapper',0x2651610,0x48),('XMLmethodparser-class-method-lookup',0x2651260,0x350),('actualCRCstrlen-lengthbyte',0x3e8f68c,0x54),('ObjAgentclassregistration',0x372c3cc,0x7c),('completedregistration',0x3732344,0x6c),('useregistration',0x3733e88,0x70),('readyregistration',0x3737d00,0x70),('completed',0x2d0ef14,0x6c),('ready',0x2d13910,0x1c4),('use',0x2d0e288,0x544),('ActionResultOptionconsumer',0x267510c,0x80),('monster-controller-tick',0x359e2d4,0x114),('register-method-map68',0x264fc3c,0x40),('lookup-method-map68',0x264fd74,0x60),('completed-method-ctor',0x3781c78,0x38),('use-method-ctor',0x22a5eb0,0x3c),('ready-method-ctor',0x22a3864,0x3c),('completed-virtual70-call98',0x3781e78,0x3c),('ready-virtual70-call98',0x22a3bdc,0x90),('use-virtual70-call98',0x22a6228,0x90),('bool-method-virtual78-value',0x37800e4,0x40)]:
 b=read(a,n);code.append(dict(label=label,rva=hex(a),sha256=sha(b),bytesHex=b.hex(),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
folder=ROOT/'public/reference/native-jungle-combat';(folder/'xml-method-crc-table.bin').write_bytes(table)
deps=[ROOT/'public/reference/native-jungle-combat/alternate/behaviors.json',ROOT/'public/reference/native-combat/basic-attack-cd-state.json',ROOT/'src/native-jungle-ai-skill.ts']
# Existing CD ledger filename is source-owned; never silently substitute an absent dependency.
assert all(p.exists()for p in deps)
ix=list(cs.disasm(read(0x372c408,0x3737d70-0x372c408),0x372c408));assert ix[-1].address==0x3737d6c
assert not any(i.mnemonic in ['mov','ldr','ldp','add','sub','adrp'] and i.op_str.startswith('x19,')for i in ix[1:])
r=source_relocations();slots={hex(a):hex(r[a][1])for a in[0x4a786d8,0x4a786d0,0x4bbdf98,0x4a785b8,0x4a78650,0x4a78610,0x4ad07a0,0x4b2a220,0x4a23c20,0x4a23c80,0x4a240e0]}
p=dict(schemaVersion=1,authority='Original XML parser→length-appended actual CRC→ObjAgent registered method pointers and prepared original predicate fixtures; no complete monster combat cycle.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],runtimeConstant=dict(capture=str(cap/'summary.json'),captureSha256=sha((cap/'summary.json').read_bytes()),url='/reference/native-jungle-combat/xml-method-crc-table.bin',sha256=sha(table),length=len(table),targetExecution=False),hashFixtures=hashes,methodBindings={name:dict(hash=hashname(name),wrapper=resolve(a))for name,a in [('IsSkillCDReady',0x3739e08),('RealUseSkill',0x3739760),('IsUseSkillCompleted',0x3739480)]},classHash=hashname('behaviac::ObjAgent'),slots=slots,code=code,predicateFixtures=fixtureRows,emulation=dict(targetCalls=0,hashCalleeStubs=['strlen only'],predicateCalleeStubs=['profiling/debug tracing false'],readyConfigGetter='Original2d2c1d8 LDRX0[X0+88];RET',scope='Prepared valid upstream owner; null/stale use/action/slot/base contexts independently varied.'),admission=dict(sourceXmlMethodNamesBound=True,preparedReadyCompletedPredicates=True,currentNativeMethodMap=False,realUseSkillAcceptance=False,skillUseActionLifetime=False,nativeBtLoopResume=False,completeCombatCycle=False),limits=['Current class/method map installation or later replacement not observed; caller must admit matching methods/no overrides.','Completed is handle validity, not a guessed clip/action duration: validUse78 with validAction28 is false; null/stale either is true.','Ready requires valid slot and baseE0 handles, base config88 present, and nonzeroSlot35. Profiling false branch is explicit.','RealUseSkill exact callback/body retained, but control acceptance/target/context override branches are not replaced by a generic bool or unconditional cast.','Native ActorRoot controller90 source requests agent80 once per that controller update; upstream controller manager visitation/order remains separate.','XML completion waits and DoneWithinFramefalse are authored; native composite re-entry/abort/result propagation and SkillUseContext action release remain unclosed.'])
out=folder/'ai-skill-methods.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtureRows))
