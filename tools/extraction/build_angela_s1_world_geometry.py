#!/usr/bin/env python3
"""Conditional original mode1 full world geometry with explicit camera/cache/particle inputs."""
from pathlib import Path
import math,json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');raw=(REC/'libunity-valid.so').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
with(REC/'libunity-valid.so').open('rb')as f:segs=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def code(name,a,n):
 b=data(a,n);c=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);c.skipdata=True
 return dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in c.disasm(b,a)])
paths={k:ROOT/'public/reference/native-projectiles'/n for k,n in [('stretched','angela-s1-stretched-geometry.json'),('frame','particle-camera-frame.json'),('clip','particle-mode1-size-clip.json')]};prior=json.loads(paths['stretched'].read_text());uv=prior['sourceRoute']['cutoutUv']
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
def fixture(view,matrix,position,velocity,coefficients,guard=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segs:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
 u.mem_map(0x40000000,0x100000);u.mem_map(0x50000000,0x100000);u.reg_write(UC_ARM64_REG_FPCR,0);rd=0x40000000;cfg=rd+0x1000;ps=rd+0x2000;pa=rd+0x3000;colors=rd+0x4000;out=rd+0x5000;tls=rd+0x6000;heap=rd+0x30000;vp=rd+0x90000;mp=rd+0x92000;params=rd+0x94000
 put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));put(vp,'<16f',*view);put(mp,'<16f',*matrix);put(params+0x44,'<16f',*view)
 for r,x in [(UC_ARM64_REG_X0,rd),(UC_ARM64_REG_X1,vp),(UC_ARM64_REG_X2,rd+0x91000),(UC_ARM64_REG_X3,mp),(UC_ARM64_REG_X4,rd+0x91000),(UC_ARM64_REG_SP,0x500ff000),(UC_ARM64_REG_LR,rd+0xff000)]:u.reg_write(r,x)
 u.emu_start(0x15e93a4,rd+0xff000,count=100000)
 # Exact depth-row producer arithmetic, using explicit source base-camera view==effective view.
 for r,x in [(UC_ARM64_REG_X3,mp),(UC_ARM64_REG_X19,rd),(UC_ARM64_REG_X23,params)]:u.reg_write(r,x)
 u.reg_write(UC_ARM64_REG_S6,struct.unpack('<I',struct.pack('<f',view[6]))[0]);u.reg_write(UC_ARM64_REG_S17,struct.unpack('<I',struct.pack('<f',view[2]))[0]);u.emu_start(0x15e9078,0x15e90e4,count=1000)
 put(rd+0x120,'<3f',1,1,1);put(rd+0x12c,'<4f',*coefficients);put(cfg,'<H',1);put(cfg+0x14,'<f',1.2);put(cfg+0x45,'<B',1)
 for i,off in enumerate(range(8,0x7c8,0x20)):
  p=rd+0x10000+i*0x100;put(pa+off,'<Q',p)
  if off==0x2a8:put(p,'<4f',*([.85]*4))
  if off==0x3c8:put(p,'<4f',*([guard]*4))
  if off in [8,0x28,0x48]:put(p,'<4f',*([position[[8,0x28,0x48].index(off)]]*4))
  if off in [0x68,0x88,0xa8]:put(p,'<4f',*([velocity[[0x68,0x88,0xa8].index(off)]]*4))
 put(pa+0x18,'<Q',1);put(cfg+0xf0,'<BB',1,1);put(cfg+0xf4,'<16f',*uv);result={}
 def hook(uc,a,n,d):
  nonlocal heap
  scalar=lambda i:struct.unpack('<4f',int(uc.reg_read(UC_ARM64_REG_Q0+i)).to_bytes(16,'little'))[0]
  if a==0x1a81eac:put(uc.reg_read(UC_ARM64_REG_X0),'<Q',heap);heap+=0x10000;uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
  if a==0x1a7f3ec:result['depthDot']=scalar(5)
  if a==0x1a7f43c:result['radiusBeforeRatio']=scalar(1)
  if a==0x1a7f45c:result.update(clipRatio=scalar(22),halfSizeX=scalar(25))
  if a==0x1a7f8ac:result['cameraVelocity']=[scalar(i)for i in [7,6,5]]
  if a==0x1a7f924:result['cameraHead']=[scalar(i)for i in [18,17,19]];result['lengthFactor']=scalar(16)
  if a==0x1a7f944:result['cameraTail']=[scalar(i)for i in [21,17,5]]
  if a==0x1a7fa14:result.update(head=[scalar(i)for i in [4,3,2]],tail=[scalar(i)for i in [6,7,16]],halfWidth=[scalar(i)for i in [24,26,27]])
  if a==0x1a7f0c4:
   base=uc.reg_read(UC_ARM64_REG_X19);soa=struct.unpack('<144f',uc.mem_read(base+0x560,576));result['positions']=[[soa[i*12+k*4]for k in range(3)]for i in range(12)];uc.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for r,x in [(UC_ARM64_REG_X0,out),(UC_ARM64_REG_X1,rd),(UC_ARM64_REG_X2,cfg),(UC_ARM64_REG_X3,ps),(UC_ARM64_REG_X4,pa),(UC_ARM64_REG_X5,colors),(UC_ARM64_REG_SP,0x500ff000),(UC_ARM64_REG_LR,rd+0xff000),(UC_ARM64_REG_TPIDR_EL0,tls)]:u.reg_write(r,x)
 u.emu_start(0x1a7e94c,rd+0xff000,count=100000)
 # Actual default interleaved UV0 branch from the original cutout staging/footer.
 cutoutPointer=u.reg_read(UC_ARM64_REG_X26);uvOut=rd+0xa0000;scratch=rd+0xa1000;uv0=[]
 for i in range(12):
  for r,x in [(UC_ARM64_REG_X14,cutoutPointer),(UC_ARM64_REG_X5,cutoutPointer+0x300+i*16),(UC_ARM64_REG_X13,0),(UC_ARM64_REG_X20,uvOut+0x1c),(UC_ARM64_REG_X4,uvOut),(UC_ARM64_REG_X3,0),(UC_ARM64_REG_X19,scratch),(UC_ARM64_REG_X7,scratch),(UC_ARM64_REG_X6,scratch),(UC_ARM64_REG_X11,scratch+0x100),(UC_ARM64_REG_X16,36),(UC_ARM64_REG_S0,0x3f800000)]:u.reg_write(r,x)
  u.emu_start(0x1a83a2c,0x1a83aa4,count=200);uv0.append(list(struct.unpack('<2f',u.mem_read(uvOut+0x1c,8))))
 result['defaultInterleavedUv0']=uv0
 return dict(inputs=dict(worldToCamera=list(map(f32,view)),simulationToWorld=list(map(f32,matrix)),position=list(map(f32,position)),velocity=list(map(f32,velocity)),sizeClipCoefficients=list(map(f32,coefficients)),sourceCacheScale154=[1,1,1],ordinaryBaseViewEqualsEffective=True,rawParticleGuard3c8=f32(guard)),depthCoefficients=list(struct.unpack('<4f',u.mem_read(rd+0xe0,16))),**result)
identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def rotateX(a,t=(2,3,-18),scale=1):
 c=math.cos(math.radians(a))*scale;s=math.sin(math.radians(a))*scale;return [scale,0,0,0,0,c,s,0,0,-s,c,0,*t,1]
def rotateY(a,t):
 c=math.cos(math.radians(a));s=math.sin(math.radians(a));return [c,0,-s,0,0,1,0,0,s,0,c,0,*t,1]
fixtures=[]
for view,m,p,v in [(identity,identity,[0,0,2],[-.01,0,0]),(rotateX(42),rotateY(0,[5,2,7]),[2,3,4],[-.1,.2,.03]),(rotateX(42),rotateY(45,[-8,0,12]),[0,0,-.217],[0,0,-.01]),(rotateX(19),rotateY(-33,[4,-2,8]),[1,2,3],[-.05,.1,.02]),(rotateX(-33,scale=.5),rotateY(17,[3,2,-4]),[1,-2,3],[.1,.2,.3]),(rotateX(42,scale=2),identity,[2,3,4],[.4,-.3,-.2]),([1,0,0,0,0,1,0,0,0,0,-1,0,1,2,3,1],rotateY(-45,[-2,1,4]),[3,2,1],[-.2,.1,.3])]:
 fixtures.append(fixture(view,m,p,v,[0,0,0,100000]))
# Actual authored bounds under explicit prepared width/far produce a source-inactive clip fixture.
fixtures.append(fixture(rotateX(42),rotateY(45,[-8,0,12]),[0,0,-.217],[0,0,-.01],[-0.,-.4769899547100067,0,0]))
for depth,guard in [(-.1,0),(0,0),(.1,0),(-1e-8,0),(-2,99),(-2,100),(-2,101)]:
 fixtures.append(fixture(identity,identity,[0,0,depth],[-.01,0,0],[-0.,-.4769899547100067,0,0],guard))
fixtures.append(fixture(identity,identity,[1,2,-.1],[0,0,0],[-0.,-.4769899547100067,0,0]))
fixtures.append(fixture(identity,identity,[1,2,-18],[-.1,.2,.03],[-.1,-.5,0,0]))
fixtures.append(fixture(rotateX(42),rotateY(45,[-8,0,12]),[.13,.27,1.7],[0,0,0],[-0.,-.4769899547100067,0,0]))
fixtures.append(fixture(identity,identity,[0,0,0],[0,0,0],[-0.,-.4769899547100067,0,0]))
proof=dict(schemaVersion=1,authority='Original12.1.1.6 ordinary CPU mode1 instructions; exact host ARM64 FPCR0 full-writer fixtures with prepared camera/cache/particle inputs. No target invocation or live-render claim.',unitySha256=sha(raw),dependencies={k:dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for k,p in paths.items()},sourceContract=dict(ordinaryBaseViewEqualsEffective=True,worldToCamera='Camera.worldToCameraMatrix source storage; supplied effective and base view coincide in the selected ordinary caller.',simulationToWorld='Explicit selected source cache matrix3c; cacheScale154unit required.',pointTransform='Translation-first FMA in z,y,x order. This differs from linear-then-add translation.',cameraInverse='Source normalized inverse C=inv(V), then mode1 normalized inverse D=inv(C). XYZ only; opaque fourth SIMD lanes omitted.',velocity='Precompose original V basis with simulation M basis, then multiply prepared summed particle velocity. Do not substitute D for original V in this stage.',cameraHead='Transform source world head with D and its derived translation, using translation-first FMA.',worldTail='Transform source camera tail with C, using translation-first FMA.',defaultUv0='Default interleaver1a83a2c reads staged cutout UV at180/190; footer flipsfalse, scales1, offsets0 preserve authored values and writes UV0 atvertex+1c/+20 (default stride36).',worldHalfWidth='Source clipped/guarded halfSizeX only multiplies the perspective-facing width. Tail factor still uses original .85 size; do not uniformly rescale the segment. Original C columns0/1 then map width using native multiply/FMA.',depth='Separate original base-V rowZ times M depth coefficients; source productY,FMAx,FMAz,then translated coefficient.'),fixtures=fixtures,code=[code(*x)for x in [('ordinary prepared camera basis data',0x15e93a4,0x254),('source depth row builder',0x15e9054,0x90),('mode1 view emitter precomposition',0x1a7ee88,0x238),('source world point and size',0x1a7f210,0x98),('source camera velocity position and width',0x1a7f834,0x1e0),('final cutout coordinates',0x1a7fa14,0x84),('default cutout UV0 footer transform and write',0x1a83a2c,0x7c)]],admitted=dict(preparedOrdinaryWorldGeometry=True,sourceInactiveSizeClip=True,sourceActiveSizeClip=True,sourceGuardWidthSuppression=True,defaultCutoutUv0=True,emitterCacheConstruction=False,particleSimulation=False,activeNativeLOD=False,liveDraw=False),limits=['Prepared camera matrix, emitter cache, scale154unit, current particle position/velocity and clipping width/far inputs are explicit. No active-camera or actual current-particle observation is inferred.','Only non-freeform ordinary source flags, unchanged .85 size/1.2 length, zero velocity/camera-velocity scale, disabled texture-sheet rotation/size3D and source cutout are covered.','Active clipping and raw guard are source-bound: guard>=100 gives zero width, with unchanged tail. Zero/near/behind depth and zero velocity fixtures remain finite; no fallback quad or skipped-draw inference.','Source inverse fallback/singular matrix branch is rejected. Index prefix/winding are source-bound independently; active batch count remains unobserved.'])
out=ROOT/'public/reference/native-projectiles/angela-s1-world-geometry.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());print(out,digest)
(ROOT/'src/native-angela-s1-world-geometry-profile.ts').write_text('// Generated guarded prepared-world geometry proof.\nexport const NATIVE_ANGELA_S1_WORLD_GEOMETRY_PROOF='+json.dumps(dict(url='/reference/native-projectiles/angela-s1-world-geometry.json',sha256=digest),separators=(',',':'))+' as const;\n')
