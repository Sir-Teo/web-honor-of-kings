#!/usr/bin/env python3
"""Exact active function1/dynamicCfg0 getter branch and host ARM64 fixtures."""
import json,hashlib,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=root/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest();image=ref/'recovered/gamecore-live-executable/libGameCore-live-code.so';manifest=json.loads(image.with_name('manifest.json').read_text());assert sha(image.read_bytes())==manifest['derivedSha256'];f=image.open('rb');e=ELFFile(f);segments=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()};cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
def read(a,l):
 s=next(s for s in segments if s['p_vaddr']<=a and a+l<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(l)
regions=[('outer getter',0x2c2e208,0x238),('baseline callback and outer finalratio',0x2c2e440,0x1fc),('encoded integer decoder',0x40d46cc,0xc),('actual function wrapper virtual10',0x3b07d08,0x10),('dynamic callback trampoline',0x2fcf6dc,0xc),('dynamic callback selector',0x2fcf684,0x58),('dynamic base zero id exit',0x260c478,0x12c),('callback level handle resolver',0x2fcefb0,0x64),('callback total arithmetic',0x2fcf014,0x168),('clamp helper',0x2c300fc,0x94),('conversion map key search',0x2a2b760,0x74),('final conversion miss return',0x2a2c6d8,0xfc)]
slots={0x4ac4b58:0x2c2e440,0x4bdadb0:0x40d46cc,0x4ac4cc8:0x2c300fc,0x4aebb40:0x2fcf684,0x4a73c20:0x260c478,0x4aebaf0:0x2fcefb0,0x4aebaf8:0x2fcf014,0x4aac340:0x2a2c6d8,0x4aac2e8:0x2a2b760}
for a,v in slots.items():assert rels[a]==v
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
def ensure(a,l):
 for p in range(a&~4095,(a+l+4095)&~4095,4096):
  if p not in mapped:u.mem_map(p,4096);mapped.add(p)
for _,a,l in regions:ensure(a,l);u.mem_write(a,read(a,l))
for a,v in slots.items():ensure(a,8);u.mem_write(a,struct.pack('<Q',v))
PROP=0x200000;WRAPPER=0x210000;CALLBACK=0x220000;VT=0x221000;LEVEL=0x230000;MAP=0x240000;ARRAY=0x241000;ACTOR=0x250000;RETURN=0x100000
for a,l in[(PROP,4096),(WRAPPER,4096),(CALLBACK,4096),(VT,4096),(LEVEL,4096),(MAP,4096),(ARRAY,4096),(ACTOR,4096),(RETURN,4096),(0x300000,0x10000)]:ensure(a,l)
u.mem_write(RETURN,bytes.fromhex('c0035fd6'))
def word(a,n):u.mem_write(a,struct.pack('<I',n&0xffffffff))
def pointer(a,n):u.mem_write(a,struct.pack('<Q',n))
def encode(a,n):
 n&=0xffffffff;word(a,((n>>19)|(n<<13))&0xffffffff)
fixtures=[]
cases=[{'propertyId':2,'level':2,'values':{0x48:0,0x58:18,0x60:10000}},{'propertyId':4,'level':2,'values':{0x48:75,0x4c:110000,0x60:10000}},{'propertyId':4,'level':10,'values':{0x48:75,0x4c:110000,0x60:10000}},{'propertyId':2,'level':4,'values':{0x48:100,0x4c:3333,0x50:8,0x54:333,0x58:7,0x5c:9,0x60:12345,0x64:1000,0x68:2000}},{'propertyId':4,'level':1,'values':{0x48:100,0x60:10000,0x6c:50,0x68:-5000}},{'propertyId':2,'level':2,'values':{0x48:75,0x54:2147483647,0x60:10000}},{'propertyId':2,'level':2,'negativeAllowed':1,'values':{0x48:-10,0x60:10000}}]
for index,c in enumerate(cases):
 for a in[PROP,WRAPPER,CALLBACK,VT,LEVEL,MAP,ARRAY,ACTOR]:u.mem_write(a,bytes(4096))
 for o,v in c['values'].items():encode(PROP+o,v)
 word(PROP+0x84,c['propertyId']);u.mem_write(PROP+0x96,bytes([c.get('negativeAllowed',0)]));pointer(PROP+0xa0,WRAPPER);word(PROP+0xa8,7);pointer(PROP+0xb8,CALLBACK);pointer(PROP+0xd0,MAP)
 word(WRAPPER+0xc,7);pointer(WRAPPER+0x10,ACTOR);pointer(WRAPPER+0x78,LEVEL);word(WRAPPER+0x80,5);word(ACTOR+0x5c,1);word(LEVEL+0xc,5);encode(LEVEL+0x28,c['level'])
 pointer(CALLBACK,VT);pointer(VT+0x10,0x3b07d08);pointer(CALLBACK+0x20,0x2fcf6dc);u.mem_write(CALLBACK+0x68,b'\1');pointer(MAP,ARRAY);word(MAP+0x1c,1);word(ARRAY,18)
 u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X30,RETURN);u.reg_write(UC_ARM64_REG_X0,PROP);u.reg_write(UC_ARM64_REG_W1,1);u.reg_write(UC_ARM64_REG_W2,0)
 try:u.emu_start(0x2c2e208,RETURN,count=20000)
 except Exception:print('Fixture failed',index,hex(u.reg_read(UC_ARM64_REG_PC)));raise
 raw=u.reg_read(UC_ARM64_REG_W0);result=raw-(1<<32)if raw&(1<<31)else raw
 fixtures.append({'index':index,'propertyId':c['propertyId'],'levelValue28':c['level'],'negativeAllowed96':c.get('negativeAllowed',0),'decodedPropertyInputs':{hex(o):v for o,v in c['values'].items()},'dynamicCfg78':0,'conversionSoleKey':18,'hostArm64GetterResult':result})
assert fixtures[0]['hostArm64GetterResult']==18 and fixtures[1]['hostArm64GetterResult']==86 and fixtures[4]['hostArm64GetterResult']==25
module=root/'tools/extraction/native_stat_getter_branches.py';proof={'schemaVersion':1,'authority':'Exact retained code and complete outer-getter host Unicorn ARM64 execution for explicit synthetic branch inputs. Diagnostic runtime pointers motivate the branch but do not admit current values.','nativeImageSha256':manifest['derivedSha256'],'helper':{'path':str(module.relative_to(root)),'sha256':sha(module.read_bytes())},'code':[{'name':n,'rva':hex(a),'length':l,'sha256':sha(read(a,l)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(read(a,l),a)]}for n,a,l in regions],'pointerSlots':{hex(a):hex(v)for a,v in slots.items()},'selectedBranch':{'callback':'PropertyB8 nonnull, callback68true, actualcallbackvirtual10=3b07d08; reads storedfunction20=2fcf6dc→slot4aebb40=2fcf684. No othercallbacklayoutorfunction admitted.','dynamicBase':'260c478 decodes property78. Exactly0 takes260c4b8→260c58c returningdecodedbase48 withoutmanager/time/config lookup. Nonzero IDs excluded.','level':'2fcefb0 reads propertyownerA0 wrapper78/80 generation-validhandle anddecodeslevelobject28 usingROR13; fallbacklevel1 existsinsource butcollectorrequiresvalidpositivelevel. This isnotlearnedskillrank.','total':'2fcf014 computes base48+trunc32(growth4c*(level-1)/10000)+trunc32(extra54*ratio60/10000)+flat58-baseReduction50, thenpercentage64,postFlat5c,clamp. Outerbaseline applies finalratio68, negativepolicy andclamp again. Parentcontributions/contextoverrides/transform90excluded.','conversion':'2a2b760 mapcount1 andsolekey18. PropertyID2/4 misses;2a2c6d8 returns incomingamount unchanged. Matchingkeys,otherkeys/nonemptyconfig shapes remainexcluded.','liveAdmission':'Collector freshlyresolvescallback/map/level fromcurrentvalidatedproperty andwrapper; verifiesactualfunction/slots/code; rechecksallusedbytes andhost/classmapping aftersampling. Diagnostics alone never admitvalues.'},'hostEmulation':{'engine':'Unicorn ARM64','entry':'0x2c2e208','stubs':'None. Complete exact listed native functions and dispatch slots execute against explicit syntheticmemory; unknowncallsfault.','nativeTargetCalls':0,'fixtures':fixtures},'limits':['Only exact activefunction1, dynamicCfg0, soleconversionkey18 andproperty2/4 are supported.','Live tutorial modifiers, eventtiming andteammate damage remainunattributed.','Sequential revalidation cannotruleout ABA/intermediatechanges.']}
p=out/'angela-stat-getter-branches.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(p,sha(p.read_bytes()),len(fixtures),'ARM64fixtures')
