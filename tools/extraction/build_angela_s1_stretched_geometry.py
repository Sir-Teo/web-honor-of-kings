#!/usr/bin/env python3
"""Original ordinary mode1 geometry, with explicit prepared identity working-frame fixtures."""
from pathlib import Path
import json,struct,hashlib,array
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');raw=(REC/'libunity-valid.so').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
with(REC/'libunity-valid.so').open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def evidence(name,a,n):
 b=data(a,n);c=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);c.skipdata=True
 return dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in c.disasm(b,a)])
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segments:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
 u.mem_map(0x40000000,0x100000);u.mem_map(0x50000000,0x100000);u.reg_write(UC_ARM64_REG_FPCR,0);return u
priorPath=ROOT/'public/reference/native-projectiles/particle-stream-subset.json';prior=json.loads(priorPath.read_text());uv=prior['geometryRoute']['cutoutSourceUv']
stagePath=ROOT/'public/reference/native-projectiles/angela-s1-particle-stage.json';stage=json.loads(stagePath.read_text())
# Exact source FRSQRTE vector opcode is exercised in a host loop. No Android code invocation.
loop=bytes.fromhex('1004c13c11daa16e3104813c421000f181ffff54c0035fd6')
assert loop[4:8]==data(0x1a7f8c0,4)
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x100000,4096);u.mem_write(0x100000,loop);source=0x20000000;output=0x30000000;byteCount=1<<26;u.mem_map(source,byteCount);u.mem_map(output,byteCount)
allMantissas=array.array('I',range(0x3f800000,0x40800000));u.mem_write(source,allMantissas.tobytes())
for r,v in [(UC_ARM64_REG_X0,source),(UC_ARM64_REG_X1,output),(UC_ARM64_REG_X2,len(allMantissas)),(UC_ARM64_REG_LR,0x100100),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
u.emu_start(0x100000,0x100100,count=30000000);native=array.array('I');native.frombytes(bytes(u.mem_read(output,byteCount)));table=[]
for i in range(512):
 binValues=native[i*32768:(i+1)*32768];assert min(binValues)==max(binValues);table.append(binValues[0])
estimate=dict(codeHex=loop.hex(),testedMantissas=len(allMantissas),all32768LowMantissaPatternsWithinEachBinIdentical=True)
del u,allMantissas,native,binValues
# Validate exponent scaling independently for every normal exponent and every table bin, low edge and high edge.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x100000,4096);u.mem_write(0x100000,bytes.fromhex(estimate['codeHex']));src=0x20000000;out=0x30000000;n=254*256*2;length=(n*4+4095)&~4095;u.mem_map(src,length);u.mem_map(out,length)
values=array.array('I',((e<<23)|(i<<15)|low for e in range(1,255)for i in range(256)for low in [0,32767]));u.mem_write(src,values.tobytes())
for r,v in [(UC_ARM64_REG_X0,src),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,n),(UC_ARM64_REG_LR,0x100100),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
u.emu_start(0x100000,0x100100,count=1000000);actual=array.array('I');actual.frombytes(bytes(u.mem_read(out,n*4)))
for v,a in zip(values,actual):
 e=(v>>23)&255;parity=(e-127)&1;expected=table[parity*256+((v&0x7fffff)>>15)]-(((e-127-parity)//2)<<23);assert a==expected

def fixture(position,velocity,size=.8500000238418579,cutout=True):
 u=machine();put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));rd=0x40000000;cfg=rd+0x1000;ps=rd+0x2000;pa=rd+0x3000;colors=rd+0x4000;output=rd+0x5000;tls=rd+0x6000;heap=rd+0x30000
 identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 for o in [0,0x40,0x80]:put(rd+o,'<16f',*identity)
 put(rd+0xe0,'<4f',0,0,1,0);put(rd+0xf0,'<3f',0,3,-10);put(rd+0xfc,'<3f',0,3,-10);put(rd+0x120,'<3f',1,1,1);put(rd+0x12c,'<4f',0,0,0,100000)
 put(cfg,'<H',1);put(cfg+0x14,'<f',1.2);put(cfg+0x45,'<B',1)
 for i,off in enumerate(range(8,0x7c8,0x20)):
  p=rd+0x10000+i*0x100;put(pa+off,'<Q',p)
  if off==0x2a8:put(p,'<4f',*([size]*4))
  if off in [8,0x28,0x48]:put(p,'<4f',*([position[[8,0x28,0x48].index(off)]]*4))
  if off in [0x68,0x88,0xa8]:put(p,'<4f',*([velocity[[0x68,0x88,0xa8].index(off)]]*4))
 put(pa+0x18,'<Q',1);put(cfg+0xf0,'<BB',1,1);put(cfg+0xf4,'<16f',*uv)
 result={};trace=[]
 def hook(uc,a,n,d):
  nonlocal heap
  if a==0x1a81eac:
   put(uc.reg_read(UC_ARM64_REG_X0),'<Q',heap);heap+=0x10000;uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
  if a==0x1a7fa14:
   scalar=lambda i:struct.unpack('<4f',int(uc.reg_read(UC_ARM64_REG_Q0+i)).to_bytes(16,'little'))[0]
   result.update(head=[scalar(i)for i in [4,3,2]],tail=[scalar(i)for i in [6,7,16]],halfWidth=[scalar(i)for i in [24,26,27]])
  if a==0x1a7f0c4:
   base=uc.reg_read(UC_ARM64_REG_X19);soa=struct.unpack('<144f',uc.mem_read(base+0x560,576));result['positions']=[[soa[i*12+k*4]for k in range(3)]for i in range(12)];uc.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,output),(UC_ARM64_REG_X1,rd),(UC_ARM64_REG_X2,cfg),(UC_ARM64_REG_X3,ps),(UC_ARM64_REG_X4,pa),(UC_ARM64_REG_X5,colors),(UC_ARM64_REG_SP,0x500ff000),(UC_ARM64_REG_LR,0x400ff000),(UC_ARM64_REG_TPIDR_EL0,tls)]:u.reg_write(r,v)
 u.emu_start(0x1a7e94c,0x400ff000,count=100000)
 return dict(inputs=dict(position=position,velocity=velocity,size=size,lengthScale=struct.unpack('<f',struct.pack('<f',1.2))[0],velocityScale=0,cameraVelocityScale=0,preparedIdentityWorkingFrame=True,sourceSizeClampCoefficients=[0,0,0,100000]),**result)
fixtures=[fixture(p,v)for p,v in [([0,0,2],[-.01,0,0]),([2,3,4],[-.01,0,0]),([1,-2,5],[0,-.01,0]),([1,2,4],[-.1,.2,.03]),([0,0,2],[0,0,-.01]),([2,3,4],[0,0,0]),([-2,1,6],[.4,-.3,-.2]),([0,0,0],[.1,.2,.3]),([1,2,-4],[.07,-.11,.13])]]
def indexFixture(indexCount):
 u=machine();base=0x40000000;out=base+0x1000;u.mem_write(base+0x14,struct.pack('<I',indexCount))
 for r,v in [(UC_ARM64_REG_X8,base),(UC_ARM64_REG_X9,0),(UC_ARM64_REG_X2,out)]:u.reg_write(r,v)
 u.emu_start(0x1a6b7f8,0x1a6b7ec,count=10000)
 return dict(requestedIndexCount=indexCount,indices=list(struct.unpack('<'+str(indexCount)+'H',u.mem_read(out,indexCount*2))))
indexFixtures=[indexFixture(n)for n in [6,18,72]]
selectedIndices=indexFixtures[1]['indices'];assert selectedIndices==[0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11]
proof=dict(schemaVersion=1,authority='Original12.1.1.6 Unity instruction paths and host-only ARM64 FPCR0 fixtures. Prepared frame profile only; no native calls, target reads/writes or live draw claims.',unitySha256=sha(raw),dependencies={name:dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for name,p in [('priorStream',priorPath),('authoredStage',stagePath)]},sourceRoute=dict(dispatchRva='0x1a6fae0',selectedSimpleMode1Rva='0x1a7e94c',rendererFields=dict(freeformStretching='0x2cc',rotateWithStretchDirection='0x2cd',velocityScale='0x298',cameraVelocityScale='0x294',lengthScale='0x29c'),copiedConfigSourceOffset='0x288',generalMode1Rva='0x1a7570c',selectedConditions=['pivot0','size3Dfalse','texture-sheet animation disabled','ordinary CPU mode1','freeformStretchingfalse'],segmentStage='0x1a7f834..0x1a7fa14',cutoutStage='0x1a7fa18..0x1a7fa94',interleaveEntry='0x1a7f0c4',cutoutUv=uv,cutoutPointOrder=[0,1,2,3,0,3,4,5,0,5,6,7]),reciprocalSqrtEstimate=dict(sourceInstructionRva='0x1a7f8c0',instructionHex=data(0x1a7f8c0,4).hex(),hostLoopHex=estimate['codeHex'],fullMantissasValidated=16777216,fullMantissaExponentFields=[127,128],exponentBinEdgeValidationCount=n,tableOutputBits=table,positiveNormalInputsOnly=True),fixtures=fixtures,indexBuffer=dict(writerRva='0x1a6b7f8',sixteenBit=True,quadPattern=[0,1,2,0,2,3],selectedThreeQuadIndices=selectedIndices,fixtures=indexFixtures,actualDrawCountObserved=False,scope='Exact source index-writer prefix for the twelve prepared cutout vertices. Batch padding/capacity and active draw count remain separate.'),code=[evidence(*x)for x in [('native ordinary index writer',0x1a6b7f8,0xf8),('cutout triple-capacity allocation branch',0x1a6a994,0x68),('simple mode1 dispatch',0x1a6fae0,0x150),('source camera and size flags',0x1a7e94c,0x118),('named velocityScale getter',0xafcadc,0x20),('named cameraVelocityScale getter',0xafcb4c,0x20),('named freeformStretching getter',0xafd730,0x20),('named rotateWithStretchDirection getter',0xafd7a8,0x20),('renderer settings copy',0x15e8d20,0x58),('source geometry preparation',0x1a7eb4c,0x240),('ordinary particle arrays and velocity sum',0x1a83494,0xe8),('non-freeform stretch segment and width',0x1a7f834,0x1e0),('cutout final position arithmetic',0x1a7fa14,0x84),('native cutout staging',0x1a682f0,0x180)]],admitted=dict(preparedWorkingFrameGeometry=True,selectedNativeCameraPreparation=False,particleBirth=False,actualLOD=False,liveDraw=False),limits=['Identity native working-frame fixtures use explicit unit emitter/camera transforms and explicit size-clamp coefficients. They do not establish the ordinary camera/cache producer or arbitrary scaled frame round-trip.','Cutout allocation is replaced by preallocated host memory only. Original coordinate-staging and final arithmetic instructions execute unchanged.','The full mantissa table and exponent-bin edge checks reproduce retained FRSQRTE in host Unicorn FPCR0, not observations from the target GPU.','Birth, velocity simulation, current age and selected LOD are caller-owned. No screenshot fitting.'])
out=ROOT/'public/reference/native-projectiles/angela-s1-stretched-geometry.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
(ROOT/'src/native-particle-rsqrt-table.ts').write_text('// Generated host-validated original ARM64 FRSQRTE table; positive normal float32 inputs only.\nexport const NATIVE_PARTICLE_RSQRT_ESTIMATE_TABLE='+json.dumps(table,separators=(',',':'))+' as const;\n')
(ROOT/'src/native-angela-s1-stretched-geometry-profile.ts').write_text('// Generated prepared-frame source profile; camera/cache selection remains separate.\nexport const NATIVE_ANGELA_S1_STRETCHED_GEOMETRY_PROFILE='+json.dumps(dict(proofUrl='/reference/native-projectiles/angela-s1-stretched-geometry.json',proofSha256=digest,cutoutUv=uv,indices=selectedIndices,lengthScale=1.2000000476837158,size=.8500000238418579,velocityScale=0,cameraVelocityScale=0,selectedCameraPreparationAdmitted=False),separators=(',',':'))+' as const;\n');print(out,digest)
