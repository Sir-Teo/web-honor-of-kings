#!/usr/bin/env python3
"""Host replay two bounded wall-resolver kernels, without native target execution."""
from pathlib import Path
import hashlib,json,random,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
ROOT=Path(__file__).resolve().parents[2];R=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(R));from angela_death_static import read,e
sha=lambda b:hashlib.sha256(b).hexdigest();cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
I=lambda n:((n+2**31)%2**32)-2**31
U=lambda n:n&0xffffffff
rng=random.Random(23878)
# No target runtime/tool is used: only these captured instructions and synthetic buffers.
def machine(a,n):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);lo=a&~4095;hi=(a+n+4095)&~4095;u.mem_map(lo,hi-lo);u.mem_write(a,read(a,n));u.mem_map(0x20000000,0x10000);u.mem_map(0x30000000,4096);u.reg_write(UC_ARM64_REG_SP,0x20008000);u.reg_write(UC_ARM64_REG_LR,0x30000000);return u
cases=[[[0,0,0],[100,0,0],[50,0,-50],[50,0,50]],[[0,0,0],[100,0,0],[0,0,0],[0,0,50]],[[0,0,0],[100,0,0],[50,0,0],[150,0,0]]]
for _ in range(157):cases.append([[rng.randint(-60000,60000),0,rng.randint(-60000,60000)]for j in range(4)])
cases+= [[[2147483647,0,0],[-2147483648,0,100],[0,0,0],[0,0,100]], [[-50,0,50],[50,0,-50],[-50,0,-50],[50,0,50]]]
segments=[]
for ps in cases:
 u=machine(0x434ffec,0xa8)
 for i,v in enumerate(ps):
  a=0x20000100+i*16;u.mem_write(a,struct.pack('<3i',*v));u.reg_write([UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3][i],a)
 u.emu_start(0x434ffec,0x30000000,count=100);segments.append({'pointsRawInt3':ps,'result':bool(u.reg_read(UC_ARM64_REG_W0))})
blends=[]
for prev,target in [([0,0,0],[1000,0,0]),([1000,0,0],[0,0,1000]),([1,0,1],[0,0,0]),([0,0,0],[2,0,-2]),([2147483647,0,-2147483648],[-2147483648,0,2147483647])]+[([rng.randint(-1000,1000),0,rng.randint(-1000,1000)],[rng.randint(-1000,1000),0,rng.randint(-1000,1000)])for _ in range(123)]:
 u=machine(0x2386cec,0x8c);u.mem_write(0x200080e0,struct.pack('<3i',*target));u.reg_write(UC_ARM64_REG_X0,U(prev[0])|(U(prev[1])<<32));u.reg_write(UC_ARM64_REG_X1,U(prev[2]));u.reg_write(UC_ARM64_REG_W8,0);u.reg_write(UC_ARM64_REG_W9,1);u.emu_start(0x2386cec,0x2386d78,count=100);x=u.reg_read(UC_ARM64_REG_X0);z=u.reg_read(UC_ARM64_REG_X1);blends.append({'previousRawInt3':prev,'candidateRawInt3':target,'outputRawInt3':[I(x&0xffffffff),I(x>>32),I(z&0xffffffff)],'outputTag':[z>>32&255,z>>40&255]})
slides=[]
for anchor,tangent,distance in [([100,0,50],[1000,0,0],25000),([100,0,50],[0,0,-1000],25000),([0,0,0],[707,0,707],1500)]+[([rng.randint(-60000,60000),0,rng.randint(-60000,60000)],[rng.randint(-1000,1000),0,rng.randint(-1000,1000)],rng.randint(-1000000,1000000))for _ in range(125)]:
 u=machine(0x23871ec,0x7c);sp=0x20008000;mesh=0x20001000;ref=0x20001100
 u.mem_write(sp+0xf0,struct.pack('<3i',*tangent));u.mem_write(sp+0xd0,struct.pack('<3i',*anchor));u.mem_write(mesh+0xc,struct.pack('<I',1));u.mem_write(mesh+0x1f8,bytes([0,0]));u.mem_write(ref,struct.pack('<QI',mesh,1));u.reg_write(UC_ARM64_REG_X20,ref);u.reg_write(UC_ARM64_REG_W26,U(distance));u.reg_write(UC_ARM64_REG_X28,1000000);u.emu_start(0x23871ec,0x2387268,count=100);xy=u.reg_read(UC_ARM64_REG_X10);z=u.reg_read(UC_ARM64_REG_W9)
 slides.append({'anchorRawInt3':anchor,'edgeTangent1000':tangent,'signedMilliRawDistance':distance,'outputRawInt3':[I(xy&0xffffffff),I(xy>>32),I(z)]})
stateUpdates=[]
for active,previousCommand,command in [(True,[1000,0,0],[1000,0,0]),(True,[1000,0,0],[990,0,141]),(True,[1000,0,0],[991,0,134]),(False,[1000,0,0],[1000,0,0])]+[(bool(i%2),[rng.randint(-1000,1000),0,rng.randint(-1000,1000)],[rng.randint(-1000,1000),0,rng.randint(-1000,1000)])for i in range(76)]:
 u=machine(0x2287e78,0xe4);u.mem_map(0x4bf8000,4096);u.mem_write(0x4bf8178,struct.pack('<Q',0x20002000));u.mem_write(0x20002000,bytes(12));obj=0x20001000;cmd=0x20001200
 vectors=[[707,0,707],[900,0,100],previousCommand,[900,0,100]]
 for off,v in zip([0x10,0x20,0x30,0x40],vectors):u.mem_write(obj+off,struct.pack('<3iBB',*v,0,1))
 u.mem_write(obj+0x50,bytes([int(active),0]));u.mem_write(cmd,struct.pack('<3iBB',*command,0,1));u.reg_write(UC_ARM64_REG_X0,obj);u.reg_write(UC_ARM64_REG_X1,cmd);u.emu_start(0x2287e78,0x30000000,count=200);o=bytes(u.mem_read(obj,0x52));result=[list(struct.unpack_from('<3i',o,off))for off in [0x10,0x20,0x30,0x40]]
 stateUpdates.append({'active':active,'vectorsRawInt3':vectors,'commandRawInt3':command,'outputActive':bool(o[0x50]),'outputVectorsRawInt3':result})
regions=[('orchestrating resolver',0x23878c0,0x840),('wall-edge handler setup and stateful blend',0x238686c,0x598),('first matching edge',0x434712c,0xc8),('segment crossing predicate',0x434ffec,0xa8),('signed rounded thirds kernel',0x2386cec,0x8c),('within-edge slide arithmetic',0x23871ec,0x7c),('wall-context reset',0x2287e10,0x68),('direction request to MoveDirectionState',0x3801de4,0x28),('MoveDirectionState direction admission',0x2287e78,0xe4),('contact begin/end',0x2287f5c,0x1c)]
code=[]
for name,a,n in regions:
 b=read(a,n);code.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,a)]})
p=ROOT/'public/reference/native-navigation/joystick-navigation-step.json'
receipts=[]
for pre in ['solo-wall-context-type-1028-j-','solo-wall-state-literals-1028-j-b-']:
 for rp in sorted((R/'angela-passive-mark').glob(pre+'*.bin.json')):
  j=json.loads(rp.read_text());bb=Path(j['output']).read_bytes();assert len(bb)==j['length']and sha(bb)==j['sha256'];receipts.append({'name':rp.stem,'address':j['address'],'length':len(bb),'sha256':sha(bb)})
typePrefix=R/'angela-passive-mark/solo-wall-context-type-1028-j-'
db=Path(str(typePrefix)+'descriptor-head.bin').read_bytes();assert struct.unpack_from('<I',db,24)[0]==0x5b0f2be8
assert Path(str(typePrefix)+'descriptor-name.bin').read_bytes().decode()=='Physics::MoveDirectionState'
assert struct.unpack_from('<3i',(R/'angela-passive-mark/solo-wall-state-literals-1028-j-b-constant-value.bin').read_bytes())==(0,0,0)
proof={'stateOwner':{'class':'Physics::MoveDirectionState','descriptor':'0x7373c0fe50','classHash':'0x5b0f2be8','playerMovementField':'0xa8','currentObject':'0x6ee8bed620','generation':1,'idleState50':0,'idleState51':0},'stateReceipts':receipts,'schemaVersion':1,'authority':'Retained source ARM64 bytes replayed only in isolated host Unicorn synthetic memory; no target invocation or native motion experiment.','dependency':{'url':'/reference/native-navigation/joystick-navigation-step.json','sha256':sha(p.read_bytes())},'source':code,'segmentFixtures':segments,'blendFixtures':blends,'slideFixtures':slides,'stateUpdateFixtures':stateUpdates,'contract':{'segmentPredicate':'434ffec computes opposite <= signed64 cross-product classifications for both segment lines using signed-int32 coordinate differences. It is not a generic epsilon or inclusive-collinearity intersection test.','firstEdge':'434712c tests triangle edges0→1,1→2,2→0 in authored order and returns first predicate success; -1 means none. Orchestrator separately checks exact vertex equality before edge traversal.','blend':'2386cec..d78 under matching frame tags returns previous + trunc32((delta + ((delta ASR30)|1))/3), each component after int32 subtraction/addition. It is nearest-third smoothing for ordinary bounded normalized values; preserve overflow behavior.','withinEdgeSlide':'23871ec..7264 uses anchor + roundSigned(tangent1000 * signedMilliRawDistance /1000000), each output added as signed32. Caller must establish the preceding within-edge bounds branch and state-derived distance; no guessed projection producer is supplied.','directionUpdate':'Source3801de4..e08 sends normalized PMdc into existing PM+a8 MoveDirectionState via2287e78. Matching-tag dot against vector30 must be strictly greater than990267 to preserve active50. Otherwise10 becomes command,20/30 zero and50 clears;40 always becomes command. B0 clears51 via2287f5c and238686c marks it on contact;2287f64 clears50 if51 remainsfalse.','state':'238686c reads/writes PM+a8 wall-context50/51 and stored direction vectors10/20/30/40. The blend applies only on its source first-contact branch; it is not a universal movement direction update.','unclosed':'Full23878c0 traversal/cache preparation, neighbor admission,238686c projection/intersection/slide resolution and remaining wall-resolution branches remain unported. These kernels alone must not be called a native wall-blocking implementation.'},'admission':{'segmentKernelHostReplayed':True,'matchingTagBlendKernelHostReplayed':True,'withinEdgeSlideKernelHostReplayed':True,'matchingTagDirectionStateUpdateHostReplayed':True,'fullWallResolverPorted':False,'currentWallCollisionObserved':False,'geometricRadius129Claim':False,'gameMovementChanged':False},'limits':['XZ segment predicate ignores Y, but full mesh resolver separately computes output height.','All helper inputs are raw signed32 source coordinates.','Current native Solo geometry is cut and has multiple meshes; source base graph membership does not replace these stages.','No gesture was used for this kernel replay.']}
out=ROOT/'public/reference/native-navigation/wall-kernels.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),len(segments),len(blends),len(slides),len(stateUpdates))
