#!/usr/bin/env python3
"""Retain original STMG default installation and conditional query fixtures. No target I/O."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference/recovered')
lib=REF/'libAkSoundEngine-valid.so';bank=REF/'audio-mei-lin/Init.bnk'
sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lib.read_bytes();raw=bank.read_bytes()
assert sha(blob)=='8ef37e8089c2bdc6374dcb9dd75b8837395aa76795151496b13e161f4b79c5d1'
assert sha(raw)=='5f5e6ddd2b2aa78f636643a51a3c7659dd9c8e619655ac4e5158aa7000ab9de0'
with lib.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD']
 reloc={r.entry.r_offset:r.entry.r_addend for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()if r.entry.r_info_type==1027}
 # The only substituted host operation is this exact ELF imported memcpy.
 sym=elf.get_section_by_name('.dynsym')
 assert any(r.entry.r_offset==0x3f7548 and sym.get_symbol(r.entry.r_info_sym).name=='memcpy'for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations())
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz'])
 o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
record=raw[1446:1467]
assert struct.unpack('<IfIffB',record)==(1221953477,0.,0,0.,0.,0)
planpath=ROOT/'public/assets/native/audio/mei-lin/wwise-plan.json';plan=json.loads(planpath.read_text());node=plan['nodes']['861465909']
# Retain complete authored RTPC data without pretending it is a final dB curve.
fixtures=[]
def fixture(value=None,queryId=1221953477,processing=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segments:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a
  u.mem_map(a,n);u.mem_write(s['p_vaddr'],blob[s['p_offset']:s['p_offset']+s['p_filesz']])
 for a,v in reloc.items():u.mem_write(a,struct.pack('<Q',v))
 u.mem_map(0x40000000,0x10000);u.mem_map(0x50000000,0x10000)
 def put(a,f,*v):u.mem_write(a,struct.pack(f,*v))
 base=0x40000000;reader=base;rec=base+0x1000;mgr=base+0x2000;bucket=base+0x3000;entry=base+0x4000;cell=base+0x5000;guard=base+0x5010;stack=0x5000e000
 u.mem_write(rec,record);put(reader+0x18,'<I',21);put(reader+0x50,'<Q',rec)
 put(mgr,'<QI',bucket,1);put(bucket,'<Q',entry);put(entry,'<I',1221953477);put(entry+0x10,'<f',123)
 put(cell,'<Q',mgr);put(0x3f7748,'<Q',cell);put(0x3f7d40,'<Q',guard);put(guard,'<Q',0x12345678)
 for off,dest in [(0xc0,0x11c),(0xe0,0x118),(0xb8,0x120),(0x90,0x124),(0xc8,0x148),(0x88,0x114)]:put(stack+off,'<Q',stack+dest)
 put(stack+0x104,'<I',1)
 def hook(cpu,a,n,d):
  if a==0x4a410:
   x=cpu.reg_read(UC_ARM64_REG_X0);y=cpu.reg_read(UC_ARM64_REG_X1);n=cpu.reg_read(UC_ARM64_REG_X2)
   cpu.mem_write(x,bytes(cpu.mem_read(y,n)));cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X19,reader),(UC_ARM64_REG_X29,stack),(UC_ARM64_REG_SP,stack-0x1000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(0x139f8c,0x13a0fc,count=10000)
 installed=struct.unpack('<fIff',u.mem_read(entry+0x10,16))
 assert installed==(0.,0,0.,0.)
 assert struct.unpack('<I',u.mem_read(reader+0x18,4))[0]==0
 assert struct.unpack('<Q',u.mem_read(reader+0x50,8))[0]==rec+21
 if value is not None:put(entry+0x10,'<f',value)
 put(base+0x6000,'<B',255)
 if processing:
  desc=base+0x7000;put(desc+4,'<I',queryId);u.reg_write(UC_ARM64_REG_X27,desc);u.reg_write(UC_ARM64_REG_X19,mgr)
  u.emu_start(0x9c7f8,0x9c808,count=1000)
 else:
  for r,v in [(UC_ARM64_REG_X0,mgr),(UC_ARM64_REG_W1,queryId),(UC_ARM64_REG_X2,base+0x6000),(UC_ARM64_REG_LR,base+0xf000)]:u.reg_write(r,v)
  u.emu_start(0x196010,base+0xf000,count=1000)
 out=struct.unpack('<f',struct.pack('<I',u.reg_read(UC_ARM64_REG_S0)))[0]
 return {'recordLoaded':True,'initialExistingDefault':123,'installedDefault':installed[0],'installedRampType':installed[1],'installedRampUp':installed[2],'installedRampDown':installed[3],'bytesConsumed':21,'queryId':queryId,'syntheticDefaultOverride':value,'processingMissingOverrideBranch':processing,'output':out,'found':None if processing else bool(u.mem_read(base+0x6000,1)[0])}
for v,q,p in [(None,1221953477,False),(None,123,False),(0.625,1221953477,False),(None,1221953477,True),(0.625,1221953477,True),(None,123,True)]:fixtures.append(fixture(v,q,p))
assert [f['output']for f in fixtures]==[0,0,.625,0,.625,0]
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
code=[]
for name,a,n in [('STMG-FourCC-dispatch',0x139648,0x10),('STMG-record-loop',0x139f3c,0x1c0),('native-reader',0x13e194,0x158),('default-store-and-ramp',0x195fb0,0x60),('default-lookup',0x196010,0x54),('query-scope-fallback',0x193144,0x1e0),('processing-lookup-fallback',0x9c7c8,0x50)]:
 b=data(a,n);code.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
result={'schemaVersion':1,'authority':'Original12.1.1.6 packaged banks and original ARM64 audio engine, host-only Unicorn fixtures. No runtime calls, overrides or audio playback observed.','eventName':'Play_MeiLin_Skill_A','source':{'engine':{'path':str(lib),'sha256':sha(blob)},'initBank':{'path':str(bank),'sha256':sha(raw)},'plan':{'url':'/assets/native/audio/mei-lin/wwise-plan.json','sha256':sha(planpath.read_bytes())}},'route':{'action':599948215,'container':382675352,'sound':922839700,'media':450666792,'firstBlockedActorMixer':861465909,'firstBlockedRTPC':1221953477,'nextBlockerAttenuation':315234292,'sourceActorMixer':node},'packagedDefault':{'id':1221953477,'name':None,'offset':1446,'length':21,'bytesHex':record.hex(),'value':0,'rampType':0,'rampUp':0,'rampDown':0,'bindToBuiltInParam':0},'consumer':{'bankLoader':'139400 dispatch compares STMG FourCC at139648; RTPC count139f3c, recordloop139f8c, actual default setter195fb0 then ramp setter195fd4.','storage':'Manager hash buckets; existing node+10 holds float default. Bank setter overwrites it. Fixture supplies an existing node and excludes allocation path.','defaultQuery':'196010 returns source-stored float and optional found flag; absent entry returns0 with false. Thus valid default0 is distinct from missing entry.','processingFallback':'Generic RTPC aggregation9c6c0 calls scoped/context lookup9bff4 at9c7ec. Its failure branch9c7f8 reads subscription+4 RTPCID then calls196010 with null found pointer. Host fixture enters this exact conditional branch.','routeBoundary':'This proves an engine conditional missing-override fallback, not this mixer subscription installation, selected current scope, effective live value, or curve output.'},'hostFixtures':fixtures,'fixturePolicy':{'emulator':'Unicorn ARM64','fpcr':0,'originalInstructions':True,'onlyHook':'ELF imported memcpy atPLT4a410/GOT3f7548; host byte copy','syntheticInputs':'Existing hash-map node, manager GOT, reader and stack; original21-byte record. Nonzero.625 is a control fixture only.','notTargetExecution':True},'code':code,'playbackAdmitted':False,'limits':['Current global/gameobject/playingID override state is unobserved; packaged default is not unconditional effective RTPC.','RTPC1221953477 has no exact name join; numeric identity is retained.','HIRC curve installation, preprocessing/interpolation and scaling conversion into finalVolume/UserAuxSendVolume0 remain unjoined. Stored To values are not claimed finaldB.','Exact mixer861465909 subscription into generic9c6c0 processing is not bound.','Attenuation315234292, downstreamRTPC/state/FX/HDR/CenterPCT and listener/device rendering remain rejected.','Frontend target/visibility/3D posting is still unjoined. No Game connection or rejection relaxation.']}
out=ROOT/'public/reference/native-combat/angela-s1-rtpc-default.json';out.write_text(json.dumps(result,indent=2)+'\n');print(out,sha(out.read_bytes()))
