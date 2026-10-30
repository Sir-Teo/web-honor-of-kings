#!/usr/bin/env python3
"""Conditional prepared touch-preview and range-extension refresh, isolated replay."""
from pathlib import Path
import json,hashlib,struct,sqlite3
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');cp=ref/'recovered/angela-passive-mark';sha=lambda b:hashlib.sha256(b).hexdigest();caps={};code=[];bias=0x714e820000
image=ref/'recovered/libil2cpp-valid.so'
with image.open('rb')as f:
 e=ELFFile(f);segments=[(s['p_vaddr'],s.data())for s in e.iter_segments()if s['p_type']=='PT_LOAD']
def source(a,n):return next(b[a-v:a-v+n]for v,b in segments if v<=a and a+n<=v+len(b))
for p in sorted(cp.glob('s1-touch-preview-*.bin')):
 b=p.read_bytes();r=json.loads(p.with_suffix('.bin.json').read_text());assert r['pid']==3236 and sha(b)==r['sha256']and len(b)==r['length'];caps[p.stem]={'receipt':r,'bytesHex':b.hex()}
 name=p.stem.removeprefix('s1-touch-preview-')
 if name.startswith('slot-')or name.startswith('vector3-'):continue
 a=int(r['address'],16)-bias;assert source(a,len(b))==b
 if name=='constructor-speed-literal':continue
 code.append({'capture':p.stem,'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)]})
def cb(n):return bytes.fromhex(caps['s1-touch-preview-'+n]['bytesHex'])
assert cb('vector3-static-zero')==b'\0'*12;assert struct.unpack('<ff',cb('constructor-speed-literal'))==(0.029999999329447746,0.5)
slots={'ea0bfb0':0x6793b4c,'e9f6db8':0x62e9340,'e9d1038':0x5b9ce68,'ea0c1b0':0x679cae0,'ea0c198':0x679c714,'ea24898':0x6ba7db0,'ea0c140':0x679ad18,'ea0c258':0x67a0454,'ea0c0f8':0x6799a4c}
for slot,a in slots.items():assert (struct.unpack('<Q',cb('slot-'+slot))[0]&0xffffffffffffff)-bias==a
prevpath=root/'public/reference/native-combat/angela-s1-effective-range.json';prev=json.loads(prevpath.read_text());guide=bytes.fromhex(prev['captures']['s1-effective-managed-guide-update']['bytesHex']);vector=bytes.fromhex(prev['captures']['s1-effective-managed-vector-operators']['bytesHex']);u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in[(0x679c000,0x2000),(0x6793000,0x1000),(0xc329000,0x2000),(0x2000000,0x2000)]:u.mem_map(a,n)
u.mem_write(0x679cae0,cb('indicator-select'));u.mem_write(0x6793b4c,guide);u.mem_write(0xc329cb4,vector)
def sf(i,v):u.reg_write(UC_ARM64_REG_S0+i,struct.unpack('<I',struct.pack('<f',v))[0])
def gf(i):return struct.unpack('<f',struct.pack('<I',u.reg_read(UC_ARM64_REG_S0+i)))[0]
fixtures=[]
for x,z in[(0,0),(.3,.4),(.6,.8),(1,0),(-.7,.2),(2,0)]:
 u.reg_write(UC_ARM64_REG_SP,0x2001000);u.mem_write(0x2001028,struct.pack('<f',z));u.reg_write(UC_ARM64_REG_X19,0x2000000);sf(8,11000);sf(12,x);u.emu_start(0x679d390,0x679d3b4);dx,dy,dz=struct.unpack('<3f',u.mem_read(0x2001030,12));reference=[10,1.2,-10]
 for i,v in enumerate(reference+[dx,dy,dz]):sf(i,v)
 u.emu_start(0xc329ce4,0xc329cf0);fixtures.append({'preparedX':x,'preparedZ':z,'guideRaw':11000,'nativeOffset':[dx,dy,dz],'reference':reference,'nativeCandidate':[gf(i)for i in range(3)]})
branches=[]
for distance,new,old in[(0,11000,10000),(.1,11000,10000),(5000,11000,10000),(9900,11000,10000),(9800,11000,10000),(9801,11000,10000),(11000,11000,11000),(11001,11000,11000),(12000,11000,13000)]:
 sf(1,distance);u.reg_write(UC_ARM64_REG_X21,new);u.reg_write(UC_ARM64_REG_X20,old);u.reg_write(UC_ARM64_REG_X8,0x3dcccccd);u.reg_write(UC_ARM64_REG_PC,0x6793d34)
 for _ in range(20):
  pc=u.reg_read(UC_ARM64_REG_PC)
  if pc in[0x6793d50,0x6793dd0]:break
  u.emu_start(pc,0,count=1)
 else:raise AssertionError(hex(pc))
 branches.append({'distanceRaw':distance,'guideRaw':new,'oldGuideRaw':old,'nativeRescale':pc==0x6793d50})
out={'schema':1,'dependencies':{str(prevpath.relative_to(root)):sha(prevpath.read_bytes())},'authority':'Passive retained installed managed bytes checked against recovered IL2CPP image; isolated host ARM64 arithmetic only.','conclusion':{'preparedTouchOffsetClosed':True,'conditionalReferencePlusOffsetClosed':True,'touchInvokesExtensionRefreshEstablished':False,'universalWorldClickClampClosed':False,'upstreamPreparedInputMappingClosed':False},'touchChain':'650840c OnSkillButtonDrag ordinary manager-mode0 path6508a18..38→e9f6db8 MoveSkillCursorInScene62e9340→e9d1038 SkillLinkerComponent.SelectSkillTarget5b9ce68→ea0c1b0 SkillControlIndicator.SelectSkillTarget679cae0, with update flagw2=1. Joystick cancel/mode conditions and camera/strategy transforms precede the prepared-input boundary.','sourceBranch':'Source14210 ReadySkill appointType108=2 andtargetRule151=30 bypass special31/42/46 and select679d380..3b0. Guide getter6ba7db0 is independent from commit threshold. Float32 offset=(preparedX*(guideRaw/1000),0,preparedZ*(guideRaw/1000)). Source minimum offset220=0 makes679c714 no-op.','state':'679cbd8..bf4 snapshots prepared input1c0/1c4, flags1c8/1bc and auxiliary1cc/1d0/1d4. Reference getter679b628 supplies s15/s14/s13.679d604..608 stores offsetc0/c4/c8;679d65c..684 prepares normalized direction110 and delta11c withY0.679d6c0..6d8 sets pending15c=1, referencef8/fc/100, accumulator104=Vector3.zero and161=1. Full per-frame interpolation is separate.','freshState':'Constructor67a10f0 andClear678dbe4 setc0 andcc toVector3.zero; ctor alsozerosf8,104,110,11c via retained staticzero bytes. Fresh memory/clear is not an initialized ready-skill world target. Ctor154=.03f,158=.5f are retained arithmetic controls, not a fresh world point.','positionConsumer':'RefreshPos6799a4c requires13c active, baseReadySkill128 nonnull, pending15c andindicatorType109!=3; reads fresh reference679b628 and adds offsetc0, writescc/d0/d4, applies679ad18 beyond-distance function. SourcebeyondVisualfalse returns candidate unchanged. It clears15c at6799b84. This is a conditional immediate reference+offset contract, not proofeverydrag invokesRefreshPos. LateUpdate has a distinct interpolation/flag consumer6796d0c..70ac; its timing/flags are not collapsed into immediate assignment.','extensionRefresh':'Verified ea0bfb0 callers6ba7b88/6ba7bac lieinsideIncAtkRangeExt6ba79b4:6ba7a44..54 snapshots oldGetGuideRange into w21;6ba7a58..60 addsdelta to138;refresh getsoldrangeasw1. Slot!=0 branchcallsrefresh ifnot skipped w2flag. Thus old guide is local saved range, not an uninitialized persistent indicator field.','refreshBranches':'At6793d34..dcc: ifdistanceRaw<=.1 norescale; else ifdistanceRaw>float32(newGuide), rescale. Otherwise rescale only ifnewGuide>oldGuide andfloat32(distanceRaw+200)>float32(oldGuide). Equalradius withunchangedrange stays unchanged. Insideexpansion is range-extension refresh behavior, not touch input clamping.','limits':['Prepared axis may already include camera/strategy transformations. No universal unit-disc restriction is inferred; fixture2 demonstrates no clampinside the selected multiply branch.','Source base row/overrides and managed extension remain caller-qualified. Reference selection is supplied explicitly.','Ready/default target initialization, all touch routes, per-frame interpolation completion, final world→command conversion and live S1 context remain unclosed.','No Game/UI edits; no target native calls, writes, hooks or input.'],'isolatedPreparedFixtures':fixtures,'isolatedRefreshBranchFixtures':branches,'sourceCode':code,'captures':caps}
p=root/'public/reference/native-combat/angela-s1-touch-preview.json';p.write_text(json.dumps(out,indent=2)+'\n');h=sha(p.read_bytes());(root/'src/native-angela-touch-preview-profile.ts').write_text('// Generated; prepared-input and conditional refresh scopes only.\nexport const NATIVE_ANGELA_TOUCH_PREVIEW = '+json.dumps({'guideRaw':11000,'commitThresholdIsSeparate':True,'universalClampClosed':False,'proofSha256':h,'proofUrl':'/reference/native-combat/angela-s1-touch-preview.json'},separators=(',',':'))+' as const;\n');print(h)
