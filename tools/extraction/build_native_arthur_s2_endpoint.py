"""Host-only retained ARM64 endpoint chain; no target invocations."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2]
p=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so')
f=p.open('rb');e=ELFFile(f);segs=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rs={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
def data(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
ranges=[('Outer Action delta update',0x2d265f8,0x1d8),('Requested time runner',0x2d267d0,0x1c8),('Action forward stage',0x2d26e90,0x2ac),('Track clock',0x2d1f36c,0x30),('Single-event track runner',0x2d1f39c,0x394),('HitDuration cadence',0x2f48dac,0x248)]
def fixture(times):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 pages=set()
 for _,a,n in ranges:
  for page in range(a&~4095,(a+n+4095)&~4095,4096):pages.add(page)
 for page in [0x4a4e000,0x4ad0000,0x4acf000,0x49b0000,0x4ae5000,0x4bc9000]:pages.add(page)
 for page in pages:u.mem_map(page,4096)
 u.mem_map(0x100000,0x1000);u.mem_map(0x200000,0x20000);u.mem_map(0x300000,0x10000)
 for _,a,n in ranges:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));R=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 for a,v in rs.items():
  if a&~4095 in pages:Q(a,v)
 RET=0x100000;NOP=0x100010;FALSE=0x100020;STOP=0x100030;DURATION=0x100040;WORK=0x100050
 for a in[RET,NOP,FALSE,STOP,DURATION,WORK]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4a4e9c0,NOP),(0x4a4e9c8,NOP),(0x4a4e9e8,FALSE),(0x4ad0370,STOP),(0x4acfe80,DURATION),(0x4ae51b8,WORK),(0x4ad0058,NOP),(0x4bc9948,NOP)]:Q(a,v)
 A=0x200000;ARR=0x201000;TR=0x202000;TP=0x203000;EV=0x204000;VT=0x205000;DEF=0x206000;GO=0x207000;HANDLE=0x208000;LOG=0x209000;KEY=0x20a000;ACT=0x20b000;ET=0x20c000
 Q(0x49b0390,HANDLE);Q(0x49b0378,HANDLE);Q(HANDLE,LOG)
 Q(A+0x190,ARR);W(A+0x1ac,1);W(A+0x120,5000);Q(A+0x18,DEF);Q(DEF+0x10,GO)
 Q(ARR,TR);Q(TR+0x10,TP);Q(TR+0x50,A);B(TR+0x7b,1);B(TR+0x79,1);W(TR+0x18,1);Q(TR+0x1c,EV);W(TR+0x34,1);Q(TR+0x38,EV);B(TP+0x6b,1)
 Q(EV,VT);Q(VT+0xb0,NOP);Q(VT+0xd0,0x2f48dac);W(EV+0x34,5000);Q(EV+0x250,ACT);W(ACT+0xc,7);W(EV+0x258,7);Q(EV+0xc8,ET);B(EV+0x337,1);W(EV+0x324,100)
 Q(0x49b0c30,KEY);Q(KEY,KEY);Q(A+0x1d0,KEY)
 trace=[];current=None;stopped=False
 def hook(uc,a,n,_):
  nonlocal stopped
  if a==FALSE:uc.reg_write(UC_ARM64_REG_W0,0)
  elif a==DURATION:uc.reg_write(UC_ARM64_REG_W0,5000)
  elif a==STOP:stopped=True;trace.append({'kind':'stop','requestedMs':current,'nowMs':R(A+0x148),'deltaMs':R(A+0x108)})
  elif a==0x2f48dac:trace.append({'kind':'cadence','requestedMs':current,'nowMs':uc.reg_read(UC_ARM64_REG_W2),'deltaMs':R(A+0x108)})
  elif a==WORK:trace.append({'kind':'worker','requestedMs':current,'nowMs':R(EV+0x314)})
 u.hook_add(UC_HOOK_CODE,hook);results=[]
 for current in times:
  assert not stopped
  before=len(trace);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,A);u.reg_write(UC_ARM64_REG_W1,current);u.reg_write(UC_ARM64_REG_LR,RET)
  try:u.emu_start(0x2d267d0,RET,count=20000)
  except UcError:print('failed',hex(u.reg_read(UC_ARM64_REG_PC)),trace);raise
  results.append({'requestedMs':current,'nowMs':R(A+0x148),'deltaMs':R(A+0x108),'accumulatorMs':R(EV+0x318),'stopped':stopped,'trace':trace[before:]})
 return {'times':times,'results':results}
fixtures=[fixture(t)for t in[[0,5000,5001],[0,4050,5040],[0,100,5000,5001],[0,100,200,300,400,500,600,700,800,900,1000,1100,1200,1300,1400,1500,1600,1700,1800,1900,2000,2100,2200,2300,2400,2500,2600,2700,2800,2900,3000,3100,3200,3300,3400,3500,3600,3700,3800,3900,4000,4100,4200,4300,4400,4500,4600,4700,4800,4900,5000,5001]]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);sha=lambda b:hashlib.sha256(b).hexdigest()
proof={'schemaVersion':1,'nativeImageSha256':sha(p.read_bytes()),'conclusion':'No old-current>=length early return. Exact5000 stays live; first strict crossing invokes stage at5000 with delta0 if oldcurrent5000, then requests stop. Active duration event invokes cadence again; one outstanding100ms accumulator interval may invoke one worker with unchanged time.','sourceCallChain':['Action.Update2d265f8 adds scaled delta to current148 without end guard','Requested runner2d267d0 strictcrossing writes current=min(request,length),delta=current−old then invokes2d26e90 beforestop','Stage active zero-condition track calls2d1f36c withclampednow; ordinary conditionalactivepath instead addsAction108 totrack68','Track2d1f36c storesprevious/current evenifequal','Single durationevent2d1f39c keepsendinclusive and callsvirtuald0 foractiveeventwithouttimechangeguard','HitDuration2f48dac consumesatmostone100ms intervalevenifdelta0'], 'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'actual':['Requested runner','Forward Action stage','Track clock','Single-event duration runner','HitDuration cadence'],'stubs':['Logger/debugfalse','Action.Stop recordsrequest (native stop sideeffects not executed)','Track.GetLength returns selected5000','HitDuration expensive worker records invocation','Action result publication no-op','Event enter and active-vector append no-op: alreadyactive event fixture; no enter-sideeffect claim'],'admissions':['Alreadyactive single durationtrack and event; source5000 end/start0 initialized','No deferredStop/finishveto/validparent retention','No conditionaltrack restart or reentrancy; no global outermanager scheduling guarantee','Cadence receiver valid, no c4/33bskip; ordinary fixedinterval100; actual damage/candidatefilter not executed']},'fixtures':fixtures,'code':[{'label':name,'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(data(a,n),a)]}for name,a,n in ranges]}
out=root/'public/reference/native-combat/arthur-s2-endpoint.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),[(f['times'][-2:],f['results'][-1])for f in fixtures])
