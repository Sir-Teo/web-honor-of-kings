#!/usr/bin/env python3
"""Conditional original S3 ordinary emission/install proof. Host-only; no target access."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');raw=(REC/'libunity-valid.so').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
with (REC/'libunity-valid.so').open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def evidence(name,a,n):
 b=data(a,n);c=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);c.skipdata=True
 return dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in c.disasm(b,a)])
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segments:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
 u.mem_map(0x40000000,0x100000);u.mem_map(0x50000000,0x10000);u.reg_write(UC_ARM64_REG_FPCR,0);return u
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
inputsPath=ROOT/'public/reference/native-projectiles/angela-s3-lod4-inputs.json';authored=json.loads(inputsPath.read_text());initial=authored['preparedMeshSubset']['constantInitialInputs']
transformPath=ROOT/'public/reference/native-projectiles/angela-s3-particle-transform.json';transform=json.loads(transformPath.read_text());stage=transform['ageFreshInitialStage'];assert stage['stageStartSize']==f32(11*f32(1.6)) and stage['stageStartLifetime']==24
instancePath=ROOT/'public/reference/native-projectiles/angela-s3-instance-arithmetic.json';instance=json.loads(instancePath.read_text())
selected=next(x for x in authored['particleRenderers']if x['sourceParticleIdentity']==authored['preparedMeshSubset']['particleIdentity']);system=selected['sourceParticleFields'];emission=authored['preparedMeshSubset']['emission'];b0=emission['m_Bursts'][0]
assert selected['enabledModules']==['InitialModule','EmissionModule'] and system['lengthInSec']==10 and system['prewarm'] is False and system['moveWithTransform']==0 and system['scalingMode']==2
assert initial['maxNumParticles']==1 and not initial['size3D'] and not initial['rotation3D']
for name,value in [('startLifetime',15),('startSpeed',0),('startSize',11),('startRotation',0)]:assert initial[name]['mode']==0 and initial[name]['scalar']==value
assert emission['m_BurstCount']==1 and b0['time']==0 and b0['cycleCount']==1 and b0['probability']==1 and b0['countCurve']['minMaxState']==0 and b0['countCurve']['scalar']==1
assert emission['rateOverTime']['scalar']==0 and emission['rateOverDistance']['scalar']==0 and initial['startColor']['minMaxState']==0
assert [initial['startColor']['maxColor'][k]for k in 'rgba']==[1,.9189655184745789,.875,.777999997138977]
# Exact original emission kernel with only the authored constant burst populated.
def burst(previous,current):
 u=machine();put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));state=0x40000000;cfg=state+0x1000;out=state+0x2000;b=cfg+0x50
 put(state+0xc,'<4I',1,2,3,4);put(cfg+0x48,'<I',1);put(b+8,'<f',0);put(b+0x14,'<H',0);put(b+0x1c,'<f',1);put(b+0x30,'<I',1);put(b+0x34,'<f',.01);put(b+0x38,'<f',1)
 for r,v in [(UC_ARM64_REG_X0,state),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,cfg),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_LR,state+0xf0000)]:u.reg_write(r,v)
 for r,v in [(UC_ARM64_REG_S0,previous),(UC_ARM64_REG_S1,current),(UC_ARM64_REG_S2,10)]:u.reg_write(r,struct.unpack('<I',struct.pack('<f',v))[0])
 u.emu_start(0x15f6228,state+0xf0000,count=10000)
 return dict(previousTimeSeconds=f32(previous),currentTimeSeconds=f32(current),systemDurationSeconds=10,burstCount=u.reg_read(UC_ARM64_REG_X0),continuousCount=struct.unpack('<Q',u.mem_read(out,8))[0])
bursts=[burst(*v)for v in [(0,0),(0,.016),(.016,.032),(0,1e-8),(0,10)]];assert [b['burstCount']for b in bursts]==[0,1,0,1,1]
# Exact native ordinary initializer, before downstream shape/module integration.
# Construct only the declared constant inputs and source constructor emission multipliers.
def birth(color=0xffffffff,translation=(0,0,0),full=False):
 u=machine();put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));ps=0x40000000;pr=ps+0x1000;da=ps+0x3000;job=ps+0x5000;temp=ps+0x6000;mat=ps+0x7000;sp=0x5000f000
 put(ps+0x58,'<Q',pr);put(job,'<QQQ',ps,temp,temp+0x100);put(temp+0x2c,'<f',10)
 for off,val in [(0x20,24),(0x40,0),(0xa0,stage['stageStartSize']),(0xc0,1),(0xe0,1),(0x100,0),(0x120,0),(0x140,0),(0x160,0)]:put(pr+off+0xc,'<f',val)
 rgba=[1,.9189655184745789,.875,.777999997138977];put(pr+0x88,'<4f',*rgba);put(pr+0x1a0,'<16I',*range(1,17));put(pr+0x1e0,'<I',color);put(pr+0x1e4,'<4f',1,1,1,0);put(pr+0x208,'<ff',1,float('inf'))
 put(mat,'<16f',1,0,0,0,0,1,0,0,0,0,1,0,*translation,1)
 for i,off in enumerate(range(8,0x7c8,0x20)):put(da+off,'<Q',ps+0x10000+i*0x100)
 # Real disabled-module pointer shapes, not incidental reads of ELF address0.
 for i,off in enumerate(range(0x730,0x7d0,8)):put(pr+off,'<Q',ps+0x30000+i*0x100)
 put(da+0x18,'<Q',4);put(da+0x7d8,'<B',1)
 # Source guard initialization15b2c18 supplies the exact eight128 lanes.
 put(0x1d78690,'<B',1);put(0x1d78680,'<8H',*([128]*8));put(sp,'<QQQB',temp+0x100,temp+0x200,temp+0x300,1)
 for r,v in [(UC_ARM64_REG_X0,job),(UC_ARM64_REG_X1,temp+0x400),(UC_ARM64_REG_X2,0),(UC_ARM64_REG_X3,temp+0x500),(UC_ARM64_REG_X4,mat),(UC_ARM64_REG_X5,da),(UC_ARM64_REG_X6,0),(UC_ARM64_REG_X7,temp+0x600),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_LR,ps+0xf0000)]:u.reg_write(r,v)
 u.emu_start(0x15b20ac,ps+0xf0000 if full else 0x15b2c38,count=100000)
 def lane(off,kind='f'):
  p=struct.unpack('<Q',u.mem_read(da+off,8))[0];return struct.unpack('<'+kind,u.mem_read(p,4))[0]
 word=lane(0x368,'I')
 return dict(emissionColorMultiplierWord=hex(color),syntheticInitialPositionMatrixTranslation=list(translation),stopStage='ordinary-initializer-return-zero-time-fixture'if full else'initial-channel-install-before-shape-and-module-integration',initialSize=lane(0x2a8),reciprocalLifetime=lane(0x3e8),initialPosition=[lane(o)for o in [8,0x28,0x48]],initialDirectionChannels68_88_a8=[lane(o)for o in [0x68,0x88,0xa8]],initialAxis=[lane(o)for o in [0x188,0x1a8,0x1c8]],initialRotation=lane(0x1e8),rawGuard3c8=lane(0x3c8),packedColorWord=word,rgbaBytes=list(word.to_bytes(4,'little')),allTimeInputsZero=True)
births=[birth(),birth(0x80808080),birth(translation=(2,3,4)),birth(full=True)];assert births[0]['rgbaBytes']==[255,234,223,198];assert births[0]['initialPosition']==[0,0,0];assert births[0]['initialSize']==stage['stageStartSize'];assert births[2]['initialPosition']==[2,3,4]
code=[evidence(*v)for v in [
 ('positive ordinary update and burst count',0x15a2ce8,0x40),('ordinary birth invocation',0x15a2db8,0x20),('ordinary max-count clamp',0x15a3970,0x90),('ordinary initializer call and input setup',0x15a3a30,0x98),('ordinary default white color emission multiplier',0x15ccfc0,0x90),('default multiplier literal',0x14f5e0,16),('default lifetime multiplier literal',0x15ac98,8),('constant curve evaluator',0x159d820,0x24),('ordinary initializer entry input binding',0x15b20ac,0xc8),('emission multiplier capture',0x15b2170,0x140),('position velocity zero guard installation',0x15b2324,0x68),('lifetime multiplier and reciprocal store',0x15b23e0,0x7c),('size constant evaluate and store',0x15b2480,0x24),('ordinary packed color multiplier',0x15b2918,0x44),('rounded packed color static128 initialization',0x15b2c00,0x38),('shape disabled branch',0x15b2c38,0x44),('birth count kernel',0x15f6228,0x780),('burst probability and constant count',0x15f5fc8,0x260)]]
proof=dict(schemaVersion=1,authority='Retained original12.1.1.6 Unity source instructions and host-only ARM64 Unicorn FPCR0 fixtures; no target operations or current particle observation.',unitySha256=sha(raw),dependencies={n:dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for n,p in [('authoredInputs',inputsPath),('particleTransform',transformPath),('instanceArithmetic',instancePath)]},sourceIdentities=dict(particle=selected['sourceParticleIdentity'],renderer=selected['renderer']['identity'],authoredEnabledModules=selected['enabledModules']),selectedProfile=dict(lodChoice=4,systemDurationSeconds=10,constantLifetimeAfterAgeStage=24,constantSizeAfterAgeStage=stage['stageStartSize'],constantSpeed=0,startDelay=0,prewarm=False,maxParticles=1,burstTime=0,burstCount=1,burstCycles=1,burstProbability=1,rateOverTime=0,rateOverDistance=0,simulationSpaceRaw=0,scalingModeRaw=2,enabledModules=['Initial','Emission']),ordinaryBirth=dict(updateRva='0x15a2d18',countKernelRva='0x15f6228',allocatorRva='0x15a394c',initializerRva='0x15b20ac',differentFromBatchInitializer='0x15a3b1c',initialSnapshotStopRva='0x15b2c38',sourceDefaultEmissionColorWord='0xffffffff',sourceDefaultSizeSpeedLifetimeMultipliers=[1,1,1],roundedBirthColorProduct='t=particleByte*emissionByte+128; output=(t+(t>>8))>>8',meshWriterProductIsDifferent='particleByte*(meshByte+1)>>8',sourceRngMayAdvance=True),burstFixtures=bursts,initialInstallFixtures=births,code=code,admitted=dict(conditionalFirstBurstCount=True,conditionalInitialChannelInstall=True,conditionalPreparedInstance=True,ordinaryUpdateEndState=False,pooledReuse=False,liveParticle=False,actualLOD=False),limits=['Fresh system, no particles, no inherited initial overrides or emit multipliers are explicit preparation conditions; not inferred from a pooled Play call.','Burst count is source-bound for first interval0→positive within system duration10. Helper is not a reusable scheduler; RNG advancement is not reproduced.','Prepared snapshot is at initial-channel installation before shape/module integration. Intra-frame birth age, ordinary-update end state, subsequent aging and active transform/cache policy remain caller-owned.','Identity initial-position matrix selected in ordinary allocation when raw simulation-space selector0; emitter cache still explicitly supplied and not constructed by this helper.','Source17.6 size/lifetime24 stage and packed color are conditional source values, not screenshot fitting or current native observations.'])
out=ROOT/'public/reference/native-projectiles/angela-s3-fresh-particle.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
profile=dict(proofUrl='/reference/native-projectiles/angela-s3-fresh-particle.json',proofSha256=digest,sourceVersion='12.1.1.6',lodChoice=4,systemDurationSeconds=10,startSize=11,startLifetime=15,startSpeed=0,scaling=stage['scaling'],rgbaFloat32=[1,.9189655184745789,.875,.777999997138977],rgbaBytes=births[0]['rgbaBytes'],snapshotStage='initial-channel-install-before-shape-and-module-integration',ordinaryUpdateEndStateAdmitted=False,liveParticleObserved=False)
(ROOT/'src/native-angela-s3-fresh-particle-profile.ts').write_text('// Generated by tools/extraction/build_angela_s3_fresh_particle.py.\nexport const NATIVE_ANGELA_S3_FRESH_PARTICLE_PROFILE = '+json.dumps(profile,separators=(',',':'))+' as const;\n');print(out,digest)
