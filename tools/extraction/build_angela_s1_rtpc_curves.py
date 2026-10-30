#!/usr/bin/env python3
"""Original actor-mixer curve parser/installer/evaluator, prepared-context host fixtures only."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sha=lambda b:hashlib.sha256(b).hexdigest()
lib=REF/'libAkSoundEngine-valid.so';blob=lib.read_bytes();bank=REF/'audio-mei-lin/Hero_MeiLin_SFX.bnk';raw=bank.read_bytes()
assert sha(blob)=='8ef37e8089c2bdc6374dcb9dd75b8837395aa76795151496b13e161f4b79c5d1'
assert sha(raw)=='26c6c546aef1bd4cb3ca33ae388821ee40b9f450766cba66f35dab3799447378'
with lib.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD']
 reloc={r.entry.r_offset:r.entry.r_addend for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()if r.entry.r_info_type==1027}
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
def ptr(a):return reloc.get(a,struct.unpack('<Q',data(a,8))[0])
assert ptr(0x3f4be0+0x1e0)==0x182278
assert 0x1352a4+struct.unpack('<h',data(0x2bc5cc+6*2,2))[0]*4==0x135838
assert ptr(0x3f4ef0+8)==0x19fd00
# Source HIRC RTPC count two. Each record is62 exact bytes; source offsets retained.
assert struct.unpack_from('<H',raw,109137)[0]==2
curves=[]
for offset,param in [(109139,39),(109201,0)]:
 record=raw[offset:offset+62];assert struct.unpack_from('<I',record)[0]==1221953477
 assert record[6]==param and record[11]==2 and struct.unpack_from('<H',record,12)[0]==4
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segments:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],blob[s['p_offset']:s['p_offset']+s['p_filesz']])
 for a,v in reloc.items():u.mem_write(a,struct.pack('<Q',v))
 u.mem_map(0x40000000,0x20000);u.mem_map(0x50000000,0x10000)
 def put(a,f,*v):u.mem_write(a,struct.pack(f,*v))
 def unpack(a,f):return struct.unpack(f,u.mem_read(a,struct.calcsize(f)))
 base=0x40000000;actor=base;reader=base+0x1000;rec=base+0x2000;mgr=base+0x3000;bucket=base+0x4000;sub=base+0x5000;array=base+0x6000;context=base+0x7000;cell=base+0x8000;guard=base+0x8010;remain=base+0x9000
 u.mem_write(rec,record);put(reader,'<Q',rec);put(remain,'<I',len(record));put(actor,'<Q',0x3f4be0);put(actor+0x38,'<Q',context)
 put(mgr+0x18,'<QI',bucket,1);put(bucket,'<Q',sub);put(sub,'<QI',actor+0x30,param);put(sub+0x48,'<II',2,2);put(sub+0x50,'<QII',array,0,1)
 put(cell,'<Q',mgr);put(0x3f7748,'<Q',cell);put(0x3f7d40,'<Q',guard);put(guard,'<Q',0x12345678)
 heap=[base+0xa000];mode=['install'];callArgs=[]
 def hook(cpu,a,n,d):
  if a==0xfa1e8:
   size=cpu.reg_read(UC_ARM64_REG_X1);p=heap[0];heap[0]+=(size+15)&~15;assert heap[0]<base+0xc000
   cpu.reg_write(UC_ARM64_REG_X0,p);cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
  if a==0x4a410:
   x=cpu.reg_read(UC_ARM64_REG_X0);y=cpu.reg_read(UC_ARM64_REG_X1);n=cpu.reg_read(UC_ARM64_REG_X2);cpu.mem_write(x,bytes(cpu.mem_read(y,n)));cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
  if a==0x19a7a4:
   callArgs.append({'rtpcId':cpu.reg_read(UC_ARM64_REG_W2),'rtpcType':cpu.reg_read(UC_ARM64_REG_W3),'accumulation':cpu.reg_read(UC_ARM64_REG_W4),'parameterId':cpu.reg_read(UC_ARM64_REG_W5),'curveId':cpu.reg_read(UC_ARM64_REG_W6),'scaling':cpu.reg_read(UC_ARM64_REG_W7)})
  if a==0x19ab20 and mode[0]=='install':cpu.emu_stop()
  if a==0x19a3f8 and mode[0]=='context':cpu.emu_stop()
  if a==0x9bff4 and mode[0]=='evaluate':
   # An explicit fixture input, NOT a captured actual no-override result.
   cpu.reg_write(UC_ARM64_REG_X0,0);cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 # Enter selected record iteration after source count read. No count bytes are changed.
 for r,v in [(UC_ARM64_REG_X4,rec),(UC_ARM64_REG_X20,actor),(UC_ARM64_REG_X19,reader),(UC_ARM64_REG_X21,remain),(UC_ARM64_REG_X23,2),(UC_ARM64_REG_W26,0),(UC_ARM64_REG_W22,1),(UC_ARM64_REG_X29,0x5000e000),(UC_ARM64_REG_SP,0x5000dff0),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(0x188320,0x1883e8,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==0x19ab20
 points,count,scaling,cache=unpack(array+8,'<QIII');assert count==6 and scaling==2 and cache==1
 installed=[list(unpack(points+i*12,'<ffI'))for i in range(count)]
 slopes=[list(unpack(points+count*12+i*8,'<ff'))for i in range(count)]
 assert callArgs[0]=={'rtpcId':1221953477,'rtpcType':0,'accumulation':2,'parameterId':param,'curveId':struct.unpack_from('<I',record,7)[0],'scaling':2}
 mode[0]='context';dbucket=base+0xc000;dnode=base+0xd000
 put(mgr,'<QI',dbucket,1);put(dbucket,'<Q',dnode);put(dnode,'<I',1221953477)
 put(actor+0x30,'<Q',0x3f4ef0);put(dnode+0x48,'<QII',base+0xe000,0,2);put(dnode+0x58,'<QII',base+0xe100,0,2)
 u.emu_start(0x19ab20,0x1883e8,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==0x19a3f8
 # Source boolfalse selects default-node vector+58; pointer is now exact subscription.
 assert unpack(dnode+0x60,'<I')[0]==1 and unpack(base+0xe100,'<Q')[0]==sub
 contextRegistration={'defaultMapNodeId':1221953477,'selectedVectorOffset':'0x58','registeredCount':1,'registeredSubscriberIdentityMatches':True,'subscriberKindRaw':2,'proxyVirtual8':'0x19fd00','proxySubscriberCount':0,'notificationReturned':True,'actualSelectedContextObserved':False}
 mode[0]='evaluate'
 outputs=[]
 for value in [-1,0,.25,.47099998593330383,.4869999885559082,.5,.55,.578000009059906,.5820000171661377,.75,1,2]+[((i*37)%101)/100 for i in range(101)]:
  put(dnode+0x10,'<f',value)
  for r,v in [(UC_ARM64_REG_X0,mgr),(UC_ARM64_REG_X1,actor+0x30),(UC_ARM64_REG_W2,param),(UC_ARM64_REG_X3,context),(UC_ARM64_REG_LR,base+0x1f000),(UC_ARM64_REG_SP,0x5000d000)]:u.reg_write(r,v)
  u.emu_start(0x9c6c0,base+0x1f000,count=100000)
  bits=u.reg_read(UC_ARM64_REG_S0);outputs.append({'preparedDefault':struct.unpack('<f',struct.pack('<f',value))[0],'output':struct.unpack('<f',struct.pack('<I',bits))[0],'outputBits':f'{bits:08x}'})
 curves.append({'sourceRecordOffset':offset,'sourceRecordLength':62,'sourceRecordHex':record.hex(),'installationArguments':callArgs[0],'nativePoints':installed,'nativeSlopePairs':slopes,'nativePointCount':count,'nativeScaling':scaling,'initialCachedIndex':cache,'contextRegistration':contextRegistration,'evaluationFixtures':outputs})
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM);code=[]
for name,a,n in [('HIRC-FourCC-route',0x13972c,0x10),('HIRC-load-call',0x1398a4,0x14),('HIRC-type-switch',0x135234,0x70),('type7-create-dispatch',0x135e5c,0x48),('actor-mixer-constructor',0x205e40,0x9c),('actor-mixer-parser',0x205edc,0xac),('common-RTPC-record-parser',0x188308,0xe0),('actor-RTPC-thunk',0x182278,8),('proxy-install',0x1a13bc,0x1a4),('manager-wrapper',0x19af9c,0x28),('manager-curve-install',0x19a7a4,0x7e4),('default-entry-find',0x195b78,0x298),('default-subscriber-register',0x193c94,0x358),('initial-notification',0x19a380,0x424),('proxy-notification',0x19fd00,0x80),('generic-evaluator',0x9c6c0,0xa78)]:
 b=data(a,n);code.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
path=ROOT/'public/reference/native-combat/angela-s1-rtpc-default.json'
p={'schemaVersion':1,'authority':'Original12.1.1.6 source parser and ARM64 engine; conditional prepared existing-subscription/no-override host fixtures, not captured live state.','eventName':'Play_MeiLin_Skill_A','actorMixerId':861465909,'rtpcId':1221953477,'sources':{'engine':{'path':str(lib),'sha256':sha(blob)},'bank':{'path':str(bank),'sha256':sha(raw)},'defaultProof':{'url':'/reference/native-combat/angela-s1-rtpc-default.json','sha256':sha(path.read_bytes())}},'binding':{'HIRC':'13972c compares HIRC;1398b0→135130;type7 jumptable2bc5cc selects135838→135e5c→205e40 constructor and205edc parser.','vtable':'205e40 writes3f4be0. Slot1e0 RELATIVE relocation→182278; addsactor30 and jumps1a13bc.','parser':'205edc→188048 reads originalRTPC ID/type/accumulation/varintParamID/curveID/scaling/count/pointpointer;virtual1e0 receives exact fields.','installation':'1a13bc selected nonnullproxy+8 branch forwards sourcefields to19af9c→19a7a4. Existing subscriber keyed(proxy,paramID) accepted. Copy original points, pad ±FLT_MAX sentinels, preserve last/first values and interpolation9; precompute slopes.','context':'Proxy forwards subscriber-type2 and prepared neutral context, explicit source RTPCtype0. Fixture supplies an existing subscription. Original19ab20→195b78→193c94 registers its exact pointer into RTPC default-node vector58 (source flagfalse), then19a380 subscriber-kind2 calls proxy vtable3f4ef0+8→19fd00. The prepared proxy has zero current voice subscribers and notification returns. Actual active voice/override context is not observed.','evaluation':'9c6c0 consumes the installed subscription. Fixture supplies scoped lookup9bff4=false; actual source fallback196010 obtains prepared default. Original evaluator interpolation/scaling returns raw aggregate float. This is not final bus gain.'},'sourceHircRtpcCount':2,'type7JumpTable':{'rva':'0x2bc5cc','bytesHex':data(0x2bc5cc,44).hex(),'selectedIndex':6,'selectedTarget':'0x135838'},'curves':curves,'code':code,'fixturePolicy':{'originalInstructions':True,'hostOnly':True,'fpcr':0,'hooks':['Host allocatorfa1e8 supplies bounded zeroed memory.','Exact ELF memcpy4a410 performs host copy.','At evaluator9bff4, explicit prepared missing-override booleanfalse; does not pretend runtime context is observed.'],'preparedInputs':['Actor vtable3f4be0, proxy+8 nonnull neutralholder, existing subscriber(proxy,paramID), single-bucket manager, original unmodified62-byte record.','Enter188320 after source count read; first stop19ab20 to retain installed points, then execute original registration/initial notification until19a3f8 using source proxy vtable and explicitly zero proxy-subscriber count.','Scalar default override values are synthetic controls except packaged0; initial sampler-cache index retained across boundary/ascending fixtures and deterministic scrambled controls.']},'admission':{'curveInstallationConditional':True,'curveEvaluatorConditional':True,'contextRegistrationConditional':True,'selectedLiveOverrideContext':False,'finalMixGain':False,'playback':False},'limits':['Actual gameobject/playingID/global overrides and subscription activation/context have not been observed.','Raw curve output is not a final clamped/native bus gain; no silence, dB-floor or auxiliary-send omission is inferred.','Full source realtime curve updates, state/attenuation/FX/HDR/CenterPCT/listener/device remain unsupported.','No source player rejection or Game connection changed.']}
out=ROOT/'public/reference/native-combat/angela-s1-rtpc-curves.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes())
import re
module=ROOT/'src/native-angela-s1-rtpc-curves.ts'
if module.exists():module.write_text(re.sub(r"sha256:'[0-9a-f]{64}'","sha256:'"+digest+"'",module.read_text(),count=1))
print(out,digest)
