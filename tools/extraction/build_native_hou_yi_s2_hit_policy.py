#!/usr/bin/env python3
"""Correct Afterglow source interval labels and execute shared native clock/history guards."""
from pathlib import Path
import json,hashlib,struct,re
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');R=REF/'recovered';sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text())
basePath=ROOT/'public/reference/native-combat/hou-yi-s2.json';base=load(basePath);assert base['configuredHitPolicy']['triggerIntervalMs']==300 # Historical wrong label retained, explicitly superseded below.
priorPath=ROOT/'public/reference/native-combat/angela-s1-hit-cadence.json';prior=load(priorPath);assert prior['defaults']['capturedWords']==[66,0,30,0]
g=load(ROOT/'public/reference/native-combat/skill-damage-types.json');child=next(p for p in g['programs']if p['key']=='59820797ab9fa604');tracks=[t for t in child['tracks']if t['index']in[4,5,10]]
for t in tracks:
 p={p['name']:p['value']for p in t['events'][0]['properties']};assert 'triggerInterval'not in p and p['TriggerActorInterval']==300 and p['CollideMaxCount']==1
lib=R/'gamecore-live-executable/libGameCore-live-code.so';blob=lib.read_bytes();manifest=load(lib.parent/'manifest.json');assert sha(blob)==manifest['derivedSha256']
with lib.open('rb')as f:ss=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
def cadence(updates):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2f48000,0x2000),(0x4a4e000,4096),(0x4ae5000,4096),(0x4ad0000,4096),(0x49b0000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2f48dac,data(0x2f48dac,0x248));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));read=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 c=0x200000;t=0x201000;actor=0x202000;ctx=0x203000;action=0x204000;key=0x205000;ret=0x100000;work=0x100010;nop=0x100020
 for a in[ret,work,nop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4a4e9c8,nop),(0x4ae51b8,work),(0x4ad0058,nop),(c+0x250,actor),(c+0xc8,t),(ctx,action),(0x49b0c30,key),(key,key),(action+0x1d0,key)]:Q(a,v)
 W(c+0x258,7);W(actor+0xc,7);W(c+0xd0,0);B(c+0x337,1);W(c+0x324,66)
 calls=[]
 def hook(cpu,a,n,d):
  if a==work:calls.append(read(c+0x314))
 u.hook_add(UC_HOOK_CODE,hook);result=[]
 for now,eligible in updates:
  B(c+0xc4,0 if eligible else 1);before=len(calls)
  for reg,v in[(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,ctx),(UC_ARM64_REG_W2,now),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
  u.emu_start(0x2f48dac,ret,count=20000);result.append({'eventRelativeMs':now,'eligible':eligible,'workerInvoked':len(calls)>before,'accumulatorAfter':read(c+0x318),'previousAfter':read(c+0x310)})
 return {'updates':[{'relativeMs':a,'eligible':b}for a,b in updates],'results':result}
clockFixtures=[cadence(s)for s in [[(0,True),(65,True),(66,True),(132,True),(198,True),(200,True)],[(33,True),(99,True),(165,True),(200,True)],[(0,True),(200,True),(200,True),(200,True)],[(10,False),(100,False),(150,True),(200,True)],[(200,True)],[(0,True),(50,False),(100,True),(150,False),(200,True)]]]
def history(now,last,count):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2f4c000,4096),(0x4ac5000,4096),(0x200000,0x10000),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2f4cdec,data(0x2f4cdec,0x1b4));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 c=0x200000;t=0x201000;actor=0x202000;handle=0x203000;times=0x204000;counts=0x205000;lookup=0x100010;ret=0x100000
 for a in[lookup,ret]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4ac53c8,lookup),(handle,actor),(c+0xc8,t),(c+0x1f0,times),(c+0x1d0,counts)]:Q(a,v)
 W(t+0x19c,1);W(c+0x32c,300);W(c+0x314,now);W(actor+0x34,42)
 if last is not None:W(times+4,last);W(counts+4,count)
 def hook(cpu,a,n,d):
  if a==lookup:
   found=last is not None;W(cpu.reg_read(UC_ARM64_REG_X3),0 if found else -1);cpu.reg_write(UC_ARM64_REG_W0,int(found))
 u.hook_add(UC_HOOK_CODE,hook);out=[]
 for start in[0x2f4cdec,0x2f4ce60]:
  for reg,v in[(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
  u.emu_start(start,ret,count=10000);out.append(bool(u.reg_read(UC_ARM64_REG_W0)))
 return{'eventRelativeMs':now,'lastAcceptedRelativeMs':last,'acceptedCount':count,'intervalReject':out[0],'countReject':out[1]}
historyFixtures=[history(*q)for q in [(0,None,0),(0,0,1),(66,0,1),(132,0,1),(198,0,1),(200,0,1),(300,0,0),(301,0,0),(301,0,1)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM);code=[]
for name,a,n in [('template cadence default store',0x3512b24,0x1dc),('both schema parameter binding',0x2f54aec,0x14c),('component first reset',0x2f475ac,0x30),('component ordinary cadence',0x2f48dac,0x248),('per-target interval reject',0x2f4cdec,0x74),('per-target accepted count reject',0x2f4ce60,0x140),('accepted accounting',0x2f51820,0x180),('Duration one-event runner',0x2d1f39c,0x39c),('wrapper unchanged relative clock',0x2f57128,0x60)]:
 b=data(a,n);code.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'instructions':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
deps={}
for name,path in [('baseHistorical',basePath),('cadenceDefaults',priorPath),('beamClock',ROOT/'docs/native-beam-clock.json'),('trackOrder',ROOT/'public/reference/native-combat/age-track-order.json'),('graph',ROOT/'public/reference/native-combat/skill-damage-types.json')]:deps[name]={'path':str(path.relative_to(ROOT)),'sha256':sha(path.read_bytes())}
proof={'schemaVersion':2,'authority':'Original HouYi16920 source tracks + common registered template/cadence/runner/history native code and host original instructions. No active cast or target invocation.','supersedes':{'historicalProof':'/reference/native-combat/hou-yi-s2.json','sha256':sha(basePath.read_bytes()),'incorrectField':'configuredHitPolicy.triggerIntervalMs=300','correction':'300 is uppercaseTriggerActorInterval, per-target acceptance spacing. Omitted lowercasetriggerInterval remains constructor66. Historical bytes are retained but this field label is retracted.','authoritativeTSFields':['queryIntervalMs66','perTargetIntervalMs300']},'dependencies':deps,'tracks':tracks,'defaults':prior['defaults'],'policy':{'queryIntervalMs':66,'perTargetIntervalMs':300,'perTargetAcceptedLimit':1,'totalAcceptedLimitRaw':-1,'candidateBudget':32,'damageChildWindowMs':[500,700],'damageEventRelativeWindowMs':[0,200],'endInclusive':True,'forceQueryOnLeave':False,'firstEligibleQueryImmediate':True,'firstOvershootAddedToAccumulator':False,'catchUpLoop':False,'historyPerTrack':True},'binding':{'clock':'Track2d1f6ec reads eventstart30; ordinary path(current>=start)2d1f708 passes current−start w2 to eventvirtuald0. Wrapper2f57128 forwards w2 unchanged→component2f48dac. This is eventrelative, not root/button time.','window':'Shared Duration runner2d1f4f8..504 usesstart+length>=current; equality staysactive. Crossingend removes beforeordinary update. No sourceleaveworker becauseomitted2a3 constructorfalse. Enter mayoccur beforecrossingend test; that alone doesnot forceworker.','totalLimit':'Constructor3512c04 setsw8=−1;3512c3c writesomittedDurationCollideMaxTotalCount1a0. Selectedper-targetcount1 must notbeconvertedintooneglobalhit cap.','fields':'Template140→component324 queryinterval;template148→component32c targetinterval. Source no random/attack-speed-factor/realtime overrides in ordinary admitted branch.','first':'First337true clears andcallsworker synchronously, jumpspastaccumulator, stores actual eligible eventrelative now310; no initialovershootcarry.','later':'acc318+=now−previousEligible310;>=66 causesoneworker andsubtracts66 once. No catchuploop. Ineligibleupdate returns beforepreviousclockstorage.','history':'2f4cdec rejects existingtarget when signed32(now314−last)<=component32c300.2f4ce60 independentlyrejects counts>=template19c1. Counters/timestampsupdateonlyafteraccepted combine dispatch,notHPsuccess,workeroroverlap.','independentTracks':'Outertrack4 andinnertrack10 are distinct Duration events with embeddedcomponents/counters; caller must instantiate separatestates and preserve native candidate/dispatchgates. Shared profile does not combine their target sets.'},'clockFixtures':clockFixtures,'historyFixtures':historyFixtures,'code':code,'emulation':{'hostOnly':True,'targetInvocations':0,'clock':'Original2f48dac. Workerhook records invocation only; logger/publish no-op underexplicitfixtures.','history':'Original2f4cdec/ce60. Lookuphook supplies explicit prepared dictionarypresent/index0/missing. No candidate/geometry dispatch simulated.'},'limits':['These are worker scheduling and two rejection stages, not full candidate ordering/rolefilter/budget/combine success.','Native child startup/time origin/action speed/pause/cancellation remain caller-owned source admission.','No guessedfixednumberofhurtsevents. With eligiblecalls local0,66,132,198 allfourqueriesoccur, but targetcap1 preventsrepeataccepteddispatch withinonecomponent.','No slowpercent/group/duration helper inferred here.','No Game/UI edits or playback work.']}
out=ROOT/'public/reference/native-combat/hou-yi-s2-hit-policy.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());module=ROOT/'src/native-hou-yi-s2-hit-policy.ts';module.write_text(re.sub(r"sha256:'[0-9a-f]{64}'","sha256:'"+digest+"'",module.read_text(),count=1));print(out,digest)
