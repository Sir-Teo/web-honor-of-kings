"""Buff169920/169900 prepared unit-rate/manager phase proof, no target execution."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
EXT=REF/'recovered/hou-yi-passive/consumer'
def manager_fixture(appendDuringPostDrain=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x3502000,4096),(0x4ad0000,4096),(0x4a7e000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x3502c18,data(0x3502c18,0x1fc));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));B=lambda a,v:u.mem_write(a,bytes([v]));R=0x100000;stop=R+16;update=R+32;clear=R+48;copy=R+64;final=R+80
 for a in [R,stop,update,clear,copy,final]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4ad0370,stop),(0x4ad0380,update),(0x4a7e608,clear),(0x4a7e6f8,copy),(0x4a7e5f8,final)]:Q(a,v)
 m=0x200000;pending=0x201000;active=0x202000;snapshot=0x203000;old=0x204000;root=0x205000;new=0x206000;events=[]
 Q(m+0x170,pending);Q(m+0x80,active);Q(m+0x58,snapshot);W(m+0x18c,1);W(m+0x9c,1);B(m+0x213,1)
 for p,a in [(pending,old),(active+8,root)]:Q(p,a);W(p+8,7)
 for a in [old,root,new]:W(a+0xc,7)
 def hook(c,a,n,d):
  x0=c.reg_read(UC_ARM64_REG_X0)
  if a==stop:
   events.append(['stop',hex(x0),c.reg_read(UC_ARM64_REG_W1)])
   if appendDuringPostDrain and x0==new:Q(pending+24,0x207000);W(pending+32,7);W(0x20700c,7);W(m+0x18c,2)
  if a in [clear,final]:
   if x0==m+0x170:W(m+0x18c,0);events.append(['clear-stop-queue'])
   elif x0==m+0x58:W(m+0x74,0)
  if a==copy:Q(snapshot,root);W(snapshot+8,7);W(m+0x74,1)
  if a==update:events.append(['update',hex(x0),c.reg_read(UC_ARM64_REG_W1)]);Q(pending,new);W(pending+8,7);W(m+0x18c,1)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,m),(UC_ARM64_REG_W1,66),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,R)]:u.reg_write(r,v)
 u.emu_start(0x3502c18,R,count=10000)
 return events
def completion_fixture(requested,immediate):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2d26000,4096),(0x4a4e000,4096),(0x4ad0000,4096),(0x100000,4096),(0x200000,4096),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2d267d0,data(0x2d267d0,0x1c8));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));ret=0x100000;debug=ret+16;tracks=ret+32;stop=ret+48
 for a in [ret,debug,tracks,stop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4a4e9e8,debug),(0x4ad03b0,tracks),(0x4ad0370,stop)]:Q(a,v)
 action=0x200000;W(action+0x120,3000);W(action+0x148,2970);u.mem_write(action+0x23b,bytes([immediate]));events=[]
 def hook(c,a,n,d):
  if a==debug:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==tracks:events.append(['tracks',c.reg_read(UC_ARM64_REG_W1)])
  elif a==stop:events.append(['request-stop',c.reg_read(UC_ARM64_REG_W1)])
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,action),(UC_ARM64_REG_W1,requested),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2d267d0,ret,count=10000)
 return {'requestedCurrentMs':requested,'oldStoredCurrentMs':2970,'immediateStopFlag':bool(immediate),'storedCurrentMs':struct.unpack('<I',u.mem_read(action+0x148,4))[0],'events':events}
def main():
 captures={}
 for n,target in [('buff-a8-vtable',0x2d2aa50),('buff-a8-body',0x2d2aa4c),('stop-queue-enqueue',0x3504510),('action-create-body',0x35034dc)]:
  p=EXT/(n+'.bin');end=EXT/(n+'-end.bin');assert p.read_bytes()==end.read_bytes();assert struct.unpack('<Q',p.read_bytes())[0]-0x72faec6000==target;captures[n]={'receipt':json.loads(p.with_suffix('.bin.json').read_text()),'endReceipt':json.loads(end.with_suffix('.bin.json').read_text()),'targetRva':hex(target)}
 fixtures=[{'appendDuringPostDrain':v,'events':manager_fixture(v)}for v in [False,True]]
 assert [x[0]for x in fixtures[0]['events']]==['stop','clear-stop-queue','update','stop','clear-stop-queue']
 assert [x[0]for x in fixtures[1]['events']]==['stop','clear-stop-queue','update','stop','stop','clear-stop-queue']
 deps=[]
 for n in ['hou-yi-passive-dispatch.json','basic-projectile-action-rate.json','child-action-schedule.json','fixed-clock.json']:
  p=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(p.read_bytes())})
 r=ROOT/'public/reference/native-combat/basic-projectile-action-rate.json';reset=json.loads(r.read_text())['resetGlobalObservation'];assert reset['sourcePairs']['installed-reset']['rawInt64Pair']==[1,1]
 proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Prepared fresh169920/169900 action unit-rate/startup and ordinary non-reentrant ActionManager phase policy; not livebufforwholebattle scheduler','dependencies':deps,'captures':captures,'sharedResetObservation':reset,'managerFixtures':fixtures,'completionFixtures':[completion_fixture(3000,0),completion_fixture(3001,0),completion_fixture(3001,1)],'rate':{'fresh':'Buffinstallation36ac288→3503c88→4b24030=35034dc createsAction;Actionconstructor2d25248 callsreset4ad0540=2d28908. Resetunitpair1/1 source is dependency guardedobservation;ctorliteral0/1isnotinstalledrate.','current':'Actionsetup2d269c4 storescurrent148=0 at2d26aa0.','buffNotBullet':'ConcreteBuffContextvtable48bebc0+a8→2d2aa50→4ad0668=2d2aa4c RET, distinct fromBulletContexta8 property18/aux150 callback. Do notborrowBulletcontextfactor64/AC oraux150 admissionforBuff.','qualification':'SelectedsourceP2E1/P1E1functiontracks donotrequestplay-speed changes. Freshreset/nootherwriter andordinary pause/enable/depthconditionsareexplicit; factoryhooks/externalaliaswritesnotexhaustivelyexcluded.'},'initialTick':{'source':'Row3b1==1→BuffContext60;169920/169900 true.36accc8..ce4 obtainsglobalroot→3a0→58 andpasseswholeintegerdelta toAction.Update beforeinitializerreturns. It isnotparentovershootorparentActionrate.','conditionalResult':'Freshcurrent0 andunitrate givesrequestedcurrent=FrameSynchr58. Guardedhelperrequires1..999ms soinitialselectedeventsareenteredwithoutcrossingcheckorfullactionend.','normalBirthPass':'Creationinongoingmanager snapshotinsertsmapbutnotalreadycapturedsnapshot; noextra normalupdateinbirthpass. Nextpassnormalupdateseparatefromsynchronousinitialtick.'},'managerPhases':{'enabledGate':'manager213 musttrue','preDrain':'3502c44..ca0 scansqueue170/count18c,re-readingcount,callingActionStop(w1=1,w2=0). Thenqueueclear.','snapshot':'3502cb8 mapcount9c captured;copiesvalidprefix into58,snapshotcount74fixed;normalupdateskipAction231=true.','postDrain':'3502d7c..dd4 processesnewqueuewithsameimmediatestopanddynamiccount;tailclearsqueue. StoprequestsinsideActionupdatesdrainbeforethismanagercallreturns underdepth0/nonreentry.','enqueue':'ActionStopfalse2d26128..188 sets231/237 then4b240a0=3504510 appendsownhandletoqueue170.','outsidePass':'Stoprequestedbeforepassdrainsnextenabledpassprestage. NodefaultUI/render-frame delayinferred.'},'completionCorrection':{'requestedVsStored':'Action2d267d0 comparesrequestedw20againstlength120. Requested>lengthstoresclampedlength148,updatetracksatendthenrequestsstop. Stored148alonecannotdetectstrictcrossing.','169920':'Action23btrue copiedrow3b2; stoptrue immediateDurationleave ifdepth0.','169900':'Action23bfalse; naturalcrossingrequeststheordinarydeferredstopjustlikereplacement. Function113remainsuntilownDurationleave inpre/postdrain.','supersedes':'Earliernative-hou-yi-passive-state.ts immediate169900removalonrequestedcrossing wasincorrect; currenthelpermarksitpending andstoresclamped3000. Olddispatchproofbytesstayimmutable; thisproofrefinescompletiontiming.'},'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()}for a,n in [(0x36ac24c,0x44),(0x3503c88,12),(0x35034dc,0x1a0),(0x2d253b4,0x18),(0x2d28908,0x90),(0x2d26a6c,0x40),(0x2d2aa4c,0x10),(0x36acc54,0x94),(0x3504510,0x98),(0x3502c18,0x1fc),(0x2d267d0,0x1c8)]],'fixtureContract':{'manager':'originalcompleteUpdatebody withpreparedvalidcontainers;containerclear/copy/ActionUpdate/ActionStoprecorded stubs; no targetcalls','phaseFixtures':'queuebeforepass +stoprequestduringtick; secondfixturealsoappendduringpostdrain','notCompleteBattle':'ActualFrameSynchrcadence,callbackregistration/iterationorderwithinactive map,bodypause/hookwritesandselectedbuffsnapshotremainexplicit'}}
 p=ROOT/'public/reference/native-combat/hou-yi-passive-clock.json';p.write_text(json.dumps(proof,indent=2)+'\n');h=sha(p.read_bytes());(ROOT/'src/native-hou-yi-passive-clock-profile.ts').write_text("// Generated source policy; conditional prepared execution only.\nexport const NATIVE_HOU_YI_PASSIVE_CLOCK_PROOF = "+json.dumps({'url':'/reference/native-combat/hou-yi-passive-clock.json','sha256':h})+" as const;\n");print(h)
if __name__=='__main__':main()
