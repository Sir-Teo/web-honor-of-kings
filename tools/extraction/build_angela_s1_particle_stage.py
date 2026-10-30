#!/usr/bin/env python3
"""All-five original base fly AGE scaling/defaults and conditional fresh PS inputs."""
from pathlib import Path
import json,hashlib,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest();f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
class Image:
 def __init__(self,path):
  self.path=path;self.raw=path.read_bytes()
  with path.open('rb')as f:self.segments=[(dict(s.header),s.data())for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
 def data(self,a,n):return next(b[a-h['p_vaddr']:a-h['p_vaddr']+n]for h,b in self.segments if h['p_vaddr']<=a and a+n<=h['p_vaddr']+len(b))
 def code(self,name,a,n):
  b=self.data(a,n);return{'name':name,'image':self.path.name,'rva':hex(a),'sha256':sha(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)]}
core=Image(ref/'recovered/gamecore-live-executable/libGameCore-live-code.so');unity=Image(ref/'recovered/libunity-valid.so')
paths=[root/'public/reference/native-projectiles/angela-s1-fly-admission.json',root/'public/reference/native-projectiles/angela-s3-particle-transform.json',root/'public/assets/native/projectiles/angela-s1/manifest.json',root/'public/reference/native-projectiles/particle-initial-color.json'];admission,s3,manifest,color=[json.loads(p.read_text())for p in paths];branches=[]
for b in admission['branches']:
 raw=(ref/'volume-0'/(b['programKey']+'.bin')).read_bytes();assert sha(raw)==b['sourceSha256'];t=b['flyTrack'];event=t['events'][0];props={p['name']:p['value']for p in event['properties']};assert b['default14200FlyAdmitted']and props['targetId']==2 and props['applyActionSpeedToParticle']is False
 for p in event['properties']:
  o=p['sourceByteOffset']+5;v=bytes.fromhex(p['rawHex']);assert raw[o:o+len(v)]==v
 assert not any(k in props for k in ['scaling','rootScale','particleScaleGrow','particleScaleGrowAffectedByProperty','particleScaleGrowAffectedByEnergy'])
 branches.append({'branch':b['branch'],'programKey':b['programKey'],'sourceSha256':sha(raw),'trackIndex':t['index'],'event':event,'baseAdmitted':True,'omittedScaling':True,'omittedRootScale':True})
assert len(branches)==5
# Execute exact constructor default block and complete zero-growth producer with synthetic handles.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in[(0x3513000,0x1000),(0x102c000,0x2000),(0x2c8a000,0x2000),(0x2000000,0x10000),(0x3000000,0x10000)]:u.mem_map(a,n)
u.mem_write(0x3513f10,core.data(0x3513f10,0x9c));u.mem_write(0x102c000,core.data(0x102c000,0x2000));u.mem_write(0x2c8ad50,core.data(0x2c8ad50,0x368));u.reg_write(UC_ARM64_REG_X19,0x2000000);u.emu_start(0x3513f10,0x3513fac)
scaling=list(struct.unpack('<3f',u.mem_read(0x200010c,12)));rootScale=list(struct.unpack('<3f',u.mem_read(0x2000118,12)));assert scaling==rootScale==[1,1,1]
u.mem_write(0x2001000,struct.pack('<QI',0x2002000,1));u.mem_write(0x200200c,struct.pack('<I',1));u.mem_write(0x2002130,struct.pack('<Q',0x2003000));u.mem_write(0x2002138,struct.pack('<I',1));u.mem_write(0x200300c,struct.pack('<I',1));u.mem_write(0x2004010,struct.pack('<Q',0x2000000))
for r,v in[(UC_ARM64_REG_X0,0x2004000),(UC_ARM64_REG_X1,0),(UC_ARM64_REG_X2,0x2001000),(UC_ARM64_REG_SP,0x300f000),(UC_ARM64_REG_LR,0x9000000)]:u.reg_write(r,v)
u.emu_start(0x2c8ad50,0x9000000,count=2000);computedScale=struct.unpack('<f',struct.pack('<I',u.reg_read(UC_ARM64_REG_S0)))[0];assert computedScale==1
# Reuse the positively bound original cache routine, under explicit selector0.
def cached(chain):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for h,b in unity.segments:
  a=h['p_vaddr']&~4095;n=((h['p_vaddr']+h['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(h['p_vaddr'],b)
 u.mem_map(0x40000000,0x100000);u.mem_map(0x50000000,0x100000)
 def put(a,fmt,*xs):u.mem_write(a,struct.pack(fmt,*xs))
 ps=0x40000000;pr=ps+0x1000;st=ps+0x2000;da=ps+0x3000;h=ps+0x4000;t=ps+0x5000;pa=ps+0x6000;handle=ps+0x7000
 put(ps+0x48,'<QQQ',pr,st,da);put(pr+0x48,'<II',0,2);put(h+0x18,'<QQ',t,pa);put(pa,'<'+'i'*len(chain),*range(-1,len(chain)-1));put(handle,'<QI',h,len(chain)-1)
 for index,node in enumerate(chain):
  p=node['m_LocalPosition'];q=node['m_LocalRotation'];s=node['m_LocalScale'];put(t+48*index,'<12f',p['x'],p['y'],p['z'],0,q['x'],q['y'],q['z'],q['w'],s['x'],s['y'],s['z'],0)
 for r,v in[(UC_ARM64_REG_X0,ps),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_X2,handle),(UC_ARM64_REG_X3,handle),(UC_ARM64_REG_SP,0x500ff000),(UC_ARM64_REG_LR,0x400f0000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(0x159e0a8,0x400f0000,count=100000)
 return{'effectiveTransformSelector':0,'cachedMatrix3c':list(struct.unpack('<16f',u.mem_read(st+0x3c,64))),'cachedLossyScale148':list(struct.unpack('<3f',u.mem_read(st+0x148,12))),'cachedParticleScale154':list(struct.unpack('<3f',u.mem_read(st+0x154,12))),'finalRendererMatrix':False}
def packed(rgba):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x15f4000,0x2af000]:u.mem_map(a,0x2000);u.mem_write(a,unity.data(a,0x2000))
 u.mem_map(0x100000,0x5000);u.reg_write(UC_ARM64_REG_SP,0x104000);u.reg_write(UC_ARM64_REG_LR,0x103000);u.mem_write(0x100028,struct.pack('<4f',*rgba));u.mem_write(0x100038,struct.pack('<H',0))
 for r,v in[(UC_ARM64_REG_X0,0x100000),(UC_ARM64_REG_X1,0x101000),(UC_ARM64_REG_X2,0x102000)]:u.reg_write(r,v)
 u.emu_start(0x15f4438,0x103000,count=300);return list(int(u.reg_read(UC_ARM64_REG_Q0)).to_bytes(16,'little')[:4])
particles=[]
for prefab in manifest['prefabs']:
 byid={o['pathId']:o for o in prefab['objects']};transforms=[o for o in prefab['objects']if o['type']=='Transform'];goTransforms={t['data']['m_GameObject']['m_PathID']:t for t in transforms}
 for o in prefab['objects']:
  if o['type']!='ParticleSystem':continue
  d=o['data'];i=d['InitialModule'];go=d['m_GameObject']['m_PathID'];t=goTransforms[go];chain=[t]
  while chain[0]['data']['m_Father']['m_PathID']!='0':chain.insert(0,byid[chain[0]['data']['m_Father']['m_PathID']])
  assert all(t['data']['m_LocalScale']=={'x':1.0,'y':1.0,'z':1.0}for t in chain);assert d['scalingMode']==2 and d['moveWithTransform']==0
  for k in ['startSize','startSpeed','startLifetime','startColor']:assert i[k]['minMaxState']==0
  rgba=[i['startColor']['maxColor'][k]for k in'rgba'];renderer=next(x for x in prefab['objects']if x['type']=='ParticleSystemRenderer'and x['data']['m_GameObject']['m_PathID']==go)
  particles.append({'lod':prefab['registry']['suffix'],'fileKey':o['fileKey'],'fileSha256':sha((ref/'volume-0'/(o['fileKey']+'.bin')).read_bytes()),'particlePathId':o['pathId'],'rendererPathId':renderer['pathId'],'transformChain':[{'pathId':t['pathId'],**{k:t['data'][k]for k in['m_LocalPosition','m_LocalRotation','m_LocalScale','m_Father']}}for t in chain],'moveWithTransform':0,'scalingMode':2,'authoredStartSize':i['startSize']['scalar'],'authoredStartLifetime':i['startLifetime']['scalar'],'authoredStartSpeed':i['startSpeed']['scalar'],'freshStage':{'startSize':f32(i['startSize']['scalar']*scaling[0]),'startLifetime':f32(i['startLifetime']['scalar']*scaling[1]),'startSpeed':f32(i['startSpeed']['scalar']*scaling[2]),'particleLocalScale':[1,1,1]},'sourceStartColorFloat':rgba,'conditionalPackedInitialColor':packed(rgba),'rendererFields':{k:renderer['data'][k]for k in['m_RenderMode','m_RenderAlignment','m_LengthScale','m_VelocityScale','m_CameraVelocityScale','m_MinParticleSize','m_MaxParticleSize']},'conditionalTransformCache':cached([t['data']for t in chain])})
assert next(p for p in particles if p['lod']=='_LOD4')['conditionalPackedInitialColor']==[204,204,204,155]
code=[core.code('template default scaling/rootScale constructor',0x3513f10,0x9c),core.code('complete ordinary scale producer',0x2c8ad50,0x368),core.code('template scaling to Info ac',0x2c89048,0x44),core.code('computed Info.scale and dynamicScale1',0x2c894a8,0x30),core.code('rootScale to Info d0',0x2c89b60,0x44)]
proof={'schemaVersion':1,'authority':'All-five exact original base fly AGE properties, shared source-bound template factory/managed Info/cache consumers and host-only native arithmetic. No active particle observation.','dependencies':{str(p.relative_to(root)):sha(p.read_bytes())for p in paths},'branches':branches,'defaults':{'scaling':scaling,'rootScale':rootScale,'computedInfoScale':computedScale,'dynamicScale':1,'constructorLiteral':{'rva':'0x102dc50','bytesHex':core.data(0x102dc50,16).hex()},'binding':'Shared TriggerParticle template/factory and registered managed Info offsets are inherited from S3 particle-transform proof. Constructor3513f40 stores q2 at100 (itslastlane supplies scalingX10c) and unitq1at110 (scalingY/Z,rootScaleX/Y);120stores1(rootZ).180/184 growths andoverridebits1f5 arezero. Exact complete2c8ad50 zero-growth source path returns1. Later dynamic property/context overrides remain excluded explicitly.'},'freshCache':'CPooledGameObjectScript→PoolObjectComponentsCache lazy initial-state validflag8 andarray10 from S3 proof cache startSize/lifetime/speed plus Transform.localScale. AGE callback5c29d9c..e28 multiplies those by Info.scalingXYZ. AllselectedS1defaults1 retain authoredinputs; separate rootScale andInfo.scale stages arealso1 on stated nooverride/zero-growthbranch. No missing1.6 multiplier is established.','particles':particles,'conclusion':{'allFiveBaseFlyScalingDefaultOne':True,'ordinaryInfoScaleOne':True,'freshLod4StartSize':0.8500000238418579,'ageSizeMultiplier':1,'ageRootMultiplier':1,'activeLodObserved':False,'finalBirthOrCurrentParticleProved':False,'finalBillboardSizeProved':False},'cacheScope':'Each sourcePS hasmoveWithTransform0 andscalingMode2. Hostfixtures execute159e0a8 with explicit effective selector0 andcomplete authoredroot→PS hierarchy. cached148and154areunit; cached3cbasisdoesnotgainhierarchyscale. Selector0isconditional, notrenamedsimulationSpace; activeeffective selector andactualparent/pool state remainunobserved. Renderer mode1/color/billboard/sorting/lengthScale/draw matrices remainseparate.','colorScope':'Constant source-startColor packing reuses exact Unity15f4438 bound inparticle-initial-color proof. LOD4[204,204,204,155] conditionalinitialbytes preserve existing sourceprofile. LOD3results areinitialpackedcolors only; their ColorModules/finalcurrentcolor are notpromoted to LOD4white-gradientadmission.','lodScope':'LOD4isexplicitcurrentbrowserchoice. AvailableLOD3hasauthoredsizes.4and1.4, recordedasdistinctsourceinputs, notadmittednativecaptureLOD. No source screenshot-fit multiplier.','code':code,'limits':['Ordinary14200basefly andabsence585510/585511/585512 follows retained fly-admission proof. No newtrackvisibility inference.','Fresh unchanged prefab cache, no dynamicAGEoverride/reset/poolmutation, successfulnormalcallback andexplicitselector0 areconditions.','Mode1billboard geometry/stretch/particleage/distribution/currentbirth/count/finalGPUstate areunclosed. No sharedGame/renderfiles edited.']}
p=root/'public/reference/native-projectiles/angela-s1-particle-stage.json';p.write_text(json.dumps(proof,indent=2)+'\n');h=sha(p.read_bytes());profile={'proofSha256':h,'proofUrl':'/reference/native-projectiles/angela-s1-particle-stage.json','scaling':scaling,'rootScale':rootScale,'infoScale':computedScale,'dynamicScale':1,'particles':[{k:p[k]for k in['lod','particlePathId','authoredStartSize','authoredStartLifetime','authoredStartSpeed','freshStage','sourceStartColorFloat','conditionalPackedInitialColor']}for p in particles],'scope':'conditional-fresh-cached-initial-stage','finalBirthOrCurrentParticleProved':False};(root/'src/native-angela-s1-particle-stage-profile.ts').write_text('// Generated source fresh inputs; not a current particle or final billboard size.\nexport const NATIVE_ANGELA_S1_PARTICLE_STAGE = '+json.dumps(profile,separators=(',',':'))+' as const;\n');print(h)
