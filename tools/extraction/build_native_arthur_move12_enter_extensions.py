import sys,struct,json
sys.path.insert(0,'tools/extraction');from build_native_hou_yi_s2_slow import data,REF,sha
from unicorn import *
from unicorn.arm64_const import *
template=(REF/'recovered/arthur-solo/projection-constants-1029-ah/move12-template-data.bin').read_bytes()
def zero_fixture(source,target):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));rd=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 for a,n in[(0x3814998,0x2300),(0x4334f84,0xd8),(0x434f9f0,0x4c),(0x381a8d8,0x10),(0x380bf7c,0x60)]:put(a,data(a,n))
 put(0x200000,bytes(0x10000));put(0x300000,bytes(4096));put(0x100000,bytes(4096));ret=0x100000;getactor=ret+16;getpoint=ret+32;completeCallback=ret+48
 for a in[ret,getactor,getpoint,completeCallback]:put(a,bytes.fromhex('c0035fd6'))
 C=0x200000;T=0x201000;actor=0x202000;targetactor=0x203000;entity=0x204000;targetentity=0x205000;execptr=0x206000;handle0=0x207000;handle1=0x208000;out=0x209000
 put(T,template)
 for a,v in[(C,T),(C+0xe8,actor),(actor+0x250,entity),(targetactor+0x250,targetentity),(actor+0x2f0,entity),(execptr,actor),(handle0,actor),(handle1,targetactor),(0x4b523f8,getpoint),(0x4ad03f0,getactor),(0x4bf13a0,0x434f9f0),(0x4bf0328,0x4334f84),(0x4b4b168,0x381a8d8),(0x4b4b218,completeCallback)]:Q(a,v)
 for a,v in[(C+0xf0,7),(actor+0xc,7),(targetactor+0xc,8),(handle0+8,7),(handle1+8,8),(C+0x38,-1500),(C+0x28,30000),(C+0x194,14500)]:W(a,v)
 put(entity+0x90,struct.pack('<3iBB',*source,0,1));put(targetentity+0x90,struct.pack('<3iBB',*target,0,1));put(entity+0xf4,b'\1')
 def hook(c,a,n,_):
  if a==getpoint:c.reg_write(UC_ARM64_REG_X0,c.reg_read(UC_ARM64_REG_X0)+0x90)
  elif a==getactor:c.reg_write(UC_ARM64_REG_X0,handle0 if c.reg_read(UC_ARM64_REG_W1)==0 else handle1)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,execptr),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,out),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 try:u.emu_start(0x3814998,ret,count=100000)
 except UcError:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 result=u.reg_read(UC_ARM64_REG_W0);u.reg_write(UC_ARM64_REG_X19,C);u.emu_start(0x380bf7c,0x380bfc0,count=1000)
 return dict(source=source,target=target,initializerReturn=result,completion1a4=bool(u.mem_read(C+0x1a4,1)[0]),skipEnter1a5=bool(u.mem_read(C+0x1a5,1)[0]),CC=bool(u.mem_read(C+0xcc,1)[0]),direction58=list(struct.unpack('<3i',u.mem_read(C+0x58,12))),length38=rd(C+0x38))

def setup_fixture():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x381a000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x381a62c,data(0x381a62c,0x2ac));u.mem_write(0x100000,bytes.fromhex('c0035fd6'));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 C=0x200000;T=0x201000;EV=0x202000;Q(C+0x10,EV);W(C+0x18,7);W(EV+0xc,7);u.mem_write(T,template)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,T),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,EV),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x381a62c,0x100000,count=10000)
 # Exact reset two-byte clear covers1ab and1ac.
 u.mem_map(0x3813000,4096);u.mem_write(0x3813554,data(0x3813554,0x18));u.mem_write(C+0x1ac,b'\xa5');u.reg_write(UC_ARM64_REG_X19,C);u.reg_write(UC_ARM64_REG_X22,T);u.emu_start(0x3813554,0x381356c,count=100)
 return dict(ignoreCollisionTemplate153=template[0x153],C5=bool(u.mem_read(C+0xc5,1)[0]),special1acAfterFreshReset=bool(u.mem_read(C+0x1ac,1)[0]))
if __name__=='__main__':
 from pathlib import Path
 ROOT=Path(__file__).resolve().parents[2];folder=ROOT/'public/reference/native-combat'
 fs=[zero_fixture(s,t)for s,t in[((-20000,0,-20000),(-20000,0,-20000)),((-20000,0,-20000),(-20000,777,-20000)),((0,0,0),(0,0,0))]];assert all(f['initializerReturn']==0 and f['completion1a4'] and f['skipEnter1a5'] and not f['CC']for f in fs)
 sf=setup_fixture();assert sf==dict(ignoreCollisionTemplate153=1,C5=True,special1acAfterFreshReset=False)
 proof=dict(schemaVersion=1,scope='ArthurA4 Move12 zero-XZ initializer completion and independently sourced accepted Enter flags; prior Enter proof unchanged',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in['arthur-move12-enter','arthur-s1-dash-completion']],zeroFixtures=fs,setupFixture=sf,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in [('Complete initial destination producer',0x3814998,0x2400),('Completion1a4 setter',0x381a8d8,0x10),('Enter false-init earlyout',0x380bf7c,0x60),('Whole type0 setup includesIgnoreCollision producer',0x381a62c,0x2ac),('Reset1ac clear',0x3813554,0x18),('Initializer rejected recovery clearsC5',0x38161bc,0x48),('Initializer successful recovery sets1ac',0x3816198,0x28)]],contract=dict(zero='Under unchangedtype0/dest1/IgnoreY, commonframe andEntityF4enabled, zeroXZdirectionreaches38153ec: calls381a8d8(true),sets1a4true, theninitializerreturnsfalse. Enter380bf7c then1a5true/returns beforeCCorcommands. No physicalpositionrequest/protectedstepiscreated.',publication='Source1a4true isnotphysicalmovementarrival. Actual resultgetter/publicationmustcomposeexistingMoveActorcheckType0publicationproof andsuccessfulcompletioncallbacknonmutation. This supplementdoesnotinventCCtrueorprotectionstateforzero.',flags='Whole381a62c reads unchangedtemplate153IgnoreCollision1→C5true. Freshreset3813554..68clears1ac. Underactualinitialpoint/worldacceptedunchangedandnorecoverycallbacks,source3814998 preservesC5true/1acfalse;differentfailure/projectrecoverypathsnotadmitted.'),fixtureContract=dict(targetCalls=0,originalWholeInitializerToReturn=True,originalCompletionSetter=True,completionCallbackRecorderNonMutating=True,actorLookupAndPointGetterExplicit=True,wholeOriginalSetup=True),limits=['Actual actorcontroller/EntityF4/currentframevalidity andcallbacknonmutation remaincallerinputs.','ZeroXZallowsdifferenttargetYbecauseIgnoreYtrue.','No successfulprotectedCCpathisclaimedforzero;remaining19c/1a0 remainresetunlessothercallbackswriteandareirrelevanttoearlyreturn.','Acceptedinitialpoint/world/no-recoverymustbeprovedbyproviderbeforeusingC5true/1acfalse helper.'])
 p=folder/'arthur-move12-enter-extensions.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-move12-enter-extensions-profile.ts').write_text('export const NATIVE_ARTHUR_MOVE12_ENTER_EXTENSIONS_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-move12-enter-extensions.json',sha256=digest))+' as const;\n');print(digest)
