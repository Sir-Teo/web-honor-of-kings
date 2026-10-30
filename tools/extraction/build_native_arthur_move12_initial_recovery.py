"""Initial3814998 nav recovery caller (distinct from NORMALUpdate). Prepared provider outputs."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
TEMPLATE=(REF/'recovered/arthur-solo/projection-constants-1029-ah/move12-template-data.bin').read_bytes()

def fixture(success,projected,ground,initialLength=4500):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:put(a,bytes([int(v)]));rd=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 for a,n in[(0x3814998,0x2400),(0x381125c,0x278),(0x380e964,0xa8),(0x381493c,0x5c),(0x380d0ac,0x54),(0x222c664,0x70),(0x434f9f0,0x4c),(0x22428ec,0x48),(0x3812090,0x180),(0x38137c4,0xb8),(0x380d15c,0x54),(0x380c79c,0x18)]:put(a,data(a,n))
 put(0x100000,bytes(4096));put(0x200000,bytes(65536));put(0x300000,bytes(4096));ret=0x100000;search=ret+16;getpoint=ret+32;grounder=ret+48;world=ret+64;mask=ret+80;noop=ret+96
 for a in[ret,search,getpoint,grounder,world,mask,noop]:put(a,bytes.fromhex('c0035fd6'))
 C=0x200000;T=0x201000;actor=0x202000;entity=0x203000;handle=0x204000;zhold=0x205000;zero=0x206000;source=(-20000,0,-20000);direction=(6000,0,0)if initialLength==4500 else(50000,0,0);dest=(source[0]+initialLength,0,source[2])
 for a,v in[(C,T),(C+0xe8,actor),(actor+0x250,entity),(actor+0x2f0,entity),(handle,actor),(0x49b0038,zhold),(zhold,zero),(0x4b4aee8,0x381125c),(0x4b4b148,search),(0x4b5b320,mask),(0x4a54c20,grounder),(0x4bf13a0,0x434f9f0),(0x4b4af98,0x38137c4),(0x4b523f8,getpoint),(0x4bdde48,world)]:Q(a,v)
 put(T,TEMPLATE);W(C+0xf0,7);W(actor+0xc,7);W(handle+8,7);W(C+0x28,30000);W(C+0x38,initialLength);W(C+0x194,14500);B(C+0xc5,True);put(C+0x58,struct.pack('<3iBB',*direction,0,1));put(C+0x94,struct.pack('<3iBB',*dest,0,1));put(entity+0x90,struct.pack('<3iBB',*source,0,1));calls=[]
 def hook(c,a,n,_):
  if a==search:
   calls.append(dict(kind='search',requested=list(struct.unpack('<3i',u.mem_read(c.reg_read(UC_ARM64_REG_X2),12))),center=list(struct.unpack('<3i',u.mem_read(c.reg_read(UC_ARM64_REG_X3),12)))))
   if success:put(c.reg_read(UC_ARM64_REG_X1),struct.pack('<3iBB',*projected,0,1))
   c.reg_write(UC_ARM64_REG_W0,int(success))
  elif a==getpoint:c.reg_write(UC_ARM64_REG_X0,c.reg_read(UC_ARM64_REG_X0)+0x90)
  elif a==grounder:calls.append(dict(kind='ground',point=list(struct.unpack('<3i',u.mem_read(c.reg_read(UC_ARM64_REG_X0),12)))));W(c.reg_read(UC_ARM64_REG_X1),ground);c.reg_write(UC_ARM64_REG_W0,0)
  elif a==world:calls.append(dict(kind='world',arg2=c.reg_read(UC_ARM64_REG_W2),arg3=c.reg_read(UC_ARM64_REG_W3)));c.reg_write(UC_ARM64_REG_W0,1)
  elif a==mask:c.reg_write(UC_ARM64_REG_W0,0)
 u.hook_add(UC_HOOK_CODE,hook)
 def regs():
  for r,v in[(UC_ARM64_REG_X19,C),(UC_ARM64_REG_X20,C+0xe8),(UC_ARM64_REG_X22,C+0x94),(UC_ARM64_REG_X25,C+0x58),(UC_ARM64_REG_X28,C+8),(UC_ARM64_REG_SP,0x300d00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 regs()
 try:u.emu_start(0x381603c,0x3815fd8,count=100000)
 except UcError:print('recoverPC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 # Source common world validator positive branch; no position mutation.
 u.emu_start(0x3815fd8,0x3816204,count=100000)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x3812090,ret,count=100000)
 u.reg_write(UC_ARM64_REG_X19,C);u.emu_start(0x380c79c,0x380c7b4,count=10000)
 return dict(input=dict(searchSuccess=success,projected=list(projected),groundHeight=ground,source=list(source),initialDirection=list(direction),initialDestination=list(dest),initialLength=initialLength),calls=calls,state=dict(destination94=list(struct.unpack('<3i',u.mem_read(C+0x94,12))),direction58=list(struct.unpack('<3i',u.mem_read(C+0x58,12))),distance38=rd(C+0x38),max194=rd(C+0x194),remaining19c=rd(C+0x19c),initial1a0=rd(C+0x1a0),C5=bool(u.mem_read(C+0xc5,1)[0]),special1ac=bool(u.mem_read(C+0x1ac,1)[0]),skip1a5=bool(u.mem_read(C+0x1a5,1)[0]),CC=bool(u.mem_read(C+0xcc,1)[0])))
fs=[fixture(*x)for x in[(True,(-17000,0,-20000),37),(True,(-17000,0,-16000),0),(False,(123,0,456),0),(True,(-20000,0,-20000),0),(True,(-1200,0,-20000),0,14500)]]
assert [f['state']['distance38']for f in fs]==[3000,5000,4500,0,18800];assert fs[0]['state']['direction58']==[3000,37,0];assert fs[2]['state']['C5']is False;assert all(not f['state']['special1ac']and f['state']['CC']for f in fs)
folder=ROOT/'public/reference/native-combat';proof=dict(schemaVersion=1,scope='Initial3814998 recovery after point failure with original caller and explicit optimized-search/ground/worldaccepted inputs; not NORMALUpdate flags',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in['arthur-move12-enter','arthur-move12-enter-extensions','arthur-five-map-core','arthur-optimized-search','arthur-prepared-ground']],fixtures=fs,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in [('Initial destination caller full source',0x3814998,0x2400),('C6C7 adjustment gate',0x381125c,0x278),('Optimization-enabled selector',0x380e964,0xa8),('ForceForwardTarget literal getter',0x381493c,0x5c),('Ordinary actor physical point accessor',0x22428ec,0x48),('Common frame subtraction',0x222c664,0x70),('Remaining duration estimator',0x3812090,0x180),('Selected curve/trajectory predicate',0x38137c4,0xb8),('EnterCC source',0x380c79c,0x18)]],contract=dict(initialNavFail='AfterC6/C7falsegate, source failedpointpredicate237f228 reaches3816510. Unchanged16a=true callsSAME381a3ac optimized-search adapter withinitial94requested,currentphysicalcenter. It is not NORMALUpdate380d caller.',success='Searchtrue consumes2384f1c OUTPUT height evenifbooleanfalse, storesprojectedXYZ94, thenForceForwardTarget14ffalse recomputes58=projected94-currentFULLXYZ,38=floorXZdistance. It doesNOTreapply19414500cap afterthisrecompute. Remaining19c/initial1a0 deriveNEW38afterinitializer; min1,CCtrue.',failure='Searchfalse onlyclearsC5 at3816644; original94/58/38 preserved. Stillcallscommon40fe138worldvalidator. Ifworldacceptedtrueandfinalsourceworld/callbacksnonmutating,initializercanreturnSUCCESS1a5false/CCtrue. ThisisnotzeroEntercompletion.',flags='SearchsuccessC5retainssetuptrue.1acretainsfreshfalse forbothnav outcomes. Onlylater WORLD projection recovery381619c sets1ac;that branch notmodeledhere.',world='Allfixturespositive40fe138 arg2/3zero,noignoreAreaLimitoverride. FinalE7/worldprovider callbacksareexplicitnonmutating/emptycalleradmission; wholeinitializerreturntailnotexecutedinthesecomposedfixtures.'),fixtureContract=dict(targetCalls=0,originalInitialRecoveryCallerBlocks=True,originalDurationEstimatorAndLiteralGetters=True,originalCommonFrameSubtraction=True,stubs=['Optimized-search adapter suppliesexplicitpreparedresult; independentsearch/geometryproof mustadmitit','Ground resolverwritesactualpreparedoutputheight, returnsfalse toprovebooleanunused','Worldvalidatorpositivearg0/0only','Actorphysicalpoint accessor suppliesexplicitcommonframe packet']),limits=['Actual five-map registry/transforms/source point predicate/searchprovidergeometry mustbeadmitted byreusedsource-backedproviders.','Initial WORLD rejection/projection/recovery branch andfailedworldflagsremainunsupported.','ProjectedgroundYretainedin58 mayleaveflatstepperssubset;caller mustnotzeroitwithoutsourcebranch.','SearchfailureC5false enablesothernav/collisionstepbranches;thisproofdoesnotadmittheirfullphysicalmovement.','Actual initializercompletion/commandcallback/globalworldtailmustpreservefieldsandreturnsuccessbeforemappercanbeused.'])
p=folder/'arthur-move12-initial-recovery.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-move12-initial-recovery-profile.ts').write_text('export const NATIVE_ARTHUR_MOVE12_INITIAL_RECOVERY_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-move12-initial-recovery.json',sha256=digest))+' as const;\n');print(digest)
