#!/usr/bin/env python3
"""Exact selected event-free wrap8 clock source/host fixtures. No process access."""
import hashlib,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');path=rec/'libunity-valid.so';f=path.open('rb');e=ELFFile(f);segments=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()};sha=lambda b:hashlib.sha256(b).hexdigest();cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
def read(a,l):
 s=next(s for s in segments if s['p_vaddr']<=a and a+l<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(l)
def code(n,a,l):
 b=read(a,l);return {'name':n,'rva':hex(a),'length':l,'sha256':sha(b),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,a)]}
sourcePath=root/'public/reference/native-combat/angela-s1-animation.json';source=json.loads(sourcePath.read_text());clip=source['retainedSourceClip'];rawPath=rec/'hero-animations/angela-Spell1-92c7f84a00d4941f.raw.json';raw=json.loads(rawPath.read_text());assert sha(rawPath.read_bytes())==clip['source']['rawTypetreeSha256']and raw['m_Events']==[]
f32=lambda n:struct.unpack('<f',struct.pack('<f',n))[0];speed=source['fixtures'][2]['hostArm64CalculatedSpeed'];stop=f32(clip['stop']);assert clip['start']==0
uc=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
def ensure(a,l):
 for page in range(a&~4095,(a+l+4095)&~4095,4096):
  if page not in pages:uc.mem_map(page,4096);pages.add(page)
for a,l in [(0x13a75a0,0x6f0),(0x13a6ed4,0xd4),(0x13a7c90,0x134),(0xa3702c,0x128),(0x2aeded,0x19),(0x15a378,8)]:ensure(a,l);uc.mem_write(a,read(a,l))
for a,l in [(0x100000,4096),(0x200000,0x10000),(0x300000,4096),(0x400000,0x10000)]:ensure(a,l)
uc.reg_write(UC_ARM64_REG_TPIDR_EL0,0x300000)
def word(a,n):uc.mem_write(a,struct.pack('<I',n))
def ptr(a,n):uc.mem_write(a,struct.pack('<Q',n))
def sf(a,n):uc.mem_write(a,struct.pack('<f',n))
def sd(a,n):uc.mem_write(a,struct.pack('<d',n))
def getf(a):return struct.unpack('<f',uc.mem_read(a,4))[0]
def getd(a):return struct.unpack('<d',uc.mem_read(a,8))[0]
def run(a):
 uc.reg_write(UC_ARM64_REG_SP,0x40fff0);uc.reg_write(UC_ARM64_REG_X30,0x100000);uc.emu_start(a,0x100000,count=10000)
state=0x200000;wrapper=0x201000
# Complete initializer (clip-null material setup branch) independently exposes its unconditional clock writes.
initializers=[]
for entry in [0,.63,123.456789]:
 uc.mem_write(state,bytes(0x200));sf(state+0x80,0);sf(state+0x84,stop);sd(state+0x38,4.25);sd(state+0x40,-10)
 uc.reg_write(UC_ARM64_REG_X0,state);uc.reg_write(UC_ARM64_REG_X1,0x202000);uc.reg_write(UC_ARM64_REG_X2,0);uc.reg_write(UC_ARM64_REG_W3,8);uc.reg_write(UC_ARM64_REG_W4,1);uc.reg_write(UC_ARM64_REG_D0,struct.unpack('<Q',struct.pack('<d',entry))[0]);run(0x13a7c90)
 assert getd(state+0x38)==0 and getd(state+0x40)==entry
 initializers.append({'entrySampleClockSeconds':entry,'nativeUnwrapped':getd(state+0x38),'nativeWrapped':getf(state+0x30),'nativeLastClock':getd(state+0x40),'qualification':'Complete initializer executed with null clip material branch; clock writes are unconditional in either material branch. Selected valid clip installation is separately conditional.'})
# Speed setter copies selected positive wrap8 speed to public4c and effective50.
ptr(wrapper+8,state);uc.mem_write(state+0x60,struct.pack('<H',0x302));uc.reg_write(UC_ARM64_REG_X0,wrapper);uc.reg_write(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',speed))[0]);run(0xa3702c);assert getf(state+0x4c)==speed and getf(state+0x50)==speed
setter={'requestedSpeed':speed,'nativePublic4c':getf(state+0x4c),'nativeEffective50':getf(state+0x50),'wrap8NoAutoStopBound54':'+Infinity'if getf(state+0x54)==float('inf')else getf(state+0x54)}
fixtures=[]
def capture(label,entry,steps,initialUnwrapped=0):
 uc.mem_write(state,bytes(0x200));sd(state+0x40,entry);sd(state+0x38,initialUnwrapped);sf(state+0x30,min(stop,max(0,initialUnwrapped)));sf(state+0x4c,speed);sf(state+0x50,speed);sf(state+0x54,float('inf'));sf(state+0x80,0);sf(state+0x84,stop);word(state+0x6c,8);uc.mem_write(state+0x60,struct.pack('<H',0x302));now=entry
 for index,delta in enumerate(steps):
  before={'lastSampleClockSeconds':getd(state+0x40),'unwrappedClipTimeSeconds':getd(state+0x38),'wrappedClipTimeSeconds':getf(state+0x30)};now+=delta
  uc.reg_write(UC_ARM64_REG_X0,state);uc.reg_write(UC_ARM64_REG_X1,0x203000);uc.reg_write(UC_ARM64_REG_D0,struct.unpack('<Q',struct.pack('<d',now))[0]);run(0x13a75a0)
  fixtures.append({'label':label,'index':index,'before':before,'currentSampleClockSeconds':now,'nativeLastClock':getd(state+0x40),'nativeUnwrapped':getd(state+0x38),'nativeWrapped':getf(state+0x30),'nativeEffectiveSpeed':getf(state+0x50),'nativeFlags':struct.unpack('<H',uc.mem_read(state+0x60,2))[0]})
capture('first-update',.63,[0,1/60,.017,.033,0]);capture('long',100,[1/60]*72);capture('large-clock',1e12,[1/60,.017,.1]);capture('underflow',0,[2**-150,2**-150,2**-149])
increment=f32(speed*f32(.016));capture('exact-upper-bound',0,[.016,1e-9],stop-increment);capture('already-clamped',10,[.02,.1],stop+1);capture('rounded-before-stop',0,[0],stop-2**-26)
assert next(x for x in fixtures if x['label']=='exact-upper-bound'and x['index']==0)['nativeUnwrapped']==stop
module=root/'src/native-angela-s1-clock.ts';jump=read(0x2aedfd,9);assert jump[8]==0
proof={'schemaVersion':1,'authority':'Retained Unity selected clock/setter/initializer source and complete ordinary host ARM64 execution. No native process calls, reads, hooks or timing observations.','sourceLibrarySha256':sha(path.read_bytes()),'helper':{'path':str(module.relative_to(root)),'sha256':sha(module.read_bytes())},'helperImports':[{'path':n,'sha256':sha((root/n).read_bytes())}for n in ['src/native-angela-s1-animation.ts','src/native-angela-s1-animation-profile.ts']],'dependencies':{},'selectedClip':{'curveUrl':clip['url'],'curveSha256':clip['sha256'],'start':0,'stop':stop,'rawTypetreeSha256':sha(rawPath.read_bytes()),'sourceEventCount':0,'ordinaryPlaybackSpeed':speed,'wrapMode':8},'code':[code(n,a,l)for n,a,l in [('speed setter public and effective fields',0xa3702c,0x128),('full ordinary state update',0x13a75a0,0x6f0),('fresh state clock initialization',0x13a7c90,0x134),('CrossFade enable timestamp refresh',0x138f64c,0x28)]],'wrapDispatch':{'jumpRva':'0x2aedfd','bytesHex':jump.hex(),'baseRva':'0x13a7628','index8Offset':0,'selectedTarget':'0x13a7628','comparison':'unwrappedDouble < floatStartDouble → start; else > floatStopDouble → stop; else Float32(unwrappedDouble). Exact equality is within the interval.'},'clockContract':{'previousTimestamp':'Fresh initializer writes supplied entry global/sample double to40; disabled→enabled CrossFade refreshes40 from the entry global time. Caller supplies that chosen entry clock. First update is not implicitly delta0; it depends on currentClock−entryClock.','increment':'Update always writes current absolute double sample timestamp40. delta32=Float32(currentDouble−previous40Double). increment32=Float32(effectiveSpeed50Float32*delta32). If increment compares equal0, no unwrapped/wrapped clip-time write occurs. Otherwise newUnwrappedDouble=previous38Double+double(increment32).','speed':'Selected positive wrap8 setter copies incoming Float32 speed to requested4c and effective50. Wrap4 ping-pong/reverse/other effective speed changes are outside helper.','clamp':'Wrap8 jump targets13a7628; unwrappedDouble is retained beyond clip end, displayed30 clamps to stop. Wrap8 bypasses the wrap0/1 automatic end-fade block, so clock stepping alone does not disable the state or return to Idle.','callbacks':'Selected proof/helper requires event-free state flags bit7clear and no external time writers/callbacks. Source original Spell1 has empty serialized events; current native clip/flags/controller installation remains separate.','callerAuthority':'Caller supplies monotonic double sample clocks and guards queued entry/no interruption; no native cadence, global time synchronization or AGE leave is inferred.'},'initializerFixtures':initializers,'speedSetterFixture':setter,'fixtures':fixtures,'emulation':{'completeInitializer':True,'completeSpeedSetter':True,'completeOrdinaryStateUpdate':True,'calleeStubs':0,'nativeTargetCalls':0},'admission':{'conditionalSelectedClockArithmetic':True,'wrap8EndpointStrictness':True,'currentNativeClockOrController':False,'nativeCadence':False,'AGELeaveOrIdleRecovery':False},'limits':['Exact authenticated ordinary14200 Spell1, unchanged speed/window, event-free state and no external time writer/interruption only.','Caller-supplied browser clocks remain a browser choice; replacing per-step arithmetic does not prove native event/cadence alignment.','Native FPCR/flush/exception controls are not observed. IEEE binary32 nearest-even host execution is the admitted arithmetic model.','Initializer fixtures use its null material branch; unconditional clock stores are also retained across the valid-clip branch. No current native clip equality is inferred from those fixtures.','After source AGE leave/controller Stop this clock helper cannot be continued without a separate lifetime/policy admission.']}
for n in ['native-combat/angela-s1-animation.json','native-combat/angela-s1-animation-entry.json','native-hero-animation/legacy-crossfade.json']:
 file=root/'public/reference'/n;proof['dependencies'][n]={'url':'/reference/'+n,'sha256':sha(file.read_bytes())}
out=root/'public/reference/native-hero-animation/angela-s1-clock.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());(root/'src/native-angela-s1-clock-profile.ts').write_text('// Generated by tools/extraction/build_native_angela_s1_clock.py.\nexport const NATIVE_ANGELA_S1_CLOCK_SOURCE = '+json.dumps({'url':'/reference/native-hero-animation/angela-s1-clock.json','sha256':digest},indent=2)+' as const;\n');print(digest)
