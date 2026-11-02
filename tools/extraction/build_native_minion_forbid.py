"""Original balanced Forbid counters composed with normal ObjAgent admission."""
from pathlib import Path
import hashlib,json,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,resolve,ELF
from native_minion_forbid_fixture import fixture,CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
sequences=[[],['enter','leave'],['enter','enter','leave','leave'],['move-enter','skill-enter','move-leave','skill-leave'],['skill-enter','move-enter','skill-leave','move-leave'],['enter','move-enter','skill-enter','leave','move-leave','skill-leave']]
fixtures=[fixture(ops,entity_can_move=move,ready=ready,root_valid=valid)for ops in sequences for move in [0,1,2]for ready in [False,True]for valid in [False,True]]
for f in fixtures:
 move=skill=0
 for s in f['steps']:
  op=s['operation']
  move+=int(op in ['enter','move-enter'])-int(op in ['leave','move-leave'])
  skill+=int(op in ['enter','skill-enter'])-int(op in ['leave','skill-leave'])
  assert(s['moveCounter'],s['skillCounter'])==(move,skill),(f,s,move,skill)
  assert s['canMove']==(2 if move>0 or f['rootGenerationValid']and not f['entityCanMove']else 1)
  assert s['canUseSkill']==(1 if skill==0 and f['skillReady']else 2)
  assert(s['behavior'],s['previousBehavior'],s['agentDisabled'],s['refs'])==(6,0,0,3)
 assert f['notifications']==[dict(kind=1,entering=s['operation']in ['enter','move-enter'],count=s['moveCounter'])for s in f['steps']if s['operation']in ['enter','move-enter','leave','move-leave']]
metadata=(REF/'recovered/global-metadata-o0.dat').read_bytes();so,sl=struct.unpack_from('<II',metadata,24);to,tl=struct.unpack_from('<II',metadata,160);fo,fl=struct.unpack_from('<II',metadata,96);do,dl=struct.unpack_from('<II',metadata,64);vo,vl=struct.unpack_from('<II',metadata,72)
def string(i):a=so+i;return metadata[a:metadata.index(0,a)].decode()
defaults={struct.unpack_from('<iii',metadata,a)[0]:(a,*struct.unpack_from('<iii',metadata,a)[1:])for a in range(do,do+dl,12)}
types=[]
for ti in range(tl//88):
 tr=struct.unpack_from('<8I8i8H2I',metadata,to+ti*88)
 if string(tr[0])!='ObjBehaviMode':continue
 fields=[]
 for fi in range(tr[8],tr[8]+tr[18]):
  fr=struct.unpack_from('<IiI',metadata,fo+fi*12)
  if fi not in defaults:continue
  dr,typ,di=defaults[fi];a=vo+di;encoded=metadata[a];assert encoded<128
  fields.append(dict(name=string(fr[0]),fieldIndex=fi,fieldBytesHex=metadata[fo+fi*12:fo+fi*12+12].hex(),defaultOffset=dr,defaultBytesHex=metadata[dr:dr+12].hex(),valueOffset=a,compressedByte=encoded,value=-(encoded>>1)-1 if encoded&1 else encoded>>1))
 types.append(dict(name=string(tr[0]),namespace=string(tr[1]),typeIndex=ti,typeOffset=to+ti*88,typeBytesHex=metadata[to+ti*88:to+ti*88+88].hex(),fields=fields))
assert len(types)==1
named={f['name']:f['value']for f in types[0]['fields']};assert named['Attack_Path']==6 and named['State_OutOfControl']==25
crc_bytes=(ROOT/'public/reference/native-jungle-combat/xml-method-crc-table.bin').read_bytes();assert sha(crc_bytes)=='12f3e0576d447eb37b36d82ba0c1c5481b8f0d12fdc70347ce4a076b229d4c86';table=struct.unpack('<256I',crc_bytes)
bindings={}
for name,pc,wrapper in [('CanMove',0x3734918,0x3739880),('CanUseSkill',0x3734acc,0x37398b0),('GetCurBehavior',0x372e3c0,0x3738c90),('GetOutOfControlType',0x3730d20,0x3739198)]:
 text=name.encode();hashed=0xffffffff
 for c in text+bytes([len(text)]):hashed=table[(hashed^c)&255]^(hashed>>8)
 value=base=joined=None;raw=read(pc-0x48,0x54)
 for i in cs.disasm(raw,pc-0x48):
  if i.mnemonic=='adrp'and i.op_str.startswith('x1, #'):base=int(i.op_str.split('#')[1],0)
  if i.mnemonic=='add'and i.op_str.startswith('x1, x1, #'):joined=base+int(i.op_str.split('#')[1],0)
  if i.op_str.startswith('w1, #'):
   immediate=int(i.op_str.split('#')[1].split(',')[0],0)
   if i.mnemonic=='mov':value=immediate
   elif i.mnemonic=='movk'and value is not None:value=(value&65535)|(immediate<<16)
 assert value==hashed and joined==wrapper,(name,value,hashed,joined)
 bindings[name]=dict(hash=hashed,registrationRva=hex(pc-0x48),registrationBytesHex=raw.hex(),sourceThunk=resolve(wrapper))
paths=['public/reference/native-combat/angela-s2-initial-control.json','public/reference/native-combat/angela-s2-control-lifecycle.json','public/reference/native-minion-behavior/bt-clock.json','public/reference/native-minion-behavior/update-defaults.json']
rel=source_relocations();cells=[0x4b2a940,0x4b35998,0x4b2a950,0x4b359c8,0x4b2a750,0x4b2a760,0x4acea98,0x4acf068]
ranges=CODE+[(0x2cfdf18,52),(0x2cfed68,68),(0x35963e8,544),(0x3596608,228),(0x35966ec,36)]
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Original controller movement/slot0 counter setters compose with complete ObjAgent CanMove/CanUseSkill and selected original SkillComponent forbidden query. Neutral declared notification/dictionary/readiness producers, not a full control/BT lifecycle.',dependencies=[dict(url='/'+str(Path(p).relative_to('public')),sha256=sha((ROOT/p).read_bytes()))for p in paths],dispatch={hex(c):hex(rel[c][1])for c in cells},methodBindings=bindings,metadata=dict(sha256=sha(metadata),enums=types),code=[dict(rva=hex(a),length=n,bytesHex=read(a,n).hex(),sha256=sha(read(a,n)),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(read(a,n),a)])for a,n in ranges],fixtures=fixtures,
 contract=dict(move='358e244/358e2b0 increment/decrement controller23c+4*type; type1 is240. Complete2d05574 fails on positive240 or a generation-valid owner entityF4false. Invalid owner fallback and nonzeroF4 are separate boundaries.',skill='Generation-valid controller owner SkillComponent170 receives slot0 ordinary additive358e034/358e0b8→3685640. Complete2d0ecb4→3592204→36853d0 rejects positive274 with neutral408mask/BT-only producer. When unblocked, unrelated skill readiness is declared.',clock='The original agent admission reads enabled/resource/valid/force/period, independently of these movement/slot counters. Existing source clock/default ledgers retain that caller. Composed Game keeps ordinary142291 ForbidAbility command admission separate from its agent/tree clocks.',behavior='Managed metadata independently names Attack_Path6 and State_OutOfControl25. OriginalGetCurBehavior returns controller50. The separate source AddOutOfControl35963e8 requests25 and stacks priority records; its methods are recorded as locators, not executed by these fixtures. This does not assign ordinary ForbidAbility to taunt/fear.',game='Only the23 configured normal Game keys receive this142291 integration. Other controls, siege AI and hero/bot input retain their preceding qualified strategy. Accepted Actions remain independent under the selected ordinary force-false profile.'),
 producers=['Profiling endpoints are no-ops and profiling flag is false.','CanMove dictionary producer reports absent; shared default target handle is empty, so ordinary self-controller is selected.','Counter-change notification is a nonmutating recorder; reentrant observers and complete death/state/BT resource mutation are not replayed.','Skill BT-only exemption producer returns false, slot exemption mask408 is zero; current-slot handle/row is prepared and unrelated readiness is caller-supplied.','Field50 starts at declared Attack_Path6, previous4c=0 and agentDC=0. Setters leave them unchanged with the neutral notification producer; this does not prove every native callback is inert.'],
 limits=['No initialized whole native control context, complete ForbidAbility Enter/Leave or whole normal160-node tree executes in these sessions. Earlier142291 evidence binds its selected event/counter/slot calls separately.','Agent enabled/resource state and ordinary Attack_Path visitation are prepared. Other controls may select a different state/resource or disable the agent; those mappings are not inferred.','Dynamic target redirection, native current configurations, force overrides, slot masks/BT-only exemptions and complete skill readiness remain separate.','Negative/unbalanced counter underflow is outside the admitted Game lifecycle; fixtures use balanced own-contribution increments/decrements.'])
out=ROOT/'public/reference/native-minion-behavior/forbid-admission.json';data=(json.dumps(proof,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sessions=len(fixtures),observations=sum(len(f['steps'])for f in fixtures),sha256=sha(data),bytes=len(data),written=int(changed))))
