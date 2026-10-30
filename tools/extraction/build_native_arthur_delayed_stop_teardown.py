"""Original ordinary context stop→queued Action stop→manager selected teardown."""
import json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import rel
assert rel[0x473c810]==0x2d292fc and rel[0x4ad05c8]==0x2d29268 and rel[0x4ad0370]==0x2d26068 and rel[0x4b240a0]==0x3504510

def fixture(depth=0,ended=False,stopRequested=False,contextValid=True,actionValid=True,drain=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:put(a,bytes([int(v)]));rd=lambda a:struct.unpack('<Q',u.mem_read(a,8))[0]
 for a,n in [(0x2faa134,0x1ec),(0x2d29268,0xa0),(0x2d26068,0x544),(0x3504510,0x98),(0x3502c18,0x8c),(0x2d20180,0x140)]:put(a,data(a,n))
 put(0x100000,bytes(4096));put(0x200000,bytes(0x10000));put(0x300000,bytes(4096))
 ret=0x100000;noop=ret+16;debug=ret+32;assign=ret+48;append=ret+64;eventLeave=ret+80;vecClear=ret+96;finished=ret+112
 for a in[ret,noop,debug,assign,append,eventLeave,vecClear,finished]:put(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4a4e9c8,noop),(0x4a4e9e8,debug),(0x4ac65c8,noop),(0x4ad05c8,0x2d29268),(0x4ad0370,0x2d26068),(0x4a58680,assign),(0x4b240a0,0x3504510),(0x4a7e6f8,append),(0x4acfe50,0x2d20180),(0x4bc9988,vecClear),(0x4bdc848,noop),(0x4ab5ed8,noop),(0x4b24090,finished),(0x473c810,0x2d292fc)]:Q(a,v)
 slot=0x200000;ctx=0x201000;action=0x202000;manager=0x203000;holder=0x204000;rootref=0x204100;root=0x205000;list_=0x206000;track=0x207000;tracktemplate=0x208000;event=0x209000;vt=0x20a000;tracks=0x20b000
 for a,v in[(slot+0xe0,ctx),(ctx,0x473c798),(ctx+0x28,action),(0x49b0378,holder),(0x49afff0,holder),(holder,rootref),(rootref,root),(root+0x460,manager),(manager+0x170,list_),(action+0x190,tracks),(tracks,track),(track+0x10,tracktemplate),(track+0x38,event),(track+0x50,action),(track,vt),(vt+0x10,noop),(event,vt),(vt+0xc0,eventLeave)]:Q(a,v)
 for a,v in[(slot+0xe8,7),(ctx+0xc,7 if contextValid else 8),(ctx+0x30,8),(action+0xc,8 if actionValid else 9),(action+8,50),(manager+0xc,9),(root+0x468,9),(action+0x144,depth),(action+0x1ac,1),(action+0x120,1200),(action+0x148,66),(track+0x34,1),(track+8,50)]:W(a,v)
 B(action+0x231,ended);B(action+0x237,stopRequested);B(manager+0x213,True);B(track+0x7b,True);B(tracktemplate+0x6c,True)
 events=[]
 def hook(c,a,n,_):
  if a==debug:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==assign:Q(c.reg_read(UC_ARM64_REG_X0),c.reg_read(UC_ARM64_REG_X1))
  elif a==append:
   handle=c.reg_read(UC_ARM64_REG_X1);entry=bytes(u.mem_read(handle,24));put(list_,entry);W(manager+0x18c,1);events.append('queued')
  elif a==eventLeave:events.append('event-leave')
  elif a==vecClear:W(c.reg_read(UC_ARM64_REG_X0),0)
  elif a==finished:events.append('manager-removal-request')
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_X0,slot),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_W2,13),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x2faa134,ret,count=100000)
 state=lambda:dict(contextActionPointer=hex(rd(ctx+0x28)),contextActionGeneration=struct.unpack('<I',u.mem_read(ctx+0x30,4))[0],action231=bool(u.mem_read(action+0x231,1)[0]),action237=bool(u.mem_read(action+0x237,1)[0]),action238=bool(u.mem_read(action+0x238,1)[0]),trackActive=bool(u.mem_read(track+0x7b,1)[0]),events=list(events))
 afterRequest=state()
 if drain and 'queued'in events:
  for reg,v in[(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_W1,66),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
  
  try:u.emu_start(0x3502c18,0x3502ca4,count=100000)
  except UcError:print('drainPC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 return dict(input=dict(depth=depth,ended=ended,stopRequested=stopRequested,contextValid=contextValid,actionValid=actionValid),afterRequest=afterRequest,afterDrain=state())
fs=[fixture(*args)for args in[(0,False,False,True,True),(3,False,False,True,True),(0,True,True,True,True),(0,False,True,True,True),(0,False,False,False,True),(0,False,False,True,False)]]
assert fs[0]['afterRequest']['events']==['queued']and fs[0]['afterDrain']['events']==['queued','event-leave','manager-removal-request'];assert fs[1]['afterDrain']['action238']and fs[1]['afterDrain']['events']==['queued']
folder=ROOT/'public/reference/native-combat';proof=dict(schemaVersion=1,scope='Prepared ordinary context473c798 downstream reason13 deferred Action teardown; not arbitrary channel cancellation',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in['arthur-silence-delayed-stop','arthur-primary-readmission','basic-attack-action-speed']],bindings={hex(a):hex(rel[a])for a in[0x473c810,0x4ad05c8,0x4ad0370,0x4b240a0,0x4acfe50]},fixtures=fs,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in [('Reason13 controller',0x2faa134,0x1ec),('Base context stop and virtual wrapper',0x2d29268,0xa0),('Action stop including teardown',0x2d26068,0x544),('Queue stop Action handle',0x3504510,0x98),('Manager enabled stopqueue prefix',0x3502c18,0x8c),('Track active event leave loop',0x2d20180,0x140)]],contract=dict(request='Admitted ordinary context vtable473c798+78→2d292fc→2d29268 forwards false,false toActionStop andclears itsAction handle. No BuffContextrowimmediate-stop override is read by this base route.',action='With238false,237false,231false normalnon-immediate stop writes231true+237true andenqueues once. No eventleave inthiscall evenatdepth0. If237true and231false/238false, earlyreturn beforequeue; ended231true also doesnotnewqueue. Basecontext still clearsitsvalidAction handle.',drain='Enabled manager3502c18 consumes queued validgenerationhandles BEFORE ordinarysnapshot work andcallsActionStop(true,false). Atdepth>=1 sets238true anddoesnotteardown now. Atdepth0 runsselectedteardown andTrackStop2d20180; activeDurationeventvirtualC0 delivered,thenmanagerremovalrequested.',tracks='Selected ordinary nonnetwork/inactive-recovery flags and track7btrue. OriginalTrackStop visits active eventlist forward and invokesC0,clears list and7b. EventC0 itself isrecorded; actualForbidAbility/controller mutations are prior independent source only.',reentrant='Actor log/event callbacks precedingvirtual78, Actioncompletionevent60 andtrackleaveC0 canmutate selection/handles/state. All fixturecallbacks areexplicitnonmutating recorders/noops. No universalattribution tocurrentcast afterreentrancy follows.'),fixtureContract=dict(targetCalls=0,originalControllerBaseStopActionStopQueueAndTrackStop=True,managerPrefixOnly=True,stubs=['debug/log/noop','POD handle assign modeled','queue vector append andactive eventlistclear modeled','actualeventC0 records leave','Actionevent60 dispatch andauxiliarycleanup noop','track destructor/listclear modeled','managerremovalrecordsrequest']),limits=['Actual selectedcontextvtable473c798 andunchangedordinarysubclass arecallerinputs; othercontextsubclasses/skill wrappers mayoverride78.','No effect onbasic0 ifupstreamS1E9mask1excluded it; slots1/2/3 requireactualactive/current handles anddelayAD/AC frompriorproof.','Positiveexecutiondepthpending238 resume site/completefuturemanagerclock remainsoutsidehelper.','No selectednativecurrentcast, fullchannel-specificcontrollercancel,SkillComponentactive90 clearing, active root state/layer, oranimationreturntopose isproved.'])
p=folder/'arthur-delayed-stop-teardown.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-delayed-stop-teardown-profile.ts').write_text('export const NATIVE_ARTHUR_DELAYED_STOP_TEARDOWN_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-delayed-stop-teardown.json',sha256=digest))+' as const;\n');print(digest)
