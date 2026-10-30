#!/usr/bin/env python3
"""Original attenuation parser and selected three-channel ray-gain arithmetic. Host only."""
from pathlib import Path
import hashlib,json,struct,re
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered');sha=lambda b:hashlib.sha256(b).hexdigest()
lib=REF/'libAkSoundEngine-valid.so';blob=lib.read_bytes();bank=REF/'audio-mei-lin/Hero_MeiLin_SFX.bnk';raw=bank.read_bytes()
assert sha(blob)=='8ef37e8089c2bdc6374dcb9dd75b8837395aa76795151496b13e161f4b79c5d1';assert sha(raw)=='26c6c546aef1bd4cb3ca33ae388821ee40b9f450766cba66f35dab3799447378'
with lib.open('rb')as f:
 elf=ELFFile(f);ss=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];rel={r.entry.r_offset:r.entry.r_addend for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()if r.entry.r_info_type==1027}
def data(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for s in ss:
 a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],blob[s['p_offset']:s['p_offset']+s['p_filesz']])
for a,v in rel.items():u.mem_write(a,struct.pack('<Q',v))
u.mem_map(0x40000000,0x20000);u.mem_map(0x50000000,0x10000)
def put(a,f,*v):u.mem_write(a,struct.pack(f,*v))
def unpack(a,f):return struct.unpack(f,u.mem_read(a,struct.calcsize(f)))
base=0x40000000;obj=base;record=base+0x1000;ray=base+0x2000;guard=base+0x3000;stack=0x5000e000;heap=[base+0x4000];mode=['parse']
# Source full object starts atID; stop after both distance tables, before InitialRTPC.
u.mem_write(record,raw[104490:104657]);put(0x3f7d40,'<Q',guard);put(guard,'<Q',0x12345678)
def hook(cpu,a,n,d):
 if a==0xfa1e8:
  length=cpu.reg_read(UC_ARM64_REG_X1);p=heap[0];heap[0]+=(length+15)&~15;assert heap[0]<base+0x1f000
  cpu.reg_write(UC_ARM64_REG_X0,p);cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
 if a==0x4a410:
  x=cpu.reg_read(UC_ARM64_REG_X0);y=cpu.reg_read(UC_ARM64_REG_X1);n=cpu.reg_read(UC_ARM64_REG_X2);cpu.mem_write(x,bytes(cpu.mem_read(y,n)));cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
 if a==0x206ed8 and mode[0]=='parse':cpu.emu_stop()
 if a==0x11b02c and mode[0]=='select':cpu.emu_stop()
 if a==0x11b334 and mode[0]=='evaluate':cpu.emu_stop()
u.hook_add(UC_HOOK_CODE,hook)
for r,v in [(UC_ARM64_REG_X0,obj),(UC_ARM64_REG_X1,record),(UC_ARM64_REG_W2,167),(UC_ARM64_REG_SP,stack),(UC_ARM64_REG_X29,stack),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
u.emu_start(0x206c24,base+0x1f000,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==0x206ed8
assert bytes(u.mem_read(obj+0xd8,7))==bytes([0,0,0,255,255,1,255])
tables=[]
for i in [0,1]:
 t=obj+0x30+i*24;p,n,scaling,cache=unpack(t,'<QIII')
 tables.append({'index':i,'nativeScaling':scaling,'nativeCachedIndex':cache,'nativePoints':[list(unpack(p+j*12,'<ffI'))for j in range(n)],'nativeSlopePairs':[list(unpack(p+n*12+j*8,'<ff'))for j in range(n)]})
assert tables[0]['nativeScaling']==0 and tables[1]['nativeScaling']==0
mode[0]='select';u.reg_write(UC_ARM64_REG_X23,obj);u.reg_write(UC_ARM64_REG_SP,stack);u.emu_start(0x11c270,base+0x1f000,count=1000)
assert [u.reg_read(r)for r in [UC_ARM64_REG_X20,UC_ARM64_REG_X21,UC_ARM64_REG_X22]]==[obj+0x30]*3
mode[0]='evaluate';fixtures=[]
values=[0,1,2.3326399326324463,3,5,10,10.564452171325684,15,15.781513214111328,19.999,20,21,100]+[((i*37)%101)/5 for i in range(101)]
for value in values:
 put(ray+0x24,'<f',value)
 for r,v in [(UC_ARM64_REG_X19,ray),(UC_ARM64_REG_X20,obj+0x30),(UC_ARM64_REG_X21,obj+0x30),(UC_ARM64_REG_X22,obj+0x30),(UC_ARM64_REG_X23,obj),(UC_ARM64_REG_SP,stack),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(0x11b0f0,base+0x1f000,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==0x11b334
 out=unpack(ray+0x30,'<fff');assert out[0]==out[1]==out[2]
 fixtures.append({'preparedRayDistance':unpack(ray+0x24,'<f')[0],'rayOffsets':['0x30','0x34','0x38'],'linearFactors':list(out),'factorBits':[f'{x:08x}'for x in unpack(ray+0x30,'<III')]})
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM);code=[]
for name,a,n in [('HIRC14-source-dispatch',0x13571c,0x7c),('HIRC14-new-parser-call',0x135eec,0x44),('attenuation-constructor',0x206670,0x110),('attenuation-source-parser',0x206c24,0x508),('ray-attenuation-selected-channel-evaluator',0x11afe8,0x16dc),('mix-ray-factor-selection',0x117548,0xb4),('mix-selected-factor-alternatives',0x11782c,0x30)]:
 b=data(a,n);code.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
planpath=ROOT/'public/assets/native/audio/mei-lin/wwise-plan.json';plan=json.loads(planpath.read_text())
p={'schemaVersion':1,'authority':'Original12.1.1.6 bank/ARM64 instructions with explicit prepared source ray distance; no live game/listener/voice observation or target execution.','attenuationId':315234292,'eventName':'Play_MeiLin_Skill_A','sources':{'engine':{'path':str(lib),'sha256':sha(blob)},'bank':{'path':str(bank),'sha256':sha(raw)},'plan':{'url':'/assets/native/audio/mei-lin/wwise-plan.json','sha256':sha(planpath.read_bytes())}},'sourceBinding':{'actorMixerId':861465909,'rawAttenuationPropertyOffset':109101,'rawAttenuationPropertyId':struct.unpack_from('<I',raw,109101)[0],'sourcePlanActorMixer':plan['nodes']['861465909'],'sourceHircType':14,'recordOffset':104490,'recordLength':167,'recordHex':raw[104490:104657].hex(),'coneEnabled':False,'curveToUseRaw':[0,0,0,-1,-1,1,-1]},'binding':{'parse':'HIRC14→206670/206c24. Object+df cone bitfalse; authored selectors→d8..de. Two distance curves installed at object+30/+48, stride24.','gainPreprocessing':'For any table referenced by selectors0/1/2, parser206e98..207120 converts serialized scaling2 to native0, adds1 to every point To and recomputes slopes. This selected curve therefore yields linear factors directly, not the earlier RTPC dB conversion.','selection':'11c270..2e8 reads selectorsd8/d9/da, validatesnotff/nonempty and selects tables for x20/x21/x22. All3 equal table0 for this source.','evaluation':'11b0f0..11b334 reads prepared ray+24 float distance, exact table interpolation and native0 scaling; stores linear factors at ray+30/+34/+38. Identical selected tables reuse computed result. Source cone disabled.','mixInput':'117548 loads connection+1c normalizer. In selected positive branch117594 it computes float32 reciprocal and multiplies chosen ray factor at1175e4. Matching ray+50 must equal connection+d0. Selector connection+16c:0→ray30,1→ray34,2→ray38,other→1. This is downstream matrix input preparation, not final mix gain; ownership/fieldnames/epsilon branch remain unjoined.','boundary':'Helper ends at these per-ray factors. Actual ray construction, source/listener identities, distance units/scaling/multi-ray policy and application to source media/bus/device mix remain required inputs/joins.'},'tables':tables,'hostFixtures':fixtures,'code':code,'fixturePolicy':{'hostOnly':True,'fpcr':0,'hooks':['Bounded host allocatorfa1e8','ELF imported memcpy4a410'],'parserStop':'206ed8 before InitialRTPC2726759125 subscription','selectionRun':'11c270→11b02c executes actual selectors','evaluationRun':'11b0f0→11b334 before cone/obstruction/occlusion processing','inputs':'Fresh prepared attenuation object with source167-byte record; original distance tables, explicit float32ray+24; no invented world-distance conversion.'},'requiredPreparedInputs':['Exact effective attenuation object315234292 selected for source voice.','Resolved source/listener identities and already scaled native ray+24 float; no browser unit conversion assumed.','For later mix: ray+50/connection+d0 matching identity, connection+16c selected factor, connection+1c normalizer and its threshold branch.','Current cone/obstruction/occlusion/multi-ray state, listener routing/panning and complete downstream bus/device processing.'],'admission':{'distanceTableInstallation':True,'selectedThreeFactorArithmetic':True,'liveDistanceOrListener':False,'finalMix':False,'playback':False},'limits':['Actual source/listener positions and ownership, distance-scaling factor and selected ray distance remain unobserved. Do not pass browser distances without their source unit bridge.','Auxiliary RTPC2726759125 Positioning_Cone_Attenuation remains separate. Parser fixture stops before that subscription; cone authoredfalse does not silently remove every downstream reference.','Authored selector5 uses table1 (100→0), but its render-role/mix consumer is not labeled here.','Ray-factor assignment does not prove final source media gain, multi-listener aggregation, panning, attenuation ownership, voice state or bus/device mix.','No native-sound rejection or Game playback changed.']}
assert p['sourceBinding']['rawAttenuationPropertyId']==315234292
out=ROOT/'public/reference/native-combat/angela-s1-attenuation.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes())
module=ROOT/'src/native-angela-s1-attenuation.ts'
if module.exists():module.write_text(re.sub(r"sha256:'[0-9a-f]{64}'","sha256:'"+digest+"'",module.read_text(),count=1))
print(out,digest)
