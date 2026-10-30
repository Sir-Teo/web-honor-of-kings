"""Conditional hit SELF dispatch ordering and synchronous installation edges."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
EXT=REF/'recovered/hou-yi-passive/consumer'
def dispatch(ids):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x36e7000,4096),(0x22bc000,4096),(0x4a49000,4096),(0x4aec000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x36e7bf0,data(0x36e7bf0,0x234));u.mem_write(0x22bc788,data(0x22bc788,0x1b8));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));apply=0x100010;u.mem_write(apply,bytes.fromhex('c0035fd6'));Q(0x4a49808,0x22bc91c);Q(0x4aec330,apply)
 sp=0x300000;template=0x200000;ptr=0x201000;actor=0x202000;Q(ptr,template);Q(actor+0x200,0x203000)
 for i,v in enumerate(ids):W(sp+0x2d0+4*i,v);W(sp+0x2b0+4*i,100)
 # Run actual all-100 selector first; it returns -1, admitting allthree independent slots.
 for r,v in [(UC_ARM64_REG_X0,sp+0x2d0),(UC_ARM64_REG_X1,sp+0x2b0),(UC_ARM64_REG_W2,3),(UC_ARM64_REG_W3,1),(UC_ARM64_REG_SP,sp+0xf000),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x22bc788,0x100000,count=1000);selection=u.reg_read(UC_ARM64_REG_W0)
 calls=[]
 def hook(c,a,n,d):
  if a==apply:calls.append({'combineId':c.reg_read(UC_ARM64_REG_W3),'tag':c.reg_read(UC_ARM64_REG_W4),'parentContextRef':c.reg_read(UC_ARM64_REG_X2),'dispatchCompletedBeforeNextSlot':True})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_X19,0x204000),(UC_ARM64_REG_X21,0),(UC_ARM64_REG_X22,actor),(UC_ARM64_REG_X24,0x205000),(UC_ARM64_REG_X25,selection),(UC_ARM64_REG_X27,ptr)]:u.reg_write(r,v)
 u.emu_start(0x36e7bf0,0x36e7e24,count=10000)
 return {'selfIDs':ids,'probabilities':[100]*3,'selectorResultSigned':selection if selection<2**31 else selection-2**32,'calls':calls}
def initflag(value):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x36ad000,4096);u.mem_map(0x200000,8192);u.mem_write(0x36ad6c8,data(0x36ad6c8,0x18));u.mem_write(0x2000b0,struct.pack('<Q',0x201000));u.mem_write(0x2013b1,bytes([value]));u.reg_write(UC_ARM64_REG_X19,0x200000);u.emu_start(0x36ad6c8,0x36ad6e0);return {'rowAgeImmediateExecute':value,'context60':u.mem_read(0x200060,1)[0]}
def main():
 caps={}
 for name,target in [('self-wrapper',0x2fdb7a0),('self-common',0x2fdb874),('self-apply',0x2fde398),('overlay-admission',0x2b2f264)]:
  p=EXT/(name+'.bin');end=EXT/(name+'-end.bin');assert p.read_bytes()==end.read_bytes();assert struct.unpack('<Q',p.read_bytes())[0]-0x72faec6000==target;caps[name]={'receipt':json.loads(p.with_suffix('.bin.json').read_text()),'endReceipt':json.loads(end.with_suffix('.bin.json').read_text()),'targetRva':hex(target)}
 p=EXT/'hit-self-probability-default.bin';assert p.read_bytes()==(EXT/'hit-self-probability-default-end.bin').read_bytes();assert struct.unpack('<4i',p.read_bytes())==(100,100,100,0);caps['probabilityDefaults']={'receipt':json.loads(p.with_suffix('.bin.json').read_text()),'bytesHex':p.read_bytes().hex(),'endReceipt':json.loads((EXT/'hit-self-probability-default-end.bin.json').read_text())}
 fs=[dispatch([169920,0,169910]),dispatch([169910,169920,0])];assert [[c['combineId']for c in f['calls']if c['combineId']]for f in fs]==[[169920,169910],[169910,169920]]
 deps=[]
 for n in ['hou-yi-passive.json','hou-yi-passive-aggregate.json','hou-yi-strengthened-selection.json','hou-yi-s2-slow-leave.json']:
  p=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(p.read_bytes())})
 p=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(p.read_text());programs=[x for x in graph['programs']if x['logicalPath'].lower().endswith(tuple('/'+n.lower()for n in ['A1B1','A1B10','A1B11','A1B12','A1B13']))];deps.append({'url':'/reference/native-combat/skill-damage-types.json','sha256':sha(p.read_bytes())})
 proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Successful prepared ordinary/strengthened-main SELF dispatch and bounded per-effect lifecycle; no whole battle scheduler or live accepted-hit claim','dependencies':deps,'captures':caps,'dispatchFixtures':fs,'immediateFlagFixtures':[initflag(x)for x in [0,1,2]],'programs':programs,'sourceChain':['HitTrigger SELF IDs68/6c/70 are preparedinforwardslots;defaultprobabilities78/7c/80 are100. Actual22bc788 returns-1forall100;22bc91c admitseachslot.36e7cb4/7d78/7e20 invoke4aec330 in1,2,3order; zeroIDslotstillcallswrapperbutcommon2fdb8f0 rejects ID<1.','4aec330=2fdb7a0→4aec340=2fdb874 createschildthrough4aec480=2fdd9dc andcalls4aec4b0=2fde398 before returning.2fde414..418 invokeschildvirtual98 synchronously.','Selected BuffContextvirtual98→36ae470→36abd48. Source overlayadmission branch36abf68..70 calls4ab8510=2b3000c whose finalgate4ab84e0=2b2f264 performsverifiedrule4replacement. Preconditions/othergates mustsucceed.','Row3b1==1 copiescontext60 in36ad6d0..dc. Selected169920/169910/169900 alltrue. Installation insertsBuffComponentlist at36acb8c, then36accc8..ce4 callsAction.Update withFrameSynchr58 before initialization returns. Thus a successful selected169920 initialtick completesbeforelater169910 dispatch.','169920 immediate-stop flagtrue requestsw1true: depth144=0 runsleave synchronously; depth>=1setspending238. Supported state adapter requires oldASdepth0 andno reentrantcallbacks.','169900 immediate-stopflagfalse: ordinaryActionStop withfreshflags routes2d26128..188, sets231/237 andqueuesroot460. Its oldfunction113mask maypersistuntilownDurationleave. Stateadapter preservespendingcontextIDs andrequires explicitcompleteDeferredStop; no invented drain time.','Both AS169920 andmechanical169900 haveconditional3000msactionlength. Ordinarycompletion is strictcurrent>length; function4/113leaveundoonlyowncontext. Actual actioncurrent/speed/pause/scheduling inputs remaincallerprovided.'],'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()}for a,n in [(0x28eab18,0x40),(0x36e7bf0,0x234),(0x22bc788,0x1b8),(0x2fdb7a0,0x58),(0x2fdb8ec,0xf4),(0x2fde398,0x14c),(0x36ad6c8,0x18),(0x36abed0,0xb4),(0x2b3000c,0xa8),(0x36acb44,0x58),(0x36acc54,0x94),(0x2d26068,0x200)]],'fixtureContract':{'originalARM64':True,'dispatcherStub':'Selfwrappercallrecorded;successfuldownstreaminstallisinseparateconditionalcodechain,notemulatedwhole','normalProducer':'A1B1 acceptedMoveBullettrack3→HitTriggertrack4','strengthenedProducer':'A1B11 acceptedMoveBullettrack4→HitTriggertrack5;sideA1B12/13donotaddSELFstacks','targetCalls':0},'limits':['Actor0/selfrecipient resolution andsuccessfulacceptedhit/rolefilters areinputcontracts.','Completebufffactory/hooks/negativeeffect gates androotrulemanagerpresencearenotuniversallyadmitted; guardedhelpersrequiretheordinarysuccessfulbranch.','Actioncurrentvaluesareexplicitresolvednativeclockinputs; initialtickusesnativeFrameSynchr58butno browserglobalclockornew66msclaim.','EffectIDcounterisbrowserbookkeeping; nativehandle/generationanddeferredstopqueuedrainarenotreplicated.']}
 out=ROOT/'public/reference/native-combat/hou-yi-passive-dispatch.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
if __name__=='__main__':main()
