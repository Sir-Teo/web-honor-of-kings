"""Original movement reason14 through the ordinary active-slot mask and stop path."""
import sys,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
source=ROOT/'public/reference/native-combat/angela-voluntary-abort.json';old=json.loads(source.read_text())
REGIONS=[('complete movement blocking query',0x3589b8c,0x48),('complete controller movement-cache callback',0x35a6e40,0x5c),('complete move-frame storage',0x2c6000c,0xcc)]
assert rel[0x4b2bc88]==0x35a6e40 and rel[0x4b2a2b0]==0x3589b8c and rel[0x4ac7478]==0x2c6000c

def case(phase,cacheOpen,remainingBlocked):
 m=CacheMachine()
 for c in old['code']:m.put(int(c['rva'],16),bytes.fromhex(c['bytesHex']))
 for a,b in old['pointerJoins'].items():m.q(int(a,16),int(b,16))
 for _,a,n in REGIONS:m.put(a,data(a,n))
 # Selected active ordinary Skill/Action and no attached units; restore owner and
 # ActionStop structure from retained independent source proof.
 slot=m.slots[1];skill=slot+0x300;unit=0x1036000;vt=0x1037000;manager=0x1038000
 for obj in [unit,manager,m.action]:m.w(obj+0xc,7);m.w(obj+8,100)
 m.q(slot+0x150,unit);m.q(unit,vt);m.byte(unit+0x8a,1);m.byte(unit+0x10,1)
 m.q(skill,0x473c798);m.q(0x473c810,0x2d292fc);m.byte(m.action+0x23a,1)
 m.q(m.root+0x460,manager);m.w(m.root+0x468,7)
 # Entry/restore uses the actual Forbid helper/mask writer with prepared handles.
 m.put(m.template,bytes(0x100));m.byte(m.template+0xb8,1)
 for off,obj in [(0x38,m.actor),(0x50,m.comp),(0x68,slot)]:m.q(m.event+off,obj);m.w(m.event+off+8,7)
 m.put(0x101d000+0x11,bytes([1])*15);m.run(0x2e81f08,[m.event])
 if phase=='left':
  m.u.reg_write(UC_ARM64_REG_X20,m.event);m.u.reg_write(UC_ARM64_REG_X3,m.template+0xb8)
  m.u.reg_write(UC_ARM64_REG_SP,m.stack);m.u.reg_write(UC_ARM64_REG_LR,m.end);m.u.emu_start(0x2e807bc,0x2e8080c,count=1000)
  assert m.u.reg_read(UC_ARM64_REG_PC)==0x2e8080c
 def endpoint(cell,label):
  a=m.nextStub;m.nextStub+=8;m.put(a,bytes.fromhex('00008052c0035fd6'));m.q(cell,a);m.stubLabels[a]=label;return a
 for cell in [0x4a4e9e8,0x4ab5ed8,0x4a4ea88]:endpoint(cell,'unchanged-optional-hook')
 queue=endpoint(0x4b240a0,'move-abort-queue');recover=endpoint(vt+0x68,'move-abort-recovery')
 endpoint(0x4bdc848,'unchanged-optional-hook');endpoint(0x4b24090,'unchanged-optional-hook')
 tail=endpoint(0x4b35df8,'remaining-move-query');m.q(0x4b2a2b0,0x3589b8c);m.q(0x4ac7478,0x2c6000c)
 frame=0x1039000;m.w(frame+0xc,7);m.w(frame+8,100);m.byte(frame+0x18,131);m.q(m.controller+0x108,frame);m.w(m.controller+0x110,7)
 m.byte(m.cache+0xa4,cacheOpen);calls=[]
 def hook(u,a,n,_):
  if a==0x2fac28c:calls.append(dict(kind='mask-query',reason=u.reg_read(UC_ARM64_REG_W1)))
  elif a==0x2d26068:calls.append(dict(kind='ActionStop',forced=u.reg_read(UC_ARM64_REG_W1),reason=u.reg_read(UC_ARM64_REG_W2)))
  elif a==0x2c4ce90:calls.append(dict(kind='ChangeUnit-abort',incomingReason=u.reg_read(UC_ARM64_REG_W1)))
  elif a==queue:calls.append(dict(kind='queue-endpoint'))
  elif a==recover:m.byte(unit+0x10,0);calls.append(dict(kind='recovery-endpoint'))
  elif a==tail:calls.append(dict(kind='remaining-move-query-endpoint',result=int(remainingBlocked)))
  elif a==0x2c6000c:calls.append(dict(kind='native-move-cache-store'))
 m.u.hook_add(UC_HOOK_CODE,hook)
 # The remaining query endpoint returns its declared result after the hook.
 m.put(tail,bytes.fromhex('20008052c0035fd6'if remainingBlocked else'00008052c0035fd6'))
 m.run(0x35a6e40,[m.controller])
 after=dict(result=m.u.reg_read(UC_ARM64_REG_W0),queued=bool(m.u.mem_read(m.action+0x231,1)[0]),actionHandleCleared=m.rq(skill+0x28)==0,cachedFrame=m.rq(m.cache+0x68)==frame)
 assert after==dict(result=int(phase=='forbid'or remainingBlocked),queued=phase=='left',actionHandleCleared=phase=='left',cachedFrame=cacheOpen and(phase=='forbid'or remainingBlocked)),(calls,after)
 assert calls[0]==dict(kind='mask-query',reason=14)
 if phase=='forbid':assert calls==[dict(kind='mask-query',reason=14),dict(kind='native-move-cache-store')]
 else:
  assert calls[1]==dict(kind='ActionStop',forced=0,reason=0)
  assert calls[3]==dict(kind='ChangeUnit-abort',incomingReason=14)
  assert calls[5]==dict(kind='remaining-move-query-endpoint',result=int(remainingBlocked))
 return dict(phase=phase,cacheOpen=cacheOpen,remainingBlocked=remainingBlocked,calls=calls,after=after)
fixtures=[case(phase,enabled,blocked)for phase in ['forbid','left']for enabled in [False,True]for blocked in [False,True]]
sha=lambda b:hashlib.sha256(b).hexdigest()
harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
dependencies=[source,ROOT/'public/reference/native-combat/angela-input-cache.json']
doc=dict(schema='native-angela-move-abort-v1',scope='Offline original ARM64 movement controller callback/query/storage and shared original mask/stop bodies with declared profiling, queue, recovery and remaining-query endpoints. No target process or REA execution.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/'+str(d.relative_to(ROOT/'public')),sha256=sha(d.read_bytes()))for d in dependencies],
 pointerJoins={hex(a):hex(rel[a])for a in [0x4b2bc88,0x4b2a2b0,0x4b35b88,0x4b35df8,0x4ac7478]},
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],fixtures=fixtures,
 contract=['Whole3589b8c passes literal incoming reason14 to actual component3686a00 before its remaining-query tail. Whole controller35a6e40 invokes that original query and actual move-frame storage2c6000c when denied.',
 'The original Forbid helper denies reason14 until its matching selected mask-restore Leave prefix. Denial does not queue SkillStop/ActionStop or clear the current Skill Action handle. Callback handled1 can still retain no frame when move-cache counterA4 is0.',
 'After mask restoration, actual component/Slot/SkillStop/ActionStop queue nonforcedreason0 and clear the old Skill Action handle; actual ChangeUnit gets incomingreason14. The remaining movement query runs afterward. Its false or true outcome does not undo that stop.',
 'Move storage requires signedcounterA4>=1 andA8false, then replaces its single frame and clearsD5/D6. The selected counter is a prepared independent input here, not proof of an installed movement-cache Duration at every phase.'],
 limits=['Ordinary14210/14220 source Forbid endpoints350/300 are retained independently; these fixtures execute mask entry/restoration, not a new native clock or publication capture.',
 'Prepared valid current actor/component/slot/Skill/Action and moveframe131 references, no attached-unit recursion or shared mask writer. Remaining move query3688860 is an explicit endpoint; no complete controller movement acceptance is claimed.',
 'Movement-cache counter producer, forceA7 alternative, A8writers, cached tap replay, fresh input publication, native UI/global order and other heroes remain separate. Game integration selects repeated held input and keeps its existing pre-first-Action behavior.',
 'No unused component AD/AC field is admitted here. The assembled component cache handle atA8 is kept intact. Existing independent delayed reaction policy is not inferred from this fixture.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-move-abort.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
dest=ROOT/'src/native-angela-move-abort-profile.ts';profile='export const NATIVE_ANGELA_MOVE_ABORT_SOURCE='+json.dumps(dict(url='/reference/native-combat/angela-move-abort.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\n';profileWritten=not dest.exists()or dest.read_text()!=profile
if profileWritten:dest.write_text(profile)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written)+int(profileWritten))))
