#!/usr/bin/env python3
"""Bounded original native particle mode1 camera-size clipping; host-only, no target operations."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');raw=(REC/'libunity-valid.so').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
with(REC/'libunity-valid.so').open('rb')as f:segs=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def code(name,a,n):
 b=data(a,n);c=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);c.skipdata=True
 return dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in c.disasm(b,a)])
def uc():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segs:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
 u.mem_map(0x40000000,0x10000);u.reg_write(UC_ARM64_REG_FPCR,0);return u
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
def coeffFixture(minimum,maximum,width,far):
 u=uc();base=0x40000000;params=base+0x1000;out=base+0x2000;u.mem_write(params+0xe8,struct.pack('<f',far));u.reg_write(UC_ARM64_REG_Q0,int.from_bytes(struct.pack('<4f',minimum,maximum,0,0),'little'));u.reg_write(UC_ARM64_REG_S1,struct.unpack('<I',struct.pack('<f',width))[0])
 for r,v in [(UC_ARM64_REG_X23,params),(UC_ARM64_REG_X26,out),(UC_ARM64_REG_X19,out-0x12c)]:u.reg_write(r,v)
 u.emu_start(0x15e91c4,0x15e9208,count=200)
 return dict(input=dict(minimumParticleSize=f32(minimum),maximumParticleSize=f32(maximum),worldWidthAtFar=f32(width),farClip=f32(far)),coefficients=list(struct.unpack('<4f',u.mem_read(out,16))))
coeffs=[coeffFixture(*x)for x in [(0,.5,1000,1000),(0,.5,953.9799194335938,1000),(.1,.5,953.9799194335938,1000),(0,.1,20,100),(.05,.75,100,1000)]]
def clipFixture(depth,sizeX,sizeY,coefficients,guard=0):
 u=uc();base=0x40000000;rd=base+0x1000;stack=base+0x2000;u.mem_write(rd+0x12c,struct.pack('<4f',*coefficients));u.mem_write(stack+0x7c0,struct.pack('<4f',*([guard]*4)))
 def q(r,v):u.reg_write(UC_ARM64_REG_Q0+r,int.from_bytes(struct.pack('<4f',*([v]*4)),'little'))
 q(0,sizeX);q(20,sizeY);q(21,max(sizeX,sizeY));q(5,depth);q(7,.5);u.reg_write(UC_ARM64_REG_W9,0x42c80000);q(22,struct.unpack('<f',struct.pack('<I',0x358637bd))[0])
 for r,v in [(UC_ARM64_REG_X22,rd),(UC_ARM64_REG_X28,rd+0x12c),(UC_ARM64_REG_X19,stack)]:u.reg_write(r,v)
 u.emu_start(0x1a7f3ec,0x1a7f45c,count=200)
 read=lambda r:struct.unpack('<4f',int(u.reg_read(UC_ARM64_REG_Q0+r)).to_bytes(16,'little'))[0]
 return dict(input=dict(depthDot=f32(depth),sizeX=f32(sizeX),sizeY=f32(sizeY),coefficients=coefficients,rawGuard=f32(guard)),ratio=read(22),halfSizeX=read(25))
clips=[clipFixture(d,.8500000238418579,.8500000238418579,coeffs[i]['coefficients'],g)for d,i,g in [(-18,0,0),(-.1,0,0),(-18,2,0),(-18,1,0),(18,1,0),(-18,0,100),(-18,0,99)]]
assert clips[0]['halfSizeX']==f32(f32(.85)*.5) and clips[1]['halfSizeX']<clips[0]['halfSizeX'] and clips[2]['halfSizeX']>clips[0]['halfSizeX'] and clips[5]['halfSizeX']==0
proof=dict(schemaVersion=1,authority='Original12.1.1.6 native Unity instruction/registration paths, host-only ARM64 FPCR0 fixtures. No calls or reads on the native target.',unitySha256=sha(raw),cameraParams=dict(builderRva='0xcd17f8',suppliedEffectiveViewMatrixOffset='0x4',baseCameraViewMatrixOffset='0x44',worldToCameraGetterRva='0x947710',worldToCameraBodyRva='0xc9d6f4',nearClip=dict(nativeCameraOffset='0x464',paramsOffset='0xe4',getterRva='0x944088'),farClip=dict(nativeCameraOffset='0x468',paramsOffset='0xe8',getterRva='0x94410c'),orthographic=dict(nativeCameraOffset='0x523',paramsOffset='0xec',getterRva='0x9445f8'),worldWidthAtFar=dict(paramsOffset='0xe0',producerRva='0xcaee30',ordinaryCondition='nativeCamera+514==0',ordinaryMethod='Length of the difference of two ScreenToWorldPoint samples at farClip, same bottom-edge Y, horizontally clipped viewport endpoints.',screenToWorldGetterRva='0x947ecc',screenToWorldBodyRva='0xc9e2d0',customProjectionBranchUntraced=True)),rendererParams=dict(minimumParticleSizeOffset='0x28c',maximumParticleSizeOffset='0x290',copiedFrom='0x288',copiedMinimumOffset='0x4',copiedMaximumOffset='0x8'),coefficientProducer=dict(rva='0x15e91c4',scope='Perspective branch only',coefficients='[-min*width/far,-max*width/far,0,0] using source float32 operation order',renderDataOffset='0x12c'),clipConsumer=dict(rva='0x1a7f3ec',depth='Caller-supplied exact prepared RenderData+e0 dot position result; negative ordinary viewZ is expected for objects in front, but not synthesized here.',sizeEpsilonBits='0x358637bd',guardThreshold=100,formula='s=max(sizeX,sizeY,epsilon); lower=minCoeff*depth+minConstant; upper=maxCoeff*depth+maxConstant; radius=(lower>=0?max(s,lower)*.5:0); if upper>=0 radius=min(radius,upper*.5); ratio=radius/s; halfSizeX=(guard<100?sizeX*ratio:0)',inactiveConditionForAuthored='min=0, maxWorldDiameter>=max(sizeX,sizeY,epsilon), rawGuard<100; ratio=.5'),coefficientFixtures=coeffs,clipFixtures=clips,code=[code(*x)for x in [('named particle minimum size',0xafcd0c,0x20),('named particle maximum size',0xafcd7c,0x20),('named camera near',0x944088,0x20),('named camera far',0x94410c,0x20),('named camera orthographic',0x9445f8,0x20),('named worldToCamera getter',0x947710,0x30),('named ScreenToWorldPoint getter',0x947ecc,0x30),('particle camera-param builder view matrix',0xcd1808,0x40),('particle camera-param builder fields and supplied matrix',0xcd197c,0x48),('ordinary supplied-view caller',0xc7226c,0x1c),('render camera supplied view caller',0xca6a9c,0x20),('viewport far-width producer',0xcaee30,0x11c),('source renderer settings copy',0x15e8d20,0x58),('clip coefficients producer',0x15e917c,0x8c),('clip bounds consumer',0x1a7f3e4,0x78)]],admitted=dict(perspectiveCoefficientArithmetic=True,halfSizeClippingArithmetic=True,conditionalInactiveBranch=True,liveCameraParams=False,arbitraryCameraMatrixPort=False),limits=['World width, farClip and prepared depth are explicit inputs; no guessed FOV/aspect substitute or selected-camera observation.','The native custom-projection+514 branch and orthographic coefficient branch are not ported.','Camera matrix/normalized inverse round-trip remains separate from the closed typed view-matrix ownership and clipping coefficients.'])
out=ROOT/'public/reference/native-projectiles/particle-mode1-size-clip.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());print(out,digest)
(ROOT/'src/native-particle-mode1-size-clip-profile.ts').write_text('// Generated original perspective particle size-clipping proof.\nexport const NATIVE_PARTICLE_MODE1_SIZE_CLIP_PROOF='+json.dumps(dict(url='/reference/native-projectiles/particle-mode1-size-clip.json',sha256=digest),separators=(',',':'))+' as const;\n')
