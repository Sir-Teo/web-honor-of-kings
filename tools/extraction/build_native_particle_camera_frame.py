#!/usr/bin/env python3
"""Source normalized XYZ inverse and selected mode1 inverse round trip; host fixtures only."""
from pathlib import Path
import json,struct,hashlib,math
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
def fixture(v):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segs:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
 u.mem_map(0x40000000,0x10000);u.mem_map(0x50000000,0x10000);base=0x40000000
 put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 put(base+0x1000,'<16f',*v);put(base+0x2000,'<16f',*identity)
 for r,x in [(UC_ARM64_REG_X0,base),(UC_ARM64_REG_X1,base+0x1000),(UC_ARM64_REG_X2,base+0x3000),(UC_ARM64_REG_X3,base+0x2000),(UC_ARM64_REG_X4,base+0x4000),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_LR,base+0xf000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,x)
 u.emu_start(0x15e93a4,base+0xf000,count=100000);stored=list(struct.unpack('<16f',u.mem_read(base+0x40,64)))
 # Actual mode1 routine independently inverts the prepared inverse basis; stop before particle work.
 cfg=base+0x5000;ps=base+0x6000;pa=base+0x7000;colors=base+0x8000;put(base+0x120,'<3f',1,1,1)
 for r,x in [(UC_ARM64_REG_X0,base+0x9000),(UC_ARM64_REG_X1,base),(UC_ARM64_REG_X2,cfg),(UC_ARM64_REG_X3,ps),(UC_ARM64_REG_X4,pa),(UC_ARM64_REG_X5,colors),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_TPIDR_EL0,base+0xa000)]:u.reg_write(r,x)
 u.emu_start(0x1a7e94c,0x1a7ed48,count=100000)
 q=lambda r:list(struct.unpack('<4f',int(u.reg_read(UC_ARM64_REG_Q0+r)).to_bytes(16,'little')))
 return dict(inputWorldToCamera=list(struct.unpack('<16f',struct.pack('<16f',*v))),inverseStorage16=stored,inverseColumnsXYZ=[stored[i:i+3]for i in [0,4,8]],inverseTranslationXYZ=stored[12:15],mode1ReinverseColumnsXYZ=[q(i)[:3]for i in [27,0,28]])
matrices=[]
for angle,scale in [(0,1),(42,1),(19,1),(42,2),(-33,.5)]:
 co=math.cos(math.radians(angle))*scale;si=math.sin(math.radians(angle))*scale;matrices.append([scale,0,0,0,0,co,si,0,0,-si,co,0,2,3,-18,1])
matrices += [[1,.2,-.1,0,.3,.9,.4,0,-.2,.1,1.2,0,2,-3,8,1],[1,0,0,0,0,1,0,0,0,0,-1,0,1,2,3,1],[.6,.8,0,0,-.8,.6,0,0,0,0,1,0,-5,3,-17,1]]
fixtures=[fixture(m)for m in matrices]
dep=ROOT/'public/reference/native-projectiles/particle-mode1-size-clip.json'
proof=dict(schemaVersion=1,authority='Original retained12.1.1.6 Unity source, host-only ARM64 FPCR0 prepared-matrix fixtures. No target operations.',unitySha256=sha(raw),dependencies=dict(typedCameraParams=dict(url='/reference/native-projectiles/particle-mode1-size-clip.json',sha256=sha(dep.read_bytes()))),source=dict(preparerRva='0x15e93a4',inputViewMatrix='particleCameraParams+4',renderDataViewMatrix='0..30',renderDataNormalizedInverse='40..70',mode1ReinverseRange='0x1a7eb4c..0x1a7ed48',scaleAverageLiteralBits='0x3eaaaa9f',estimateBiasBits='0x3f804020',determinantThresholdBits='0x358637bd',matrixFourthLanes='SIMD storage lanes are not an affine bottom row: identity input produces inverse lane3=1 and translation lane15=-2 for this fixture. Only XYZ columns and translation are admitted.',inverseRule='Normalize basis by source average squared scale using exact FRSQRTE and bias; source cofactor FMA/determinant; inverse-normalized basis times original normalization; translation via separate negative product then two FMLS.'),fixtures=fixtures,code=[code(*x)for x in [('source particle camera frame preparation',0x15e93a4,0x254),('selected mode1 inverse frame preparation',0x1a7eb4c,0x200),('source view supplied by ordinary camera getter',0xc7226c,0x1c),('source view supplied by camera render context',0xca6a9c,0x20)]],admitted=dict(normalizedInverseXYZ=True,mode1BasisRoundTripXYZ=True,opaqueFourthLanes=False,fullWorldGeometry=False,selectedActiveCamera=False),limits=['Exact declared nondegenerate source inverse branch only; fallback195c230 is rejected, not approximated.','Prepared native view-matrix inputs are explicit; browser construction and active native camera remain separate.','Full mode1 camera/emitter precomposition and particle endpoint/width world mapping are the next separate edge.'])
out=ROOT/'public/reference/native-projectiles/particle-camera-frame.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());print(out,digest)
(ROOT/'src/native-particle-camera-frame-profile.ts').write_text('// Generated source inverse-frame XYZ proof only.\nexport const NATIVE_PARTICLE_CAMERA_FRAME_PROOF='+json.dumps(dict(url='/reference/native-projectiles/particle-camera-frame.json',sha256=digest),separators=(',',':'))+' as const;\n')
