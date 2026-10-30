"""Fresh time0 selected event-entry boundary; isolated original runner fixtures."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data

def fixture(duration,current,eventStart=0,eventLength=3000,actionLength=3000):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2d1f000,0x1000),(0x4bc9000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2d1f39c,data(0x2d1f39c,0x394));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));B=lambda a,v:u.mem_write(a,bytes([v]));ret=0x100000;enter=ret+16;update=ret+32;append=ret+48
 for a in[ret,enter,update,append]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 track=0x200000;event=0x201000;evtable=0x202000;action=0x203000;template=0x204000;acttemplate=0x205000;rootdef=0x206000
 Q(track+0x1c,event);Q(track+0x50,action);Q(track+0x10,template);Q(action+0x18,acttemplate);Q(acttemplate+0x10,rootdef);Q(event,evtable);W(track+0x18,1);W(event+0x30,eventStart);W(event+0x34,eventLength if duration else 0);W(action+0x120,actionLength if duration else 1000);B(template+0x6b,int(duration));Q(evtable+0xb0,enter);Q(evtable+0xd0,update);Q(0x4bc9948,append);events=[]
 def hook(c,a,n,d):
  if a==enter:events.append(['enter',current])
  elif a==update:events.append(['update',c.reg_read(UC_ARM64_REG_W2)])
  elif a==append:W(track+0x34,1);Q(track+0x38,event)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,track),(UC_ARM64_REG_W1,current),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2d1f39c,ret,count=10000)
 return {'eventFamily':'Duration'if duration else'Tick','startMs':0,'freshPreviousTrackTimeMs':0,'currentMs':current,'events':events}
def main():
 fs=[fixture(d,t)for d in[False,True]for t in[0,16]];assert fs[0]['events']==[]and fs[2]['events']==[];assert fs[1]['events']==[['enter',16]]and fs[3]['events']==[['enter',16],['update',16]]
 deps=[]
 for n in['hou-yi-passive-clock.json','hou-yi-passive-dispatch.json']:
  p=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(p.read_bytes())})
 proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Fresh sourceTrack previous0/eventstart0 gate for selected Tick/Duration atinitialActioncurrent0; guarded zero-framepolicy, no universalstartupsideeffects','dependencies':deps,'fixtures':fs,'sourceFlow':['FreshActionsetupcurrent148=0;ActionUpdatepasses0throughunitratearithmetic,doesnotreplacewith66.','EligiblefreshTrackreset2d20014 clears68/6c;Actiontrackdispatcher2d270c4..d8 addsAction108 toTrack68. Atinitialdelta0,currentandpreviousremain0.','Single-eventDurationrunner2d1f41c branchesstart>=current;Actionlength>start at2d1f42c..30 skipstime0enter. Tickrunner2d1f600..618 hasanalogousgate. Atfirstpositivecurrent16 withprevious0,bothentertheirstart0event; Durationalsoordinaryupdatesrelative16.'],'policy':{'initialFrameDelta0':'Actioninitialupdateisrequestedwith0;selectedliteralstart0eventsdoNOTenterinpreparedfreshprev0branch. Buffcontextandlayerregistrationmayalreadyexistbutfunction4/113andfilter169910eventsideeffectsawaitpositiveeligiblepass.','adapter':'Zero helperreturnsstateAdapterReady=false; donotcall acceptMainHitPrepared asifzero-frameinitialeventsideffectswerealreadyapplied. Neverfabricate66ms.','positiveFrame':'Existingguarded1..999msbranchhasselectedtime0eventsenteredafter successfulnativeinitialtick.'},'fixtureContract':{'originalCompleteRunner':True,'stubs':['evententer/update callbacksrecorded','active-durationvectorappendprepared'],'nativeTargetCalls':0,'freshPrevious0ValidActionAndNoNetworkConditionalGuards':True},'code':[{'rva':hex(a),'length':n,'bytesHex':data(a,n).hex(),'sha256':sha(data(a,n))}for a,n in[(0x2d1f39c,0x394),(0x2d20008,0x20),(0x2d270c4,0x18),(0x2d26784,0x4c)]],'limits':['Otherstartupcallbacks/contextregistrationarenotblanketno-opsat0. Onlyselectedfreshstart0evententryisbound.','PreparingBuffcontextsunderzero initialtickthenmultipleacceptedhitsbeforepositivepassrequiresseparateregistration/pendingenterstate; currentpost-entryadapterrejects0.','No selectednativeFrameSynchr0observation; browserintegerpass0isexplicitlocalinput.']}
 p=ROOT/'public/reference/native-combat/hou-yi-passive-zero-startup.json';p.write_text(json.dumps(proof,indent=2)+'\n');h=sha(p.read_bytes());(ROOT/'src/native-hou-yi-passive-zero-startup-profile.ts').write_text('// Generated original time0 entry boundary.\nexport const NATIVE_HOU_YI_PASSIVE_ZERO_STARTUP_PROOF = '+json.dumps({'url':'/reference/native-combat/hou-yi-passive-zero-startup.json','sha256':h})+' as const;\n');print(h)
if __name__=='__main__':main()
