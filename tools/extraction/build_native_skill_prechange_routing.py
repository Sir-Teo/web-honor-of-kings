"""Offline managed PreChangeSkillSlot packet→indicator route; native promotion anchors."""
from pathlib import Path
import hashlib,json,struct,sys,sqlite3
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UC_HOOK_MEM_WRITE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');REC=REF/'recovered';sha=lambda b:hashlib.sha256(b).hexdigest()
sys.path.insert(0,str(REC/'basic-input-route'));import core_il2cpp as managed
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));import core_code as native
methodDb=REC/'native-method-map.sqlite';slotDb=REC/'runtime-pointer-slots.sqlite';con=sqlite3.connect('file:'+str(slotDb)+'?mode=ro',uri=True)
slots=[0xe9f5630,0xe9d0fd0,0xea0c2c8,0xe9d1428,0xecd9d98,0xe9d13d8,0xecfa120,0xe9f2198,0xea205b8]
links={a:con.execute('select target_rva from slots where slot_rva=?',(a,)).fetchone()[0]for a in slots}
regions=[(0x5d9f780,0x154),(0x6291008,0xec),(0x5b9c4cc,0x5c),(0x67a078c,0xe8)]
A=0x1000000;CELL=A;PACKET=A+0x100;LINKER=A+0x1000;SKLINK=A+0x2000;ARRAY=A+0x3000;SKILL=A+0x4000;IND=A+0x5000;SLOT=A+0x6000;BATTLE=A+0x7000;FORM=A+0x8000;FORMDATA=A+0x9000;CACHE=A+0xa000;CLASS=A+0xb000;STACK=A+0xf000;RET=0x3000000

def fixture(slot,host,match,form):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a in range(A,A+0x10000,4096):put(a,bytes(4096))
 for a,n in regions:put(a,managed.data(a,n))
 put(RET,bytes(128))
 for a,v in [(CELL,PACKET),(LINKER+0x48,SKLINK),(SKLINK+0x28,ARRAY),(ARRAY+0x18+slot*8,SKILL),(SKILL+0x110,IND),(IND+0x58,SLOT),(FORM+0x10,FORMDATA),(0xf1c0760,CLASS)]:w(a,v)
 for a,v in [(ARRAY+0x10,16),(SLOT+0x30,slot),(FORMDATA+0x174,slot if match else slot+1),(CACHE+8,77),(CLASS+0xe0,1),(PACKET,142)]:w(a,v,'<I')
 w(PACKET+4,slot,'<B')
 for a in [0xf719c48,0xf7198fc,0xf715674]:w(a,1,'<B')
 for a in [0xf1fa830,0xf2009f0]:w(a,CLASS)
 callbacks={0xe9d1428:'actor-linker-provider',0xecd9d98:'type-check-provider',0xe9d13d8:'host-check-provider',0xecfa120:'battle-singleton-provider',0xe9f2198:'fight-form-provider',0xea205b8:'indicator-cache-provider'}
 traps={};i=1
 for got,label in callbacks.items():w(got,RET+i*4);traps[RET+i*4]=label;i+=1
 for got in [0xe9f5630,0xe9d0fd0,0xea0c2c8]:w(got,links[got])
 trace=[];writes=[]
 def hook(u,a,n,_):
  if a==RET:u.emu_stop()
  elif a in traps:
   label=traps[a];trace.append(label)
   result={'actor-linker-provider':LINKER,'type-check-provider':1,'host-check-provider':int(host),'battle-singleton-provider':BATTLE,'fight-form-provider':FORM if form else 0,'indicator-cache-provider':CACHE}[label]
   u.reg_write(UC_ARM64_REG_X0,result)
   if label=='actor-linker-provider':u.reg_write(UC_ARM64_REG_X1,LINKER)
   u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a in [r[0]for r in regions]:trace.append(hex(a))
 def write(u,access,a,n,v,_):
  if A<=a<A+0xc000:writes.append(dict(address=hex(a),size=n,value=v))
 u.hook_add(UC_HOOK_CODE,hook);u.hook_add(UC_HOOK_MEM_WRITE,write)
 u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_X0,CELL);u.reg_write(UC_ARM64_REG_W1,1);u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_LR,RET)
 u.emu_start(0x5d9f780,RET+128,count=10000)
 after=struct.unpack('<I',u.mem_read(CACHE+8,4))[0];assert after==(slot if host and match and form else 77)
 return dict(slotType=slot,hostActor=host,selectedSlotMatches=match,fightFormPresent=form,packetBytesHex=bytes(u.mem_read(PACKET,8)).hex(),packetCursorAfter=hex(struct.unpack('<Q',u.mem_read(CELL,8))[0]),indicatorCacheSlotAfter=after,trace=trace,preparedObjectWrites=writes)
fixtures=[fixture(slot,host,match,form)for slot in [1,3]for host in [False,True]for match in [False,True]for form in [False,True]]
methods=sqlite3.connect('file:'+str(methodDb)+'?mode=ro',uri=True);methods.row_factory=sqlite3.Row
identities=[dict(methods.execute('select * from methods where rva=?',(a,)).fetchone())for a in [0x5d9f780,0x6291008,0x5b9c4cc,0x67a078c,0x5ba381c,0x5ba2834,0x61c67f8,0x6aed188]]
paths=['public/reference/native-combat/angela-r-recast-admission.json','public/reference/native-combat/angela-r-cooldown-recovery.json']
searchSegments=[];directCalls=[];literalLoadCandidates=[]
for seg in native.ss:
 if not seg['p_flags']&1:continue
 raw=native.b[seg['p_offset']:seg['p_offset']+seg['p_filesz']];searchSegments.append(dict(rva=hex(seg['p_vaddr']),length=len(raw),sha256=sha(raw)))
 for off in range(0,len(raw)-3,4):
  instruction=struct.unpack_from('<I',raw,off)[0];pc=seg['p_vaddr']+off
  if instruction&0xfffffc00==0xf9468c00:literalLoadCandidates.append(hex(pc))
  if instruction&0xfc000000==0x94000000:
   displacement=instruction&0x3ffffff
   if displacement&0x2000000:displacement-=0x4000000
   if pc+4*displacement==0x2fa9ff4:directCalls.append(hex(pc))
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),images=[dict(path=str(x.p),sha256=sha(x.p.read_bytes()))for x in [managed,native]],retainedRegistries=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in [methodDb,slotDb]],methods=identities,managedGotBindings=[dict(slot=hex(a),target=hex(v))for a,v in links.items()],dependencies=[dict(path=x,sha256=sha((ROOT/x).read_bytes()))for x in paths],managedCode=[dict(rva=hex(a),bytesHex=managed.data(a,n).hex(),sha256=sha(managed.data(a,n)),instructions=managed.dis(a,n))for a,n in regions],nativeCode=[dict(rva=hex(a),bytesHex=native.data(a,n).hex(),sha256=sha(native.data(a,n)),instructions=native.dis(a,n))for a,n in [(0x2fa9ff4,0x140),(0x3688b1c,0xe0),(0x358f534,0x184),(0x358f6b8,0x70),(0x358f82c,0x38),(0x358fa70,0x1c),(0x358fb94,0x1c),(0x36864c4,0x190),(0x39377b8,0x14)]],promotionSearch=dict(segments=searchSegments,directBlTarget='0x2fa9ff4',directBlMatches=directCalls,literalLdrOffset='0xd18',literalLdrCandidates=literalLoadCandidates,qualification='Instructionaligned BL-immediate search and unsigned64-bit LDR-immediate offsetd18 inventory only. Register-derived/GOT-base valueflow, otherloadforms, dynamicfunctionpointers and alternativecurrent-context setters are not excluded.'),nativeCallBindings=[dict(slot=hex(a),target=hex(native.rel[a]))for a in [0x4ae9d18,0x4b35a88,0x4b35b28,0x4b5c910,0x4b35e88]],nativePromotionBinding=dict(got='0x4ae9d18',target=hex(native.rel[0x4ae9d18]),positiveCaller='0x3688bec',qualifier='Positive directGOT call only; no universal uniqueness proof.'),fixtures=fixtures,contract=['Packetreader5d9f780 flatbranch consumes8bytes: actorIDu32 at0,slotu8 at4, then dispatches6291008 through observedretainedGOTe9f5630.', 'Typed6291008 resolves ActorHelper.GetActorLinker, checks hostActor, then calls managedSkillLinkerComponent5b9c4cc through GOTe9d0fd0. It indexes managedslots and calls indicator67a078c through GOTea0c2c8.', 'Original indicator67a078c gets CBattleSystem.FightForm and conditionally writes IndicatorCacheData+8 using indicator.skillSlot+30 when matching the form selectedslot field. This bounded body makes no SGW/native invocation or preferred→current write.', 'Sixteen whole managed packet→typed→linker→indicator fixtures execute original methods with declared actor/type/host/form/cache providers. The only preparedobject writes are packetcursor and conditionalindicatorcache slot. This is an indicator cache route, not positive evidence of nativeinputpromotion.', 'Positive native2fa9ff4 caller is3688be8..bf4 inside componentExecute3688b1c: fetch selectedSlot from SkillUseContext.slot54, validate handle, promote before reading currentE0. Positivecontrollerroute358f82c calls readiness3685dd8, then admitted laterbranch358fb94..bac calls36864c4. That wrapper emits mutableevent493 before368661c..30 invokesExecute3688b1c. Promotion is later in this route; event493 subscribers are not excluded.', 'Source questions remain: full ordinaryRsecondpress input path before358f534/currentUseParam.slot54 and alternative dynamic/nativepromotion callers. DirectBL/literalGOT search absence is not a proof of fullroute uniqueness.'],limits=['Prepared ActorHelper/type/host/singleton/Form/cache providers are declared fixture endpoints; nativequeue writer/dispatch registration for this packet is not joined here.', 'Observed retained method/GOT maps are historical passive evidence. No current native target/runtime observation is made.', 'This proof does not admit full ordinaryRsecondpress or establish currentE0=14230/currentUseParam.slot54=3 at its controller entry. No assumption from14231 configured20s cooldown.', 'No Game/frozenproof edits, runtime reads, native calls or launches.'])
out=ROOT/'public/reference/native-combat/skill-prechange-routing.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
