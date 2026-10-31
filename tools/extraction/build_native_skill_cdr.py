"""Whole original nonbasic GetCD and ordinary property19 owner reductions."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
seed=ROOT/'tools/extraction/build_native_stat_getter_branches.py'
ns={'__file__':str(seed)};exec(compile(seed.read_text().split('fixtures=[]')[0],str(seed),'exec'),ns)
u=ns['u'];ensure=ns['ensure'];word=ns['word'];pointer=ns['pointer'];encode=ns['encode']
PROP=ns['PROP'];VALUE=ns['WRAPPER'];MAP=ns['MAP'];ARRAY=ns['ARRAY'];OWNER=ns['ACTOR'];RET=ns['RETURN']
CD=0x270000;SLOT=0x271000;CFG=0x272000;ROW=0x273000;SKILL_COMPONENT=0x274000;LOG=RET+0x10
for a in [CD,SLOT,CFG,ROW,SKILL_COMPONENT]:ensure(a,4096)
regions=[(0x2c48304,0x5a0),(0x2fd12a4,0x4c)]
for a,n in regions:ensure(a,n);u.mem_write(a,data(a,n))
ensure(0x4a4e9c0,8);pointer(0x4a4e9c0,LOG);u.mem_write(LOG,bytes.fromhex('c0035fd6'));ensure(0x4ac4b48,8);pointer(0x4ac4b48,rel[0x4ac4b48])
table=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes()
rankProof=json.loads((ROOT/'public/reference/native-combat/skill-rank-cooldown.json').read_bytes())
rows={r['skillId']:table[r['source']['byteOffset']:r['source']['byteOffset']+1088]for r in rankProof['rows']}
flash=json.loads((ROOT/'public/reference/native-combat/flash-source.json').read_bytes())['roots'][0]
rows[80115]=table[flash['source']['byteOffset']:flash['source']['byteOffset']+1088]
capTable=(REF/'volume-0/2e66aacefc7356f9.bin').read_bytes();capRows=[]
for i in range(90):
 policy,prop,upper,lower=struct.unpack_from('<BB2xii',capTable,152+i*12)
 if prop==19:capRows.append(dict(policy=policy,propertyId=prop,upper=upper,lower=lower,rowIndex=i,byteOffset=152+i*12))
active=None
def hook(uc,a,n,_):
 if active is None:return
 if a==LOG:
  active['logs'].append(dict(stageId=uc.reg_read(UC_ARM64_REG_W0),value=struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X1),4))[0]))
 if a==0x2c2e208:active['propertyQueries'].append(dict(pointer=hex(uc.reg_read(UC_ARM64_REG_X0)),argument1=uc.reg_read(UC_ARM64_REG_W1),argument2=uc.reg_read(UC_ARM64_REG_W2)))
 if a==0x2c48668:active['propertyTotalUsed']=struct.unpack('<i',struct.pack('<I',uc.reg_read(UC_ARM64_REG_W21)))[0]
u.hook_add(UC_HOOK_CODE,hook)
def fixture(skill,slot,rank=1,extra54=0,upper=4000,lower=0,upperExtra74=0,skillAdjustment30=0,flat34=0,ownerValid=True,owner170Byte436=0):
 global active
 for a in [PROP,VALUE,MAP,ARRAY,OWNER,CD,SLOT,CFG,ROW,SKILL_COMPONENT]:u.mem_write(a,bytes(4096))
 pointer(CD+0x18,SLOT);word(CD+0x30,skillAdjustment30);word(CD+0x34,flat34)
 pointer(SLOT+0xe0,CFG);word(SLOT+0xe8,2);word(CFG+0xc,2);pointer(CFG+0x88,ROW);u.mem_write(ROW,rows[skill]);word(SLOT+0x10,rank);word(SLOT+0xa8,slot)
 pointer(SLOT+0xb0,OWNER);word(SLOT+0xb8,7 if ownerValid else 8);word(OWNER+0xc,7);pointer(OWNER+0x188,VALUE);pointer(OWNER+0x170,SKILL_COMPONENT);u.mem_write(SKILL_COMPONENT+0x436,bytes([owner170Byte436]))
 pointer(VALUE+0x4b0,PROP);word(VALUE+0xc,11);pointer(VALUE+0x10,OWNER)
 for o,v in {0x54:extra54,0x60:10000,0x6c:upper,0x70:lower,0x74:upperExtra74}.items():encode(PROP+o,v)
 word(PROP+0x84,19);pointer(PROP+0xa0,VALUE);word(PROP+0xa8,11);pointer(PROP+0xd0,MAP);pointer(MAP,ARRAY);word(MAP+0x1c,1);word(ARRAY,18)
 active={'logs':[],'propertyQueries':[]}
 u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,CD);u.reg_write(UC_ARM64_REG_W1,0);u.reg_write(UC_ARM64_REG_LR,RET)
 try:u.emu_start(0x2c48304,RET,count=50000)
 except Exception:print('FAULT',hex(u.reg_read(UC_ARM64_REG_PC)),hex(u.reg_read(UC_ARM64_REG_LR)));raise
 result=struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W0)))[0]
 base,growth=struct.unpack_from('<i',rows[skill],192)[0],struct.unpack_from('<i',rows[skill],340)[0]
 preOwner=(base+flat34+growth*max(rank-1,0))&0xffffffff;preOwner=preOwner-(1<<32)if preOwner>>31 else preOwner
 out=dict(skillId=skill,slotIndex=slot,rank=rank,extra54=extra54,upper6c=upper,lower70=lower,upperExtra74=upperExtra74,
  skillAdjustment30=skillAdjustment30,flat34=flat34,ownerValid=ownerValid,owner170Byte436=owner170Byte436,preOwnerCooldownMs=preOwner,nativeCalculatedMs=result,**active)
 active=None;return out
fixtures=[]
for sid in rows:
 slot=6 if sid==80115 else sid%100//10
 for gear in [0,1000,3999,4000,4500,10000]:fixtures.append(fixture(sid,slot,extra54=gear))
for slot in [-1,1,2,3,4,5,6,7,9,10]:
 for adjust in [0,1000,5000]:fixtures.append(fixture(80115,slot,extra54=2500,skillAdjustment30=adjust))
for cap in capRows:
 for gear in [-2000,7000]:fixtures.append(fixture(14210,1,extra54=gear,upper=cap['upper'],lower=cap['lower']))
for slot in [1,6]:
 for upper,extra,adjust in [(4000,500,0),(4000,500,5000),(0,500,6000),(4000,-500,-1000)]:fixtures.append(fixture(80115,slot,extra54=3000,upper=upper,upperExtra74=extra,skillAdjustment30=adjust))
fixtures.extend([fixture(16630,3,rank=3,extra54=1500),fixture(80115,6,extra54=3000,ownerValid=False),fixture(14210,1,extra54=3000,ownerValid=False)])
for slot in [1,6]:
 for flat,adjust in [(-9000,0),(-9000,15000),(2147483647,0),(0,-2147483648),(0,2147483647)]:fixtures.append(fixture(14210,slot,flat34=flat,skillAdjustment30=adjust))
 for flag in [1,255]:fixtures.append(fixture(80115,slot,extra54=1000,owner170Byte436=flag))
fixtures.append(fixture(80115,6,ownerValid=False,owner170Byte436=1))
for slot in [1,6]:
 for gear in [214748,-214748,214749,-214749,2147483647,-2147483648,450000]:fixtures.append(fixture(14210,slot,extra54=gear))
 for extra in [2147483647,-2147483648]:fixtures.append(fixture(14210,slot,extra54=3000,upperExtra74=extra))
if __name__=='__main__':
 dependencies=['public/reference/native-combat/skill-rank-cooldown.json','public/reference/native-combat/flash-cooldown.json',
  'public/reference/native-combat/basic-attack-speed.json','public/reference/native-equipment/stat-application.json']
 source_code=[dict(label=label,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for label,a,n in
  [('whole nonbasic GetCD',0x2c48304,0x5a0),('property19 initializer and policy bound forwarding',0x2fd12a4,0x4c)]+ns['regions']]
 doc=dict(schemaVersion=1,scope='Whole original nonbasic GetCD with prepared valid/invalid owner and ordinary property19; not live actor cache, whole skill acceptance or universal haste policy.',
  generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
  helper=dict(path='src/native-skill-cdr.ts',sha256=sha((ROOT/'src/native-skill-cdr.ts').read_bytes())),
  nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),
  harnessDefinition=dict(path=str(seed.relative_to(ROOT)),sha256=sha(seed.read_bytes()),prefixSha256=sha(seed.read_text().split('fixtures=[]')[0].encode()),previousPublishingCodeExecuted=False),
  dependencies=[dict(path=f,sha256=sha((ROOT/f).read_bytes()))for f in dependencies],
  pointerFixups={hex(a):hex(v)for a,v in {**ns['slots'],0x4ac4b48:rel[0x4ac4b48]}.items()},
  sourceRows=[dict(skillId=sid,bytesHex=row.hex(),sha256=sha(row),configuredCooldownMs=struct.unpack_from('<i',row,192)[0],rankGrowthMs=struct.unpack_from('<i',row,340)[0])for sid,row in rows.items()],
  capTable=dict(key='2e66aacefc7356f9',bytesHex=capTable.hex(),sha256=sha(capTable),rowStride=12,rows=capRows,selectedPolicyObserved=False),
  code=source_code,fixtures=fixtures,
  emulation=dict(engine='Host Unicorn ARM64',targetInvocations=0,wholeOriginalGetCD=True,wholeOriginalPropertyGetter=True,propertyOutputStubs=0,
   onlyStub='logging callback records scalar without mutation',rankPath='current-slot config; raw slot10 rank,36false,A4false; selected row150=0',
   propertyBranch='property19, callbacknull, override8c0, inheritednull, modifierB04zero, transform900, neutral other accumulators and ratio60=10000; original conversion sole-key18 miss',
   owner='slotB0/B8 generation checked; owner188 ValueComponent+4b0 property19; owner170+436 raw byte explicitly supplied; owner218 hooks absent'),
  contract=dict(property='Only native slot indices1..4 read ordinary property19 Total. All other nonzero indices use property contribution0, while rawSkillCD30/upper6c/upperExtra74 can still alter CD.',
   arithmetic='w26=wrap32(SkillCD30+wrap32(propertyContribution-upperExtra74)); positive upper6c caps w26 only when exceeded; reduction=wrap32(selected+upperExtra74); signed64 product base*(10000-reduction), signed division10000, signed32 store, then zero floor.',
   tail='Valid owner with nonzero raw owner170+436 forces final nonbasic cooldown0. Invalid owner skips both reductions and this tail override.',
   equipment='Raw dwCDReduce selects property19 via retained equipment application. Prepared ordinary extra54 property is calculated by original getter; its cap is policy-selected, not globally4000.',
   flash='Prepared80115 slot6 with SkillCD30=0, upperExtra74=0 and ordinary byte436=0 ignores equipment property19 contribution; no claim that arbitrary modifiers, overrides or every Flash installation are immune.'),
  limits=['Actual selected native Flash slot, current property19/calculator/cap-policy state and cache refresh remain unobserved.',
   'Only prepared no-callback property19 branch is used; dynamic calculators, inherited/context/convert contributions and owner hooks require separate admission.',
   'Table policies differ: property19 upper4000,6000 or10000; current CLevelContext+556 and static override86 must be resolved before selecting a mode cap.',
   'No Game edits, live reads, target calls, hooks or writes. The existing browser haste adapter is not newly certified.'])
 out=ROOT/'public/reference/native-combat/skill-cdr.json';out.write_text(json.dumps(doc,indent=2)+'\n')
 print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
