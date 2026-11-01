"""Whole original rank setter composed with native cache/GetCD; no device access."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
seed=ROOT/'tools/extraction/build_native_skill_cd_cache.py';txt=seed.read_text();line=next(n.lineno for n in ast.parse(txt).body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='fixtures'for t in n.targets));definitions=''.join(txt.splitlines(keepends=True)[:line-1]);ns={'__file__':str(seed)};exec(compile(definitions,str(seed),'exec'),ns)
u=ns['u'];ensure=ns['ensure'];word=ns['word'];pointer=ns['pointer'];SLOT=ns['SLOT'];CD=ns['CD'];OWNER=ns['OWNER'];RET=ns['RET'];STATE=0x28b000;UI=RET+0x40;STATEEND=RET+0x44;NOTE=RET+0x48;CFG=ns['ns']['CFG']
regions=[('whole rank setter',0x2fa9b0c,0x1f8),('rank event538 wrapper',0x3931dd8,0x14),('learned event539 wrapper',0x3931dec,0x14),('source state updater (not executed)',0x2c47540,0x280),('component selected-slot producer',0x368ba64,0x318),('component rank setter thunk',0x368bde4,0xc),('component skill-pool ID setter caller',0x368bdf0,0x84),('component clearing-ranks caller',0x3684e90,0xe0)]
for _,a,n in regions:ensure(a,n);u.mem_write(a,data(a,n))
for a in [STATE]:ensure(a,4096)
for a in [UI,STATEEND,NOTE]:u.mem_write(a,bytes.fromhex('c0035fd6'))
links={0x4ac62a0:0x2c48988,0x4bc1ac8:UI,0x4ac61a8:STATEEND,0x4b5b790:0x3931dd8,0x4b5b7a0:0x3931dec,0x4ae9cd8:0x2fa9b0c}
for a,v in links.items():ensure(a,8);pointer(a,v)
# Generic rank notifications use their own typed packets. Cache502 keeps its
# inherited original wrapper but shares this declared nonmutating endpoint.
pointer(0x4b5b660,NOTE);ensure(0x4b83a58,8);pointer(0x4b83a58,ns['C1']);ensure(0x4b6ba08,8);pointer(0x4b6ba08,ns['EVENT']+0x200)
active=None

def hook(uc,pc,n,_):
 if active is None:return
 if pc==UI:active['order'].append('actor-rank-bridge');active['bridge'].append(dict(actorId=uc.reg_read(UC_ARM64_REG_W0),slotIndex=uc.reg_read(UC_ARM64_REG_W1),rank=uc.reg_read(UC_ARM64_REG_W2)))
 elif pc==STATEEND:active['order'].append('slot-state-update-boundary');active['stateUpdates'].append(dict(notify=uc.reg_read(UC_ARM64_REG_W1)))
 elif pc==0x2c48988:active['order'].append('original-cd-cache-refresh');active['cacheArgs'].append(dict(notify=uc.reg_read(UC_ARM64_REG_W1),override=uc.reg_read(UC_ARM64_REG_W2)))
 elif pc==NOTE:
  event=uc.reg_read(UC_ARM64_REG_W1);payload=bytes(uc.mem_read(uc.reg_read(UC_ARM64_REG_X2),0x32));active['order'].append('event-'+str(event));active['notifications'].append(dict(eventId=event,bytesHex=payload.hex()))
u.hook_add(UC_HOOK_CODE,hook)

def fixture(skill,old,new,gear,ready):
 global active
 slot=skill%100//10;before=dict(remainingMs=0 if ready else 1234,totalMs=54321,cachedCalculatedMs=777777,ready=ready)
 ns['fixture'](skill,slot,before,gear,False,rank=old)
 pointer(SLOT+0xf8,CD);pointer(SLOT+0x110,STATE);word(OWNER+0x58,0);word(OWNER+0x34,skill//100);word(CFG+0x10,skill)
 # Cache fixture resets the global carriers each time, including alias cells.
 pointer(0x4b83a58,ns['C1']);pointer(0x4b6ba08,ns['EVENT']+0x200)
 beforeState=ns['state']();beforeRank=struct.unpack('<i',u.mem_read(SLOT+0x10,4))[0]
 active=dict(order=[],bridge=[],stateUpdates=[],cacheArgs=[],notifications=[])
 u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,SLOT);u.reg_write(UC_ARM64_REG_W1,new);u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_W3,0);u.reg_write(UC_ARM64_REG_W4,0);u.reg_write(UC_ARM64_REG_LR,RET)
 try:u.emu_start(0x2fa9b0c,RET,count=100000)
 except Exception:print('FAULT',hex(u.reg_read(UC_ARM64_REG_PC)),active);raise
 after=ns['state']();rank=struct.unpack('<i',u.mem_read(SLOT+0x10,4))[0];result=dict(skillId=skill,slotIndex=slot,oldRank=beforeRank,newRank=new,extra54=gear,before=beforeState,after=after,actualRankAfter=rank,**active)
 active=None
 assert rank==new
 for key in ['remainingMs','totalMs','ready']:assert after[key]==beforeState[key]
 assert len(result['cacheArgs'])==int(old!=new)
 return result
fixtures=[fixture(sid,old,new,gear,ready)for sid in sorted(ns['ns']['rows'])if sid<100000 and sid not in [80115]for old,new in [(0,1),(1,2),(2,3),(1,1),(3,1)]for gear in [0,750]for ready in [False,True]]
paths=['public/reference/native-combat/skill-cd-cache.json','public/reference/native-combat/skill-rank-cooldown.json','public/reference/native-combat/skill-cdr.json']
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),harness=dict(path=str(seed.relative_to(ROOT)),sha256=sha(seed.read_bytes()),definitionsSha256=sha(definitions.encode()),oldPublishingOrFixturesExecuted=False),dependencies=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in paths],pointerBindings=[dict(slot=hex(a),sourceTarget=hex(rel[a]),fixtureTarget=hex(v))for a,v in links.items()],code=[dict(label=label,rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for label,a,n in regions],fixtures=fixtures,contract=['Source rank setter2fa9b0c (GOT4ae9cd8) compares requested rank with rawSlot10. Equal returns; changed writes newrank then calls CDobjectSlotf8→2c48988(notify1,override0) synchronously.', 'Ordinary prepared slots1/2/3 for configured142/166/169 execute whole original setter/cache/GetCD/property19. Cache44 recomputes using newrank; runningremaining3c,total40 andreadySlot35 remain unchanged under nonmutating endpoint admission.', 'Before cache, ordinary actor58=0/4 branch sends actor-rank bridge3ee3a88 and calls Slot110 stateupdater2c47540(notify0). Fixtures record these boundaries. Full source stateupdater retained: writes its ownstate28 and typednotification, reads Slotready35 but contains no directtimer/ready writes.', 'After cache, setter builds oldrank/newrank/slot/configID payload and dispatches538; oldrank0→positive additionally539. These mutable subscriber effects are excluded, not declared harmless.', 'Component368ba64 selects requestedslot via4b35b08, reuses matching skill or replaces context ifneeded, then calls setter368bd18..30 with rankw19 andflags0. Vtable thunks368bde4 resolve this body. Additional componentclearpath passesrank0 forslots1..4.'],limits=['This proof executes whole setter and cache/GetCD but records actor-rank bridge, Slot110 state updater and generic notification dispatcher as declared nonmutating boundaries. Their dynamic listeners may mutate cooldown state; no universal exclusion is claimed.', 'Selected-slot producer retained as static source only; player upgrade command admission, earnedpoints/maxrank policy and whole caller execution are not established.', 'Fixtures include rankdecrease andrank0 cases to characterize setter arithmetic; this is not a claim those values are accepted by ordinary player input.', 'No runtime reads, native target calls, UI, hooks or process writes. No Game or frozen proof edits.'])
out=ROOT/'public/reference/native-combat/skill-rank-cache-refresh.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
