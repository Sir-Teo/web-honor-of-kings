#!/usr/bin/env python3
"""Prepared ordinary property18 caps/getter, original whole ARM64 fixtures."""
from pathlib import Path
import json,hashlib,struct,sys
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');O=R/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest();sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel,p
# Reuse the existing independent emulator harness setup, without executing its cases/output generator.
seed=R/'tools/extraction/build_native_stat_getter_branches.py';ns={'__file__':str(seed)};exec(compile(seed.read_text().split('fixtures=[]')[0],str(seed),'exec'),ns)
u=ns['u'];ensure=ns['ensure'];word=ns['word'];pointer=ns['pointer'];encode=ns['encode'];PROP=ns['PROP'];WRAPPER=ns['WRAPPER'];CALLBACK=ns['CALLBACK'];VT=ns['VT'];LEVEL=ns['LEVEL'];MAP=ns['MAP'];ARRAY=ns['ARRAY'];ACTOR=ns['ACTOR'];RETURN=ns['RETURN'];INNER=0x260000;ensure(INNER,4096)
from unicorn.arm64_const import *
extra=[('conversion outer exact keyhit',0x2a2c6d8,0x350),('inner keyed lookup',0x23eb704,0x74),('conversion range predicate',0x37fd7f4,0x24),('range intersection',0x37fd818,0x4c),('checked-range assertion true exit',0x43535d8,0x7c)]
for _,a,n in extra:ensure(a,n);u.mem_write(a,data(a,n))
for a,v in[(0x4a5bf70,0x23eb704),(0x4aac348,0x2a2c7d4),(0x4b4a408,0x37fd7f4),(0x4b4a418,0x37fd818),(0x4bf1698,0x43535d8)]:ensure(a,8);pointer(a,v)
snapshotPath=REC/'basic-attack-runtime/as18-solo-f/snapshot.json';snap=json.loads(snapshotPath.read_bytes());inner=bytes.fromhex(snap['conversionInner']);assert inner[0]==2
rows=json.loads((O/'basic-attack-cooldown.json').read_bytes())
# Source public fixture module has typed raw hero data already pinned by its proof.
fixturemeta=json.loads((O/'basic-attack-cooldown.json').read_bytes())
heroes={row['nativeHeroId']:(row['rawHeroBaseAttackSpeed'],row['rawHeroAttackSpeedGrowth'])for row in fixturemeta['sourceRows']};assert heroes=={142:(500,1500000),166:(0,1000000),169:(1000,2000000)}
fixtures=[]
for hero,(base,growth)in heroes.items():
 for level,modifiers in[(1,{}),(2,{}),(15,{}),(100,{}),(14,{0x58:700}),(7,{0x50:25,0x54:333,0x58:70,0x5c:9,0x60:12000,0x64:1000,0x68:2000})]:
  for a in[PROP,WRAPPER,CALLBACK,VT,LEVEL,MAP,ARRAY,ACTOR,INNER]:u.mem_write(a,bytes(4096))
  values={0x48:base,0x4c:growth,0x60:10000,0x6c:20000,0x70:-10000,**modifiers}
  for o,v in values.items():encode(PROP+o,v)
  word(PROP+0x84,18);pointer(PROP+0xa0,WRAPPER);word(PROP+0xa8,7);pointer(PROP+0xb8,CALLBACK);pointer(PROP+0xd0,MAP);word(WRAPPER+0xc,7);pointer(WRAPPER+0x10,ACTOR);pointer(WRAPPER+0x78,LEVEL);word(WRAPPER+0x80,5);word(LEVEL+0xc,5);encode(LEVEL+0x28,level);word(ACTOR+0x5c,1);pointer(CALLBACK,VT);pointer(VT+0x10,0x3b07d08);pointer(CALLBACK+0x20,0x2fcf6dc);u.mem_write(CALLBACK+0x68,b'\1');pointer(MAP,ARRAY);word(MAP+0x1c,1);word(ARRAY,18);pointer(ARRAY+8,INNER);word(ARRAY+8+0x1c,1);u.mem_write(INNER,inner)
  u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X30,RETURN);u.reg_write(UC_ARM64_REG_X0,PROP);u.reg_write(UC_ARM64_REG_W1,1);u.reg_write(UC_ARM64_REG_W2,0);
  try:u.emu_start(0x2c2e208,RETURN,count=50000)
  except Exception:print('failed',hero,level,hex(u.reg_read(UC_ARM64_REG_PC)),hex(u.reg_read(UC_ARM64_REG_LR)));raise
  v=u.reg_read(UC_ARM64_REG_W0);v=v-(1<<32)if v>>31 else v
  fixtures.append(dict(heroId=hero,soulLevel=level,base=base,growth=growth,upper=20000,lower=-10000,preparedFields={hex(k):v for k,v in values.items()},hostOriginalGetterResult=v))
table=Path('/Users/teodev/Developer/hok-reference/volume-0/2e66aacefc7356f9.bin').read_bytes();resident=(REC/'basic-attack-runtime/as-policy/base-resident-table.bin').read_bytes();assert table==resident and len(table)==1232
caps=[]
for i in range(90):
 policy,prop,upper,lower=struct.unpack_from('<BB2xii',table,152+i*12)
 if prop==18:caps.append(dict(policyId=policy,propertyId=prop,upper=upper,lower=lower,rowIndex=i,byteOffset=152+i*12))
code=[]
for name,a,n in [('policy producer',0x2fd0c18,0x68),('context e6 lower-enable getter',0x36a6e14,8),('context556 policy getter',0x36a6e1c,8),('policy limit resolver',0x2fd1758,0x94),('cap lookup key pack',0x22f2390,0x38),('base/override table lookup',0x4093cfc,0x60),('packed key forwarding',0x291beb4,0x14),('two-byte row key producer',0x291c004,0x58)]+extra:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
proof=dict(schemaVersion=1,authority='Retained native cap/getter instructions, exact entire resident table identity, narrow passive169 observation, original whole-getter host fixtures. Prepared baseline is not current training state.',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n,sha256=sha((O/n).read_bytes()))for n in['basic-attack-core.json','basic-attack-cooldown.json','angela-stat-getter-branches.json','valueproperty-runtime-identity.json']],capTable=dict(key='2e66aacefc7356f9',sha256=sha(table),bytes=len(table),rowStride=12,rowCount=90,rows=caps,actualFindByKeyCodeMatches=(REC/'basic-attack-runtime/as-policy/base-findbykey-code.bin').read_bytes()==data(0x2911f10,0x84),wholeResidentEquality=True,wrapperOffset='root global49b0008→table-owner+c8',recordKey='rowbyte0 policyId; rowbyte1 propertyId; packedkeylow32=property,high32=policy',policy='CLevelContext+556; lowerlimit enabled by+e6 bit0. StaticActorData ushort86 optionally overrides either nonzero bound from its own policy row.',columnOrder='row+4 upper;row+8 lower. Missing policy row leaveszero bounds.'),sourceCode=code,fixtures=fixtures,captureReceipts=[dict(name=x['name'],length=x['receipt']['length'],sha256=x['receipt']['sha256'])for x in json.loads((REC/'basic-attack-runtime/as-policy/capture.json').read_bytes())],reproduction=[dict(path=str(REC/'basic-attack-runtime'/n),sha256=sha((REC/'basic-attack-runtime'/n).read_bytes()))for n in['capture-as-policy.py','capture-as18.py']],
 preparedBaseline=dict(heroInputs={str(k):dict(base=v[0],growth=v[1])for k,v in heroes.items()},formula='base + trunc(signed32(growth*(soulLevel−1))/10000), source callback then clamps; with all ordinary accumulators/ratios neutral, outer getter clamps again.',conditions=['Source-bound baseValueProperty, activefunction1 callback2fcf6dc withvalid positivelevelhandle, dynamicCfg0.','No inherited contribution, explicit override, wrapper context override, transform90, items/effects or percentage/finalratio changes.','Effective conversion map absent or exact positive-only miss / zero-bonus range miss admitted independently. Retained current map hasproperty18 innerkey2 only. Positive bonus selectskey1 andmisses; zero bonus findskey2; originalrange-intersection/contribution instructions produce zero added/subtracted contribution (it is not a key miss).','Prepared policy0/lowerenabled/staticoverride0 gives upper20000,lower−10000. Otherpolicies require explicitcaps lookup.']),
 observed=dict(snapshotPath=str(snapshotPath),snapshotSha256=sha(snapshotPath.read_bytes()),heroId=169,level=snap['level'],propertyBase=snap['decoded']['0x48'],growth=snap['decoded']['0x4c'],flat58=snap['decoded']['0x58'],upper=snap['decoded']['0x6c'],lower=snap['decoded']['0x70'],policy=snap['contextPolicy'],staticOverride=snap['staticCapOverride86'],currentNoEffectsBaseline=False,currentEffectiveTotalNotYetAdmitted=True,limits='Source-map identity/ownergen andusedrawbytes bracketed; currentflat700 isnotexplained or omitted. No current calculator call made.'),
 limits=['No whole attack cadence admission: configuredCD, timer/action speed, animation release, request/cancel/target and scheduling gates remain distinct.','No current attack-speed conversion mutation or all hero mode policy default claim.','No Game/UI/target calls or writes.'])
out=O/'basic-attack-speed.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures))
