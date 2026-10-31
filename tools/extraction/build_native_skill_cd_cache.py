"""Original cache refresh composed with original owner/property GetCD."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
seed=ROOT/'tools/extraction/build_native_skill_cdr.py';ns={'__file__':str(seed)}
seedText=seed.read_text();fixtureLine=next(n.lineno for n in ast.parse(seedText).body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='fixtures'for t in n.targets))
definitions=''.join(seedText.splitlines(keepends=True)[:fixtureLine-1]);exec(compile(definitions,str(seed),'exec'),ns)
u=ns['u'];ensure=ns['ensure'];word=ns['word'];pointer=ns['pointer'];encode=ns['encode'];CD=ns['CD'];SLOT=ns['SLOT'];OWNER=ns['OWNER'];PROP=ns['PROP'];RET=ns['RET']
VTable=0x4730460;GLOBAL=0x280000;DEBUG=0x281000;C0=0x282000;C1=0x283000;C2=0x284000;RECEIVER=0x285000;EVENT=0x286000;DEBUGVT=0x287000;PUBLISH=RET+0x20
ALT_CFG=0x288000;ALT_ROW=0x289000;ALT_HANDLE=0x28a000
for a in [GLOBAL,DEBUG,C0,C1,C2,RECEIVER,EVENT,DEBUGVT,ALT_CFG,ALT_ROW,ALT_HANDLE]:ensure(a,4096)
regions=[('complete cache refresh',0x2c48988,0x1c8),('GetCD virtual thunk',0x2c488a4,0xc),
 ('debug gate',0x232de28,0x88),('current configured skill ID getter',0x2fabf84,0x58),
 ('raw row getter',0x2d2c1d8,8),('notification ID502 forwarding',0x3942fb4,0x14),('preferred config installer',0x2fa8500,0x9c)]
for _,a,n in regions:ensure(a,n);u.mem_write(a,data(a,n))
links={0x47304d0:rel[0x47304d0],0x4ac6240:rel[0x4ac6240],0x4a4e9e8:rel[0x4a4e9e8],
 0x4ae9e38:rel[0x4ae9e38],0x4ad07a0:rel[0x4ad07a0],0x4b5dfd0:rel[0x4b5dfd0]}
for a,v in links.items():ensure(a,8);pointer(a,v)
ensure(0x4b5b660,8);pointer(0x4b5b660,PUBLISH);u.mem_write(PUBLISH,bytes.fromhex('c0035fd6'))
active=None
def signed(n):return struct.unpack('<i',struct.pack('<I',n&0xffffffff))[0]
def decode(offset):
 v=struct.unpack('<I',u.mem_read(CD+offset,4))[0];return signed((v>>13)|(v<<19))
def state():return dict(remainingMs=decode(0x3c),totalMs=decode(0x40),cachedCalculatedMs=decode(0x44),ready=bool(u.mem_read(SLOT+0x35,1)[0]))
def hook(uc,a,n,_):
 if active is None:return
 if a==0x2c48304:active['nativeCalculations']+=1
 if a==0x232de28:active['originalDebugQueries']+=1
 if a==ns['LOG']:active['stageLogs'].append(dict(stageId=uc.reg_read(UC_ARM64_REG_W0),value=struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X1),4))[0]))
 if a==PUBLISH:
  packet=uc.reg_read(UC_ARM64_REG_X2);b=bytes(uc.mem_read(packet,0x2a))
  active['notifications'].append(dict(eventId=uc.reg_read(UC_ARM64_REG_W1),slotIndex=struct.unpack_from('<i',b,0x18)[0],
   value1=struct.unpack_from('<i',b,0x1c)[0],value2=struct.unpack_from('<i',b,0x20)[0],skillId=struct.unpack_from('<i',b,0x24)[0],
   flags=list(b[0x28:0x2a]),ownerGeneration=struct.unpack_from('<I',b,8)[0],ownerHandleValid=struct.unpack_from('<Q',b)[0]==OWNER,bytesHex=b.hex()))
u.hook_add(UC_HOOK_CODE,hook)
def fixture(skill,slot,before,extra54,notify,disabled=False,ownerValid=True,rank=1,preferred14231=False):
 global active
 prepared=ns['fixture'](skill,slot,rank=rank,extra54=extra54,ownerValid=ownerValid)
 preferred=None
 if preferred14231:
  raw=ns['table'][372248:372248+1088];assert struct.unpack_from('<i',raw)[0]==14231
  for a in [ALT_CFG,ALT_ROW,ALT_HANDLE]:u.mem_write(a,bytes(4096))
  u.mem_write(ALT_ROW,raw);pointer(ALT_CFG+0x88,ALT_ROW);word(ALT_CFG+8,2);word(ALT_CFG+0xc,3);pointer(ALT_HANDLE,ALT_CFG);word(ALT_HANDLE+8,3)
  u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,SLOT);u.reg_write(UC_ARM64_REG_X1,ALT_HANDLE);u.reg_write(UC_ARM64_REG_LR,RET)
  u.emu_start(0x2fa8500,RET,count=10000)
  assert struct.unpack('<Q',u.mem_read(SLOT+0xe0,8))[0]==ns['CFG']
  assert struct.unpack('<Q',u.mem_read(SLOT+0x1e0,8))[0]==ALT_CFG
  preferred=dict(skillId=14231,rowBytesHex=raw.hex(),rowSha256=sha(raw),sourceByteOffset=372248,actualInstaller='0x2fa8500',baseE0Unchanged=True)
 # The preparation computes through the same original GetCD once; its scalar
 # is recorded separately, then the exact four timer fields are supplied here.
 pointer(CD,VTable);word(OWNER+8,2)
 for o,k in [(0x3c,'remainingMs'),(0x40,'totalMs'),(0x44,'cachedCalculatedMs')]:encode(CD+o,before[k])
 u.mem_write(SLOT+0x35,bytes([int(before['ready'])]));u.mem_write(CD+0x38,bytes([int(disabled)]))
 for a in [GLOBAL,DEBUG,C0,C1,C2,RECEIVER,EVENT,DEBUGVT]:u.mem_write(a,bytes(4096))
 for a,v in [(0x49b0390,GLOBAL),(GLOBAL,DEBUG),(DEBUG,DEBUGVT),(0x49afff0,C0),(C0,C1),(C1,C2),(C2+0x3e8,RECEIVER),(0x49b0050,EVENT),(EVENT,EVENT+0x100)]:ensure(a,8);pointer(a,v)
 active=dict(nativeCalculations=0,originalDebugQueries=0,notifications=[],stageLogs=[])
 u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,CD);u.reg_write(UC_ARM64_REG_W1,int(notify));u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_LR,RET)
 try:u.emu_start(0x2c48988,RET,count=100000)
 except Exception:print('FAULT',hex(u.reg_read(UC_ARM64_REG_PC)),hex(u.reg_read(UC_ARM64_REG_LR)));raise
 result=dict(skillId=skill,slotIndex=slot,rank=rank,preferred=preferred,before=before,extra54=extra54,notify=notify,cacheDisabled38=disabled,ownerValid=ownerValid,
  preparedNativeCalculatedMs=prepared['nativeCalculatedMs'],after=state(),ownerReferenceCountAfter=struct.unpack('<I',u.mem_read(OWNER+8,4))[0],**active)
 active=None;return result
fixtures=[]
for sid in ns['rows']:
 slot=6 if sid==80115 else sid%100//10
 base=struct.unpack_from('<i',ns['rows'][sid],192)[0]
 for notify in [False,True]:
  for remaining,total,cache,ready,gear,disabled in [(1500,base,base,False,1000,False),(0,base,base,True,1000,False),(1500,base,base,False,0,False),(1500,base,base,False,1000,True)]:
   fixtures.append(fixture(sid,slot,dict(remainingMs=remaining,totalMs=total,cachedCalculatedMs=cache,ready=ready),gear,notify,disabled))
for sid,slot in [(14210,1),(80115,6)]:
 fixtures.append(fixture(sid,slot,dict(remainingMs=77,totalMs=99,cachedCalculatedMs=1,ready=False),3000,True,ownerValid=False))
for rank in [1,2,3]:
 for gear in [0,750]:fixtures.append(fixture(14230,3,dict(remainingMs=1500,totalMs=25000,cachedCalculatedMs=19999,ready=False),gear,True,rank=rank,preferred14231=True))
if __name__=='__main__':
 deps=['public/reference/native-combat/skill-cdr.json','public/reference/native-combat/basic-attack-cd-state.json','public/reference/native-combat/basic-attack-cooldown.json']
 allRegions=regions+[('whole GetCD',0x2c48304,0x5a0)]+ns['ns']['regions']
 doc=dict(schemaVersion=1,scope='Whole original cache refresh composed with ordinary owner/property GetCD; nonmutating notification endpoint, no live cache timing observation.',
  generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
  helper=dict(path='src/native-skill-cd-cache.ts',sha256=sha((ROOT/'src/native-skill-cd-cache.ts').read_bytes())),
  nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),
  harnessDefinition=dict(path=str(seed.relative_to(ROOT)),sha256=sha(seed.read_bytes()),definitionsSha256=sha(definitions.encode()),previousPublishingCodeExecuted=False),
  dependencies=[dict(path=x,sha256=sha((ROOT/x).read_bytes()))for x in deps],
  pointerFixups={hex(a):hex(v)for a,v in {**ns['ns']['slots'],0x4ac4b48:rel[0x4ac4b48],**links}.items()},
  code=[dict(label=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in allRegions],
  fixtures=fixtures,
  emulation=dict(engine='Host Unicorn ARM64',targetInvocations=0,wholeOriginalRefresh=True,wholeOriginalGetCD=True,wholeOrdinaryPropertyGetter=True,
   calculationOutputStubs=0,configIdOutputStubs=0,timerStateOutputStubs=0,
   preparation='Existing exact ordinary GetCD fixture initializes typed carriers and computes once before supplied timer fields; no old publishing code runs.',
   endpoints=['GetCD logging records scalars without mutation','Native notification502 wrapper runs, then the final subscriber dispatcher only records its exact packet.'],
   debug='Original232de28 runs with declared zero debug feature mask; it is not a supplied return result.'),
  contract=dict(guard='CD38 nonzero returns before calculation/debug/cache comparison/notification.',
   cache='Otherwise actual GetCD is compared with decoded44. Difference writes only44, encodedROR19. Remaining3c,total40 and Slot35 are preserved.',
   notify='Only changed cache with notify bit0 set emits source event502. Both scalar packet values are the newly written cache, not old/new. Original current-config ID getter supplies rowID.',
   preferred='Actual2fa8500 changes preferred1e0 only. CurrentGetCD2c48418..438 resolves baseE0/e8→row88, so14231 preferred does not replace14230 base cooldown. Six rank/equipment cases prove this by original execution.'),
  limits=['Only ordinary nonbasic1/2/3/6 profiles, source current rows and unmodified GetCD/owner fields are composed.',
   'Notification listeners may have additional effects; these fixtures explicitly exclude subscriber mutation and do not claim UI delivery.',
   'Cache refresh caller scheduling and property-change registration are separate from this worker.',
   'Preferred-config installation does not by itself establish full AngelaR replacement/recast/root-stop ordering or active native slot state.',
   'No Game edits, live process reads, native target invocations, hooks or writes.'])
 out=ROOT/'public/reference/native-combat/skill-cd-cache.json';out.write_text(json.dumps(doc,indent=2)+'\n')
 print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
