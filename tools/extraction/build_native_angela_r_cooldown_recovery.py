"""Bounded Angela R ChangeUnit activation/recovery and Action stop-flag producers."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[(0x2c4c898,0x318),(0x2c4d164,0x420),(0x2fa8500,0x9c),(0x2c4ce90,0x4c),(0x2d28908,0x50),(0x2d260a0,0x14),(0x2d2691c,0x24),(0x2a912f8,0x40),(0x2c4cdc4,0x10)]
A=0x1000000;S=A+0x1000;BASE=A+0x2000;ALT=A+0x3000;CD=A+0x4000;VT=A+0x5000;RC=A+0x6000;DESK=A+0x7000;ST=A+0xf000;END=0x3000000

def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a,n in regions:put(a,data(a,n))
 for a in range(A,A+0x10000,4096):put(a,bytes(4096))
 put(END,bytes(256));u.reg_write(UC_ARM64_REG_SP,ST);u.reg_write(UC_ARM64_REG_LR,END)
 return u,w,put

def unit_fixture(mode,overTime=True):
 u,w,put=machine();w(A,VT);w(VT+0x68,0x2c4d164);w(A+0x40,S);w(A+0x48,7,'<I');w(S+0xc,7,'<I');w(S+8,10,'<I');w(S+0xa8,3,'<I');w(S+0xf8,CD)
 for ctx,sid in[(BASE,14230),(ALT,14231)]:w(ctx+0xc,7,'<I');w(ctx+8,10,'<I');w(ctx+0x10,sid,'<I')
 w(S+0xe0,BASE);w(S+0xe8,7,'<I');w(S+0x1e0,ALT);w(S+0x1e8,7,'<I')
 w(A+0x24,14231 if mode!='recast-zero'else 14230,'<I');w(A+0x28,14230,'<I');w(A+0x18,0 if mode=='recast-zero'else 3300,'<I');w(A+0x1c,0 if mode=='recast-zero'else 3300,'<I');w(A+0x20,0 if mode=='recast-zero'else 3300,'<I')
 w(A+0x10,1,'<B');w(A+0x11,1,'<B');w(A+0x12,int(overTime),'<B');w(A+0x8a,1,'<B')
 w(CD+0x44,25000,'<I') # Declared readable marker, no GetCD/encoded countdown arithmetic in this scope.
 w(0x49afff0,RC);w(RC,DESK);w(DESK,DESK);w(DESK+0x3e8,DESK)
 endpoints={0x4a4e9c8:'debug',0x4b3c2a0:'lookup',0x4ac62d0:'CDStart',0x4b5b760:'activate-notify',0x4b5b770:'recover-notify',0x4b5b780:'combo-notify'}
 labels={};
 for i,(got,name)in enumerate(endpoints.items()):addr=END+4+i*4;w(got,addr);labels[addr]=name
 w(0x49b0050,RC);w(0x4ae9b08,0x2fa8500)
 traces=[]
 def hook(u,a,n,_):
  if a==END:u.emu_stop();return
  if a==0x2fa8500:traces.append(dict(kind='install-preferred',skillId=struct.unpack('<I',u.mem_read(struct.unpack('<Q',u.mem_read(u.reg_read(UC_ARM64_REG_X1),8))[0]+0x10,4))[0]))
  if a not in labels:return
  label=labels[a]
  if label=='lookup':
   sid=u.reg_read(UC_ARM64_REG_W0);ctx=BASE if sid==14230 else ALT;carrier=u.reg_read(UC_ARM64_REG_X8);w(carrier,ctx);w(carrier+8,7,'<I');w(carrier+0x10,0x7000000000000000);traces.append(dict(kind='resolve-config',skillId=sid))
  elif label=='CDStart':traces.append(dict(kind=label,args=[u.reg_read(r)for r in[UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5]],baseSkill=struct.unpack('<I',u.mem_read(BASE+0x10,4))[0],preferredSkill=struct.unpack('<I',u.mem_read(struct.unpack('<Q',u.mem_read(S+0x1e0,8))[0]+0x10,4))[0]))
  elif label!='debug':traces.append(dict(kind=label))
  u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,A);entry=0x2c4d164 if mode=='expiry'else 0x2c4ce90 if mode=='slot-abort'else 0x2c4c898;
 try:u.emu_start(entry,END+0x100,count=10000)
 except UcError:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)),mode);raise
 return dict(mode=mode,bOvertimeCD=overTime,trace=traces,baseE0Pointer=hex(struct.unpack('<Q',u.mem_read(S+0xe0,8))[0]),preferred1E0Pointer=hex(struct.unpack('<Q',u.mem_read(S+0x1e0,8))[0]),unitActive=u.mem_read(A+0x10,1)[0],recoverId=struct.unpack('<I',u.mem_read(A+0x28,4))[0],qualification='Config lookup endpoint supplies valid typed contexts; actual preferred installer executes; CDStart records request only; typed notifications do not dispatch subscribers.')

def resetflag(poison):
 u,w,put=machine();w(0x49b0010,RC);w(0x49b0028,RC);w(RC,DESK);put(A+0x237,bytes([poison])*4);u.reg_write(UC_ARM64_REG_X0,A);u.emu_start(0x2d28914,0x2d28958,count=100)
 return dict(poison=poison,bytes237to23a=bytes(u.mem_read(A+0x237,4)).hex())
def stopflag(previous,reason):
 u,w,put=machine();w(A+0x23a,previous,'<B');u.reg_write(UC_ARM64_REG_X19,A);u.reg_write(UC_ARM64_REG_W2,reason);u.emu_start(0x2d260a0,0x2d260b4,count=20);return dict(previous=previous,reasonW2=reason,flag23a=u.mem_read(A+0x23a,1)[0])
fixtures=[unit_fixture(m,o)for m in['initial','expiry','slot-abort','recast-zero']for o in[True,False]]
paths=[ROOT/'public/reference/native-combat'/n for n in['hero-cooldown-trigger-phases.json','basic-attack-cycle.json','arthur-u1-actual-track-start.json','arthur-u1-cd-trigger.json']]
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in paths],unitFixtures=fixtures,resetFlagFixtures=[resetflag(v)for v in[0,170,255]],stopFlagFixtures=[stopflag(p,r)for p in[0,1]for r in[0,1,2,16]],code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],sourceDefaults=json.loads(paths[1].read_bytes())['defaults'],contract=['FreshActionreset2d28914..50 writes01000000 atAction237, establishing23a=1. Stop incomingreasonW2=1 clearsit; otherreasonspreserveexistingtrue. NaturalActionUpdate2692c..38 requestsreason0, soordinarynaturalstopadmitseligibleflags9=1 track37.','RChangeSkillbAbort templateB1→eventrequest20→unit8a; consumer2c4ce90 invokesunitvirtual68 recovery. It is not a directActionStop. Slot abort paths callActionStop first, then2c4ce90.','OriginalwholeChangeUnitexpiry/recovery2c4d164 doesnotcallActionStop. It restorespreferred14230, thendefaultCDStartifbOvertimeCDtrue, thennotifications. bOvertimeCDdefaulttrue andbothreduceflagsfalse produceW1..W5all0.','Originalzero-timeactivation installsrequestedpreferred14230, sendsactivationnotification, immediatelyinvokesrecoverywhenremaining<=0, installsrecover14230 andrequestsdefaultCDStart. ThusU11authoredCDtrack0 isnotnecessarilytheonlyrequest.','Actual2fa8500preferredinstaller executesinfixtures andleavesSlotE0base14230unchanged. Preferred14231 isnotproofGetCDcalculatesits20000row; base-onlyGetCDcacheproofisindependent.'],limits=['No final3300-versus3750Rterminationclaim: callbacks/subscribers/FSM/inputabort/recastcaller timing androotstopdispatch stillneedcomposition. Rootdeclared3750 andreplacementtimer3300 aredistinct.','Unitfixtures use actualvalidcontextcarriers fromdeclaredlookupendpoint; no wholeHeroSkillData allocation/currentmodeacceptance.','CDStart is a request endpoint, no remaining/countdown/cachedCD mutation claimed. Cachemarker25000 isdeclared andnotanencodedCDcalculation.','Notificationsrecordedwithoutsubscriberdispatch; no assertionthat everyemittednotificationisUI-only.','ResetfragmentandStopflagfragment executeoriginalstores; completeActionStop gates andevent37explicit-slotbodyremainseparatedependencies. No Game/frozen edits.'])
out=ROOT/'public/reference/native-combat/angela-r-cooldown-recovery.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)))
