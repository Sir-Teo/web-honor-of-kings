"""Independent166190 source admission, Duration lifecycle and slot dispatch requests."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
from build_native_arthur_primary_readmission import fixture as admission

def runner(times,end=1250):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2d1f000,4096),(0x4bc9000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2d1f39c,data(0x2d1f39c,0x394));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));ret=0x100000;enter=ret+16;update=ret+32;append=ret+48;leave=ret+64;find=ret+80;remove=ret+96
 for a in[ret,enter,update,append,leave,find,remove]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 track=0x200000;ev=0x201000;vt=0x202000;action=0x203000;template=0x204000;acttemplate=0x205000;rootdef=0x206000
 for a,v in[(track+0x1c,ev),(track+0x50,action),(track+0x10,template),(action+0x18,acttemplate),(acttemplate+0x10,rootdef),(ev,vt),(vt+0xb0,enter),(vt+0xc0,leave),(vt+0xd0,update),(0x4bc9948,append),(0x4bc99b8,find),(0x4bc9968,remove)]:Q(a,v)
 W(track+0x18,1);W(ev+0x34,end);W(action+0x120,end);u.mem_write(template+0x6b,b'\1');events=[];current=0
 def hook(c,a,n,_):
  if a==enter:events.append(['enter',current])
  elif a==leave:events.append(['leave',current])
  elif a==update:events.append(['update',c.reg_read(UC_ARM64_REG_W2)])
  elif a==append:W(track+0x34,1);Q(track+0x38,ev)
  elif a==find:c.reg_write(UC_ARM64_REG_W0,0 if struct.unpack('<I',u.mem_read(track+0x34,4))[0]else 0xffffffff)
  elif a==remove:W(track+0x34,0)
 u.hook_add(UC_HOOK_CODE,hook)
 previous=0
 for current in times:
  W(track+0x6c,previous)
  for r,v in[(UC_ARM64_REG_X0,track),(UC_ARM64_REG_W1,current),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  u.emu_start(0x2d1f39c,ret,count=10000);previous=current
 return dict(times=times,effectiveDurationMs=end,events=events)

def slots(leave=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2e80000,0x2000),(0x4adc000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 start=0x2e8172c if leave else 0x2e80f2c;end=0x2e81ecc if leave else 0x2e816cc;u.mem_write(start,data(start,end-start));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));evt=0x200000;t=0x201000;actor=0x202000;ctrl=0x203000;vt=0x204000;call=0x100000;extra=0x100010
 for a in[call,extra]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(evt+0x10,t),(evt+0x38,actor),(actor+0x158,ctrl),(ctrl,vt),(vt+0x198,call),(vt+0x190,call),(0x4adcb50,extra),(0x4adcb60,extra)]:Q(a,v)
 W(actor+0x160,7);W(ctrl+0xc,7);u.mem_write(t+0xa7,b'\1');u.mem_write(t+0xa9,b'\1');events=[]
 def hook(c,a,n,_):
  if a==call:events.append(dict(slot=c.reg_read(UC_ARM64_REG_W1),arg2=c.reg_read(UC_ARM64_REG_W2),arg3=c.reg_read(UC_ARM64_REG_W3)))
  elif a==extra:events.append(dict(extraHelperArg=c.reg_read(UC_ARM64_REG_W1)))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X19,evt);u.reg_write(UC_ARM64_REG_SP,0x300f00);u.emu_start(start,end,count=10000)
 return dict(operation='leave'if leave else'enter',events=events)

base=json.loads((ROOT/'public/reference/native-combat/arthur-s1-combat.json').read_text());row=next(r for r in base['table79']['rows']if r['id']==166190);r=row['row'];assert [r[k]for k in['bOverlayRule','iOverlayMax','bOverlayMaxGrowType','bIsDisableStopActionWhenOverlayReplace','iDuration','bAgeImmeExcute','bAgeImmeStop']]==[3,1,0,0,1250,1,0];pr=next(p for p in base['programs']if p['logicalPath']==r['strIdPrefab']['text']);assert pr['declaredDurationMs']==1000
admissions=[admission(166190,s)for s in[[],[dict(combineId=166190)],[dict(combineId=166190,actionEnded231=True)],[dict(combineId=166190),dict(combineId=166190)]]];assert all(a['admitted']for a in admissions)
fs=[runner(t)for t in[[0],[1],[0,66,1250,1251],[1251],[1250,1251]]];assert fs[0]['events']==[];assert fs[3]['events']==[['enter',1251],['leave',1251]]
sf=[slots(x)for x in[False,True]];assert all([e['slot']for e in f['events']if'slot'in e]==[1,2,3,4,5,6,7,8,9,15,10,11]for f in sf)
folder=ROOT/'public/reference/native-combat';proof=dict(schemaVersion=1,codeVersion='12.1.1.6',scope='Prepared166190 rule3 and silence Duration/slot request dispatch, no actual controller state claim',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in['arthur-s1-combat','arthur-s1-charged','arthur-primary-readmission','hou-yi-passive-zero-startup','hou-yi-s2-slow-duration']],sourceRow=row,program=pr,admissionFixtures=admissions,durationFixtures=fs,skillDispatchFixtures=sf,sourceDurationFixture=next(f for f in base['durationFixtures']if f['combineId']==166190),code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in[('Complete single-event runner',0x2d1f39c,0x394),('ForbidSkill enter dispatch',0x2e80f2c,0x7a0),('ForbidSkill leave dispatch',0x2e8172c,0x7a0)]],contract=dict(admission='Exact target-owned list+combine166190, empty caster/originator filter; rule3/max1 stops eligible old contexts then admits incoming1. Source getter and bulk-stop predicates differ as in readmission proof. Non-immediate stop does not force synchronous controller leave.',startup='Row immediate1, ordinary unit-rate/d720false successful request in captured manager snapshot gets complete current FrameDelta. Context registration can exist atdelta0; selected fresh Duration start0 waits untilpositive.',duration='Row1250 rescales source1000 Action and full1000 Duration to1250 under admitted no-modifier initialization. Effective selected duration after resistance/source observers/overrides is required caller input;1250 is not universal current remaining.',lifecycle='Fresh0 no entry; positive<=end enters/updates. Exactend remainsactive; strictcross enters iffresh then leaves withnoordinaryupdate. A freshwhole-skip can emit enter+leave inonepass. Callback/condition mutation and externally stopped event cleanup require separate admission.',control='Literal nonOrgan aggregate condition; target actor1; skill0 filtered out, movementfalse. Actual controller virtual198 enter/190 leave records requests for slots1..11and15 under default filters, plus additional helper. Core1/2/3 subset all receive requests. Separate SetBehaviourModeTick asks delayStopCurSkilltrue ignoreSlotParam1; its live arbitration remains separate.'),fixtureContract=dict(targetCalls=0,runnerStubs=['enter/update/leave only record','active Duration vector append/find/remove modeled'],skillDispatchStubs=['controller virtual198/190 request recorder','additional helper recorded; actual downstream state/counters not executed'],admission='Whole original admission/getter/effective-max/bulk executed using source166190 row; prior fixture contract inherited.'),limits=['No current remaining timer, recipient effective tenacity/property28 or CTRLREDUCE/property17, duration source148 observers or global coefficient/base selected value is asserted.','No actual controller availability, immunity, callback install/refcount restoration or effective cast-request arbitration follows from recorded virtual calls.','Natural stop finalclampedAction update may reach exactend and then Action cleanup delivers leave through other lifecycle; actual manager ordering remains caller-owned.','Literal ordinary categories only; special summoned actor/body/config overrides remain excluded.'])
p=folder/'arthur-silence.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());profile=dict(proofUrl='/reference/native-combat/arthur-silence.json',proofSha256=digest,combineId=166190,overlayRule=3,maxOverlay=1,nominalDurationMs=1250,authoredDurationMs=1000,immediateExecute=True,immediateStop=False,skillSlots=[1,2,3,4,5,6,7,8,9,15,10,11],forbidMove=False)
(ROOT/'src/native-arthur-silence-profile.ts').write_text('export const NATIVE_ARTHUR_SILENCE_PROFILE='+json.dumps(profile)+' as const;\n');print(digest)
