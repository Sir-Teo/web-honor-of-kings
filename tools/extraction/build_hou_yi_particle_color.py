#!/usr/bin/env python3
"""Original native gradient/packed-module conditional fixtures with explicit prepared key storage."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];E=Path('/Users/teodev/Developer/hok-reference/recovered');P=E/'libunity-valid.so';raw=P.read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
with P.open('rb')as h:ss=[dict(s.header)for s in ELFFile(h).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def evidence(name,a,n):
 b=data(a,n);return {'name':name,'rva':hex(a),'sha256':sha(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)]}
profilePath=R/'public/reference/native-projectiles/hou-yi-basic-visual.json';profile=json.loads(profilePath.read_bytes());ps=next(x for x in profile['renderers']if x['identity'].startswith('8c73899'));g=ps['particleSystem']['ColorModule']['gradient']['maxGradient'];assert g['m_Mode']==0 and g['m_NumColorKeys']==2 and g['m_NumAlphaKeys']==3
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for s in ss:
 a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
u.mem_map(0x40000000,0x10000);u.mem_map(0x50000000,0x10000)
def put(a,fmt,*v):u.mem_write(a,struct.pack(fmt,*v))
mod=0x40000000;grad=mod+0x1000;color=mod+0x2000
for i in range(8):put(grad+i*16,'<4f',*[g['key'+str(i)][c]for c in 'rgba']);put(grad+0x80+i*2,'<H',g['ctime'+str(i)]);put(grad+0x90+i*2,'<H',g['atime'+str(i)])
put(grad+0xa0,'<BBB',g['m_NumColorKeys'],g['m_NumAlphaKeys'],g['m_Mode']);put(mod+0x20,'<Q',grad);put(mod+0x48,'<H',1)
fixtures=[];f=lambda v:struct.unpack('<f',struct.pack('<f',v))[0];sbits=lambda v:struct.unpack('<I',struct.pack('<f',v))[0]
for remaining in [1, .999,.995,.99,.9,.7,.3,.1,0,-.1,260/65535,1-260/65535,1-45875/65535]:
 for word in [0xffffffff,0xff47a9ff,0x7f123456]:
  put(color,'<I',word)
  for reg,v in [(UC_ARM64_REG_X0,mod),(UC_ARM64_REG_W1,123),(UC_ARM64_REG_X2,color),(UC_ARM64_REG_S0,sbits(remaining)),(UC_ARM64_REG_S1,sbits(1)),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_LR,0x4000f000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(reg,v)
  u.emu_start(0x15f4944,0x4000f000,count=20000);out=struct.unpack('<I',u.mem_read(color,4))[0];fixtures.append({'remainingLifetime':f(remaining),'initialLifetime':1,'inputPackedRgba':word,'outputPackedRgba':out,'rgbaBytes':list(out.to_bytes(4,'little'))})
proof={'sourceVersion':'12.1.1.6','unitySha256':sha(raw),'dependencies':{'visual':{'url':'/reference/native-projectiles/hou-yi-basic-visual.json','sha256':sha(profilePath.read_bytes())}},'selectedParticleIdentity':ps['particleSystemIdentity'],'gradient':g,'nativePreparedGradientLayout':{'rgbaFloatKeysOffset':0,'colorTimesU16Offset':128,'alphaTimesU16Offset':144,'colorCountOffset':160,'alphaCountOffset':161,'modeByteOffset':162,'serializedToNativeTransferInstallerProved':False},'source':{'colorModuleEntry':'0x15f4944','linearGradientEvaluator':'0xe88dc8','normalizedAge':'initialLifetime==0 ? 0 : max(float32(float32(initialLifetime-remainingLifetime)/initialLifetime),0)','gradientTime':'float32(normalizedAge*65535), separately clamp to active RGB/alpha endpoints','interpolation':'float32 FMA((next-prev), min(float32((time-prevTime)/max(nextTime-prevTime,Float32bits358637bd)),1), prev)','packing':'clamp0..1; separate float32 multiply255 then add.5; truncate; RGBA little-endian bytes','moduleColorMultiply':'inputByte*(gradientByte+1)>>8','rngSeedRelevantForSelectedSingleGradient':False},'code':[evidence('linear SIMD gradient with separate alpha keys',0xe88dc8,0x2b4),evidence('selected linear gradient packed evaluator',0x15f4438,0x424),evidence('remaining/initial age and module packed product',0x15f4944,0x1bc)],'hostFixtures':fixtures,'admission':{'explicitPreparedNativeGradientAndLifetimeArithmetic':True,'serializedNativeGradientInstaller':False,'ordinaryLiveParticleAgeProducer':False,'activeLod':False},'limits':['Host original ARM64 fixtures use explicit key storage matching native consumed layout. Serialized fields agree structurally but their loader/transfer is not promoted without a source installer.','Explicit remaining/initial lifetime inputs do not establish birth/reset/ordinary update age producer or current live state.','This helper is not a particle simulator or permission to skip ColorModule. Final mesh color multiplication remains separate.']}
out=R/'public/reference/native-projectiles/hou-yi-particle-color.json';out.write_text(json.dumps(proof,indent=2)+'\n');h=sha(out.read_bytes());(R/'src/native-hou-yi-particle-color-profile.ts').write_text('// Generated source fixture inputs.\nexport const NATIVE_HOU_YI_PARTICLE_COLOR_SOURCE = '+json.dumps({'url':'/reference/native-projectiles/hou-yi-particle-color.json','sha256':h})+' as const;\nexport const NATIVE_HOU_YI_PARTICLE_ALPHA_KEYS = '+json.dumps([[g['atime'+str(i)],g['key'+str(i)]['a']]for i in range(3)])+' as const;\n');print(h)
# Prepared geometry/material contract; source decoded positions are not promoted to native compressed-decode parity.
r=ps;m=profile['meshes'][r['mesh']];tri=[]
for line in (R/'public'/m['url'][1:]).read_text().splitlines():
 if line.startswith('f '):
  v=[int(x.split('/')[0])-1 for x in line[2:].split()];assert len(v)==3;tri.append([v[0],v[2],v[1]])
mat=next(v for v in profile['materials']if v['identity']==r['materials'][0]);texture=profile['textures'][mat['textureDependencies'][0]]
contract={'rendererIdentity':r['identity'],'meshIdentity':r['mesh'],'materialIdentity':r['materials'][0],'textureIdentity':mat['textureDependencies'][0],'positionNativeUnityPyDecoded':m['attributes']['positions'],'uv0':m['attributes']['uv0'],'meshColors':m['attributes']['colors'],'trianglesNative':tri,'transform':r['owner']['transform'],'initialModule':r['particleSystem']['InitialModule'],'emission':r['particleSystem']['EmissionModule'],'samplerRaw':texture['data']['m_TextureSettings'],'textureUrl':texture['png']['url'],'material':mat,'preparedGeometryOnly':True,'nativeCompressedMeshDecodeMatched':False}
(R/'src/native-hou-yi-prepared-visual-profile.ts').write_text('// Generated exact original6 LOD4 descriptors; native compressed mesh decode remains qualified.\nexport const NATIVE_HOU_YI_PREPARED_VISUAL = '+json.dumps(contract)+' as const;\n')
