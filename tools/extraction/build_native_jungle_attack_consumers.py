#!/usr/bin/env python3
"""Selected function-index consumer fixtures and ordinary HitDuration parameter join."""
from pathlib import Path
import json,sys,hashlib,struct
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'));from angela_death_static import read,e
sha=lambda b:hashlib.sha256(b).hexdigest();gp=ROOT/'public/reference/native-jungle-combat/attack-programs.json';graph=json.loads(gp.read_bytes());cap=ROOT/'public/reference/native-combat/angela-s1-hit-cadence.json';instant=ROOT/'public/reference/native-combat/angela-s1-amount.json';rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for x in s.iter_relocations()};assert rel[0x4b37f18]==0x36ada5c
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);ranges=[]
for name,addr,n in [('one-based parameter index conversion',0x2aabb48,0xb8),('exact indexed function selector',0x36ada5c,0x90),('instant native function copy',0x2aabf5c,0x40)]:
 b=read(addr,n);ranges.append(dict(name=name,rva=hex(addr),bytes=n,sha256=sha(b),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in cs.disasm(b,addr)]))
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x36ad000,4096);u.mem_write(0x36ada90,read(0x36ada90,0x4c));u.mem_map(0x600000,4096);u.mem_map(0x700000,4096);fixtures=[]
for cid,row in graph['combines'].items():
 fs=row['astSkillFuncInfo_bytes']['elements'];data=bytearray(4096)
 for i,f in enumerate(fs):struct.pack_into('<h',data,0xb8+i*176,f['nSkillFuncType'])
 u.mem_write(0x700000,bytes(data));u.mem_write(0x6000b0,struct.pack('<Q',0x700000))
 for index,f in enumerate(fs):
  if f['nSkillFuncType']not in[0,1,2]:continue
  u.reg_write(UC_ARM64_REG_X21,0x600000);u.reg_write(UC_ARM64_REG_W19,index);u.reg_write(UC_ARM64_REG_W20,f['nSkillFuncType']);u.emu_start(0x36ada90,0x36adadc,count=40);result=u.reg_read(UC_ARM64_REG_X0);assert result==0x700000+0xb8+176*index;fixtures.append(dict(combineId=int(cid),effectParamIndex=index+1,functionType=f['nSkillFuncType'],nativeFunctionIndex=index,nativePointerOffset=result-0x700000))
# Invalid unsigned index exits before row dereference/instrumentation.
for index in [4,0xffffffff]:
 u.reg_write(UC_ARM64_REG_X21,0x600000);u.reg_write(UC_ARM64_REG_W19,index);u.reg_write(UC_ARM64_REG_W20,0);u.emu_start(0x36ada90,0x36adadc,count=40);assert u.reg_read(UC_ARM64_REG_X0)==0;fixtures.append(dict(nativeIndexUnsigned=index,nativeNull=True))
# Only the actual12 ordinary primary skills are selected for the query consumer subset.
primary={a['slots'][0]['skillId']for a in graph['actors']if a['slots']};ordinaryPrograms={k for r in graph['roots']if r['skillId']in primary for k in r['reachablePrograms']};queries=[]
for p in graph['programs']:
 if p['key']not in ordinaryPrograms:continue
 for t in p['tracks']:
  if t['eventClass']!='AGE::HitTriggerDuration':continue
  for ev in t['events']:
   props={v['name']:v['value']for v in ev['properties']if 'name'in v};assert props['triggerInterval']in[500,1000]
   for k in ['triggerIntervalAtkSpeedFactor','bRandomTriggerInterval','realtimeUpdateParam','bTriggerWhenLeave']:assert k not in props
   queries.append(dict(programKey=p['key'],track=t['index'],event=ev['index'],startMs=ev['startMs'],endMs=ev['startMs']+ev['durationMs'],intervalMs=props['triggerInterval'],perTargetIntervalMs=props['TriggerActorInterval'],targetActorCount=props['TriggerActorCount'],collideMaxCount=props['CollideMaxCount']))
proof=dict(schemaVersion=1,authority='Exact configured source graph + original native indexed-selector tail fixtures and shared unchanged HitTriggerDuration source consumer; no target execution.',dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [gp,cap,instant]],pointerFixups={'0x4b37f18':'0x36ada5c'},code=ranges,fixtures=fixtures,queryEvents=queries,contracts=dict(functionIndex='Positive effectParamIndex is converted by SUB W2,W8,#1;36ada5c checks unsignedindex<=3, row+b0 nonnull, signed16 function type at row+b8+176index matches expected. Matching returns that exactrecord; mismatch takes instrumentation call thennull, not a by-type fallback.',defaults='Shared source instant constructor initializes SkillFuncType0/effectParamIndex−1. Nonpositive index takes first-by-type route36ad990. The helper requires exact combine-prefab identity, static unchanged event, admitted conditions/no replacement. It does not evaluate buff predicates or claim successful HP.',queryClock='Same AGE::HitTriggerDuration schema/full-template bind2f54a40 copies authored template140→component324. Zero attack-speedadjuster/random/realtime/leave defaults are pinned by shared proof. First eligible update invokes once without adding overshoot; later relative deltas accumulate, >=authored interval invokes once and subtracts once; inclusive event end, crossing end leaves without query.',timing='Caller supplies integer local action time. Native root action rate, AI repeat requests, scheduling/first child delta, actor target selection/current bodyshape and accepted HP outcomes remain separate. Tempest authored query505 precedes SpawnObject513; no synthesized query actor/early hit is admitted.'),implementation=[dict(path=p,sha256=sha((ROOT/p).read_bytes()))for p in ['src/native-jungle-attacks.ts','tools/extraction/build_native_jungle_attacks.py','tools/extraction/build_native_jungle_attack_consumers.py']],emulation=dict(originalInstructionTail=True,calleeStubs=0,targetCalls=0,qualification='Matching-index body begins after tracing/instrumentation prefix, stops before epilogue; rejects out-of-range before dereference. Type-mismatch instrumentation and whole context setup are not stubbed/emulated.'),admission=dict(configuredGraph=True,preparedFunctionIndex=True,preparedQueryWorkerClock=True,nativeAiCadence=False,effectiveDamageOrHp=False))
out=ROOT/'public/reference/native-jungle-combat/attack-consumers.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),'fixtures',len(fixtures),'ordinaryQueries',len(queries))
