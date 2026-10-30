"""Current selected Jag50028 installation and original Slot/prefix/Time composition."""
import json,struct
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
from native_jungle_born_slot_frame_fixture import fixture,RANGES
base=REF/'recovered/arthur-solo';captures=[]
for name,kind in [('current-jag-actual-prefix-guards-1029-fm','jag'),('current-provider-key2-1029-fo','provider'),('current-jag-slot-update-dispatch-1029-fp','slot')]:
 d=base/name;sb=(d/'summary.json').read_bytes();s=json.loads(sb);pb=(d/'pt-load-addendum.json').read_bytes();pt=json.loads(pb)
 assert pt['summarySha256']==sha(sb) and s['stableUsedBytes'] and s['usedMappingsEqual'] and not s['frameRunning48'] and s['frame5c']==273465
 files=[]
 for f in sorted(d.glob('*.bin')):
  if f.stem.endswith('-end'):continue
  take=(kind=='jag' and f.stem.startswith('jag-') and 'guard-source' not in f.stem)or(kind=='provider'and f.stem.startswith('provider-key2-'))or(kind=='slot'and f.stem.startswith('jag-slot-update-'))
  if not take:continue
  end=f.with_name(f.stem+'-end.bin');assert end.exists()and f.read_bytes()==end.read_bytes(),f
  b=f.read_bytes();files.append(dict(name=f.name,length=len(b),bytesHex=b.hex(),sha256=sha(b),pairedEqual=True))
 captures.append(dict(folder=str(d),summarySha256=sha(sb),ptLoadSha256=sha(pb),summary=s,ptLoad=pt,files=files))
fm=captures[0];m=fm['summary']['mapGroups'];a=next(c for c in m['actorChains']if c['index']==2)['actor'];sk=m['jagSkillHeaders'];ci=m['jagPassiveIdentity'];full=m['jagPassiveFullIdentity'];slot=sk['slot1'];provider=captures[1]['summary']['providerRegistry']['selection'];dispatch=captures[2]['summary']['mapGroups']['jagSlotUpdateDispatch']
assert(a['cfg'],a['type'],a['difficulty'],a['generation'])==(266008,1,0,81)
assert m['currentLevelDifficulty']['value']==1 and ci['owner']==a['pointer'] and ci['ownerGeneration']==a['generation'] and ci['ID10']==50028 and ci['slotIndex88']==slot['slotIndexA8']==1
assert slot['passiveVector']['count']==1 and sk['counter2f8']==0 and dispatch['slot']==slot['pointer'] and dispatch['targetRVA']=='0x2faab84'and dispatch['originalSourceEqual']
assert provider['targetRVA']=='0x2a1baf4'and provider['originalSourceEqual']and provider['actualGeneration']==provider['expectedGeneration']==1
assert full['eventCanTrigger68']['targetRVA']=='0x2f37810'and [v['targetRVA']for v in full['eventMethods']]==['0x2f455ac','0x2f37960']
assert full['actualPrefixGuards'][0]['slot18AliasesSelectedSlot']and full['actualPrefixGuards'][0]['slot35']==1
assert(full['actualPrefixGuards'][1]['flag88'],full['actualPrefixGuards'][1]['timer20'],full['actualPrefixGuards'][1]['flag10'])==(0,0,0)
assert full['prefixGuards'][2]['row88']=='0x0'and ci['prefixHandles'][3]['pointer']=='0x0'
files={f['name']:bytes.fromhex(f['bytesHex'])for f in fm['files']};event=files['jag-passive50028-eventD8.bin'];row=files['jag-passive50028-full-row.bin']
parent=ROOT/'public/reference/native-jungle-config/passive-table126-source-join.json';tableProof=json.loads(parent.read_bytes());assert sha(row)==tableProof['passive50028']['rowSha256']==full['rowSHA256'];assert row[0xa6]==0
I=lambda off:struct.unpack_from('<i',event,off)[0];assert list(struct.unpack_from('<7i',event,0x18))==[0,1,0,0,0,0,0]and I(0x10)==I(0x14)==0 and I(0xa0)&0x7fff==0 and list(struct.unpack_from('<6i',event,0xc0))==[0,1,0,1,66,0]
fs=[fixture([dict(delta=0),dict(delta=66)]),fixture([dict(delta=66),dict(delta=66)]),fixture([dict(delta=66,counter=1),dict(delta=0)]),fixture([dict(delta=66,counter=-1),dict(delta=16)]),fixture([dict(delta=66),dict(delta=16)],20),fixture([dict(delta=66)],20,True),fixture([dict(delta=66)],20,True,True),fixture([dict(delta=66)],initialCount=1,initialElapsed=66)]
deps=[parent,ROOT/'public/reference/native-entities/jungle-monster-slot-provider.json',ROOT/'public/reference/native-entities/jungle-born-time-update.json']
profile=dict(actorCfgId=266008,actorType=1,actorMetaDifficulty=0,currentContextDifficulty=1,slotIndex=1,slotCounter=0,passiveId=50028,prefix150=dict(flag88=False,flag10=False,timer20=0),timeSnapshot=dict(requestCount=1,elapsedMs=66),historicalExecutionObserved=False)
p=dict(schemaVersion=1,authority='Sequential guarded current selected Jag slot50028/provider/dispatch identity joined to whole original offline Slot+Monster-prefix+readiness+gates+Time execution. No target execution or universal spawn admission.',dependencies=[dict(url='/'+str(x.relative_to(ROOT/'public')),sha256=sha(x.read_bytes()))for x in deps],captures=captures,currentSelectedProfile=profile,fixtures=fs,code=[dict(rva=hex(x),length=n,sha256=sha(data(x,n)),bytesHex=data(x,n).hex())for x,n in RANGES+[(0x2fa697c,0x10),(0x36843c4,0x4c)]],contract=dict(prefix='RealselectedCDF8 2c4a670 exits on own Slot35nonzero. Realselected1502c4d9f4 exits on88, otherwise decrementspositive20 withoutsaturation, then exitsif10false. No stubprefix/readiness gates.',readiness='Real2fa942c returnsfalse from valid normalcontext row88null andoverride1e0null.',passive='Realtype0/current-slot gates then real2f455ac/CanTrigger/cooldown/reset; debugcalls inert and virtual70 records Actionrequest only.',state='Fresh fixtures explicitly use prior original initialized count0/elapsed0. Separate current-state fixture uses captured count1/elapsed66; no reset of live event inferred.',provider='FreshFO key2 selected actualv78=2a1baf4; prior exact five-byte switch/type1/row descriptor source applies.'),limits=['Captures are sequential paired observations at paused273465 with per-capture guards; not an unobserved whole-session stability or startup execution record.','Current event count1/elapsed66 is state, not observation of historical firstupdate or its absolute timing.','Full actor/group spawn ordering and first actor-update timestamp remain separate; no full jungle scheduler promotion.','Context/Slot constructors and raw table lookup have separate proofs/prepared inputs; this fixture starts from admitted prepared objects, not a whole native spawn.','Prefix15010true with88false is unported, as is CD Slot35zero/nonmatchingowner/normalconfig readiness true.','Eventvirtual70 endpoint records intent; actual Action creation/start/rate/R0 self-buff/controller acceptance remain separate existing proof contracts.'])
o=ROOT/'public/reference/native-entities/jungle-born-slot-frame.json';o.write_text(json.dumps(p,indent=2)+'\n');digest=sha(o.read_bytes());print(digest)
(ROOT/'src/native-jungle-born-slot-frame-profile.ts').write_text('export const NATIVE_JUNGLE_BORN_SLOT_FRAME_SOURCE = '+json.dumps(dict(url='/reference/native-entities/jungle-born-slot-frame.json',sha256=digest,currentSelectedInstallationAdmitted=True,historicalExecutionObserved=False))+' as const;\nexport const NATIVE_JUNGLE_CURRENT_JAG_BORN_SLOT_PROFILE = '+json.dumps(profile)+' as const;\n')
