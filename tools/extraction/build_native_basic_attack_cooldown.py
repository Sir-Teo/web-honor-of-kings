#!/usr/bin/env python3
"""Retain the native slot-zero calculated-CD stage; never claim whole cadence."""
import argparse,hashlib,json,struct
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();r=a.reference/'recovered';runtime=a.reference/'android-runtime';sha=lambda b:hashlib.sha256(b).hexdigest();md=Cs(CS_ARCH_ARM64,CS_MODE_ARM);bias=0x72faec6000;captures=[]
def capture(directory,name,ranges):
 f=directory/(name+'.bin');b=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert len(b)==j['length']and sha(b)==j['sha256'];base=int(j['address'],16)-bias
 rr=[]
 for lo,hi in ranges:
  assert base<=lo<hi<=base+len(b);seg=b[lo-base:hi-base];rr.append({'startRva':hex(lo),'endExclusiveRva':hex(hi),'sha256':sha(seg),'instructions':[{'rva':hex(i.address),'bytes':i.bytes.hex(),'operation':i.mnemonic+' '+i.op_str}for i in md.disasm(seg,lo)]})
 captures.append({'path':str(f),'receipt':j,'ranges':rr});return b
capture(r,'attack-skillcd-consumer-code',[(0x2c48304,0x2c48380),(0x2c48418,0x2c484dc),(0x2c4870c,0x2c48798),(0x2c48814,0x2c4890c),(0x2c48988,0x2c489bc),(0x2c48a2c,0x2c48a4c),(0x2c47fc0,0x2c48090)])
capture(runtime,'movement-value-wrapper-region',[(0x2fd100c,0x2fd1038)])
capture(runtime,'movement-native-hero-static-copy',[(0x2a1c5d0,0x2a1c5f0)])
capture(runtime,'attack-skillslot-method-region',[(0x2fa68b4,0x2fa6900),(0x2fa697c,0x2fa6a04)])
capture(runtime,'attack-skillslot-creation-install',[(0x2f823fc,0x2f8249c),(0x2f825e8,0x2f82640)])
capture(runtime,'attack-skillconfig-factory-resolver',[(0x37286c4,0x3728728),(0x372890c,0x3728928)])
capture(runtime,'attack-skillconfig-init-base',[(0x2d2b558,0x2d2b5c0)])
capture(runtime,'attack-skillconfig-factory-0x39d5384',[(0x39d5384,0x39d53e4)])
capture(runtime,'attack-skillconfig-constructor-0x3a6f37c',[(0x3a6f37c,0x3a6f39c)])
capture(runtime,'attack-skillconfig-init-entry',[(0x2d2b6f0,0x2d2b6fc)])
capture(runtime,'attack-skillconfig-base-constructor',[(0x2d2cc0c,0x2d2cc64)])
capture(runtime,'attack-speed-dynamic-base',[(0x260c478,0x260c5a4)])
capture(runtime,'attack-speed-property-initialize',[(0x2c2c1c4,0x2c2c220)])
capture(runtime,'movement-grow-calculator-0x18-body',[(0x2fcf684,0x2fcf6dc)])
capture(runtime,'attack-generic-base-total-body',[(0x2fcefb0,0x2fcf014),(0x2fcf014,0x2fcf17c)])
capture(runtime,'GenericCalcBase-body',[(0x2fcf17c,0x2fcf204),(0x2fcf260,0x2fcf3cc)])
capture(runtime,'WrapperPropertyInitialize-body',[(0x280ca10,0x280ca54),(0x280cb1c,0x280cb44)])
clockPath=Path('public/reference/native-combat/fixed-clock.json');clockBytes=clockPath.read_bytes();clock=json.loads(clockBytes)
energyPath=Path('public/reference/native-skills/energy-cost-profile.json');energyBytes=energyPath.read_bytes();energy=json.loads(energyBytes)
roster=json.loads(Path('public/reference/native-roster/roster.json').read_text());skillSource=a.reference/'volume-0/d98d347e2b0c0ac5.bin';skillBytes=skillSource.read_bytes();heroSource=a.reference/'volume-0/02cdbf7c50706834.bin';heroBytes=heroSource.read_bytes();assert sha(skillBytes)=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33';assert sha(heroBytes)=='2120e789fbed0e185bf7a00a85dd01ca2d5b43459406e90aed4e0bb2ffffe627'
offPath=Path('public/reference/native-roster/field-offset-validation.json');offs=json.loads(offPath.read_text());st=next(t for t in offs['types']if t['type']=='ResSkillCfgInfo')
for name,offset in [('iCoolDown',192),('iCoolDownGrowthWithLevel',336),('iCoolDownGrowth',340),('bAtkSpeedNoInfluenceCD',345)]:assert next(f for f in st['fields']if f['field']==name)['tdrOffset']==offset
fixtures=[]
for hid in[142,166,169]:
 sid=hid*100;skill=next(s for s in roster['skills']if s['id']==sid);hero=next(h for h in roster['heroes']if h['id']==hid);so=skill['source']['byteOffset'];ho=hero['source']['byteOffset'];assert struct.unpack_from('<i',skillBytes,so)[0]==sid;rawcd=struct.unpack_from('<i',skillBytes,so+192)[0];flag=skillBytes[so+345];asbase=struct.unpack_from('<i',heroBytes,ho+132)[0];assert flag==0 and struct.unpack_from('<2i',skillBytes,so+336)==(0,0)
 fixtures.append({'skillId':sid,'nativeHeroId':hid,'baseCooldownMs':rawcd,'bAtkSpeedNoInfluenceCD':flag,'rawHeroBaseAttackSpeed':asbase,'rawHeroAttackSpeedGrowth':struct.unpack_from('<i',heroBytes,ho+128)[0],'rawSkillConfigKindByte60':skillBytes[so+0x60],'skillSource':skill['source'],'heroSource':hero['source'],'qualification':'RawselectedTDRinputsandnativecalculated-CDconsumerjoined; notanobservedwholeattackinterval. Effectivetotalproperty18andallupstreammodifiersmustbesuppliedbycaller.'})
assert all(x['rawSkillConfigKindByte60']==0 for x in fixtures)
assert [(x['skillId'],x['baseCooldownMs'],x['rawHeroBaseAttackSpeed'])for x in fixtures]==[(14200,1000,500),(16600,1000,0),(16900,950,1000)]
procedures=[];bindings={}
for lib,ranges in [('GameCore',[(0x2c47c74,148),(0x2c47d10,24),(0x2c488a4,12)]),('il2cpp',[(0x6bb00b0,144),(0x53f6134,116)])]:
 with (r/('lib'+lib+'-valid.so')).open('rb')as f:
  e=ELFFile(f)
  if lib=='GameCore':
   rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s['sh_type']=='SHT_RELA'for x in s.iter_relocations()}
   for slot,target in[(0x4ac6240,0x2c48304),(0x4ac6250,0x2c488b0),(0x47304d0,0x2c488a4),(0x4ac4b48,0x2c2e208),(0x4b83a58,0x4c00f50),(0x4ae9a28,0x2fa68b4),(0x4b3c2a0,0x37286c4),(0x4bd65b8,0x409e4d4),(0x4ae8220,0x2f823fc),(0x4b6d388,0x39d5384),(0x49e3a40,0x3a6f390),(0x4b76708,0x3a6f37c),(0x4a01e60,0x2d2cc0c),(0x473c888,0x2d2b6f0),(0x4ad0730,0x2d2b558),(0x4aebaf0,0x2fcefb0),(0x4aebaf8,0x2fcf014),(0x4aebb00,0x2fcf17c),(0x4a73c20,0x260c478),(0x4ac4a08,0x2c2c1c4)]:assert rel[slot]==target;bindings[hex(slot)]=hex(target)
  for va,n in ranges:
   s=next(s for s in e.iter_sections()if s['sh_type']!='SHT_NOBITS'and s['sh_addr']<=va<va+n<=s['sh_addr']+s['sh_size']);b=s.data()[va-s['sh_addr']:va-s['sh_addr']+n];procedures.append({'library':lib,'rva':hex(va),'sha256':sha(b),'instructions':[{'rva':hex(i.address),'bytes':i.bytes.hex(),'operation':i.mnemonic+' '+i.op_str}for i in md.disasm(b,va)]})
out={'schemaVersion':1,'authority':'Sourcecalculatedbasic-skillCDstage, registeredTDRfieldsandretainedpassiveARM64; noactivecast/battle','codeVersion':'12.1.1.6','captures':captures,'staticProcedures':procedures,'sourceRelocationBindings':bindings,'sourceRows':fixtures,'skillTable':{'nativeTableId':62,'key':skillSource.stem,'sha256':sha(skillBytes),'residentEqualityLedger':str(energyPath),'residentEqualityLedgerSha256':sha(energyBytes)},'registeredFieldValidation':{'path':str(offPath),'sha256':sha(offPath.read_bytes())},'attackSpeed18':{'initializer':'2fd1010 loadsstatic+18/+1c,2fd1018 property18,2fd1030 initvirtual108','rawHeroCopy':'RawHeroCfg+84 iBaseAtkSpd→static18 at2a1c5d8..5e0; raw+80 iAtkSpdAddLvlup→static1c at2a1c5e4..5ec.','getter':'Genericcreator280c970 aliasesentry+0/+18; ValueComponent108+18*30+18=480; GetCD2c48750 uses480 then2c2e208.'},'calculation':{'body':'0x2c48304','vtableSlot':'0x70','entry':'0x2c488a4','base':'ExplicitpositiveSkillIDlookupreadsselectedrow+c0 iCoolDown. CurrentcfgbranchloadsSkillSlot+e0→+88row; The installer now joins the same native table62 returned row; initial actor slot0 skill-ID selection remains untraced. UpstreamCDgrowth,callbacks,CDRandspecialmodifiersprecedeattack-speedstage.','gate':'OnlySkillSlot+a8==0 entersattack-speedstage2c4870c.','influenceByte':'1skipsattack-speedandframe-quantizationstage. 0usesfullproperty18. Otherbytesmultiplyproperty18bybytewith32-bitwrap,dividingby100andtruncatingtowardszero.','division':'Signed32 baseCooldown*10000/(10000+effectiveAttackSpeed), integerdivisiontruncates towardzero. Positiveordinarydenominatorrequiredbrowserhelper. Native32-bitmultiplicationwrapretained.','clamp':'OrdinarystageclampscomputednegativeCDto0at2c48824.','frameQuantization':'4ac6250 resolves2c488b0. Ifexplicitframeinterval==66 returnscomputedCD. OtherwiseceilnonnegativeCDto66multiplethenaddframeinterval, withnative32-bitaddition.','cache':'2c48988 invokesGetCDvirtual70 andstoreschangedcomputedCDencodedat+44at2c48a44; resetclearscache. Cacheisnotafixed.9/.72baseline.'},'countdown':{'body':'0x2c47f20','remainingField':'0x3c encodedROR19','step':'Delta maybescaledbySkillComponentratecallback4b36130beforedecrement. remaining<=0setsSlot+35readyandremaining0 at2c48060/68.','qualification':'Notproofallanimation/ability/cancelgatespassed. Smartsignedovershootcacheandotheroverridebranchesexist.'},'milliseconds':{'UI':'SkillSlotLinker.GetCDSimpleText6bb00b0 performs signeddivisionby1000,thenroundsuptointegerseconds.','clockProof':str(clockPath),'clockProofSha256':sha(clockBytes),'frameRole':'FrameSynchr+58 simulationstepmilliseconds,constructor66 withconfigoverride. Selectedactiveperiodunknownatlegalgate.'},'limits':['CalculatedCDgateisnotwholebasicattackcadence; animation/cancel/target/commandgatesremain.','Selectedactiveframeintervalmustbesuppliedexplicitly. Constructor66isnotproofselectedbattleuses66.','Initial actor slot0→selected hero basic skillID binding remains untraced; config installer itself now joins table62. Raw fixtures are not observed battle values.','MinionzeroSkillCfgcooldowndoesnotestablishminionattackcadence.','Property18totalcanincludegrowth/gear/buffs; rawheroBaseAttackSpeedisnotclaimedcurrenttotal.','Sourcehelpercoversattack-speedandquantizationstageonly; callerpreparespost-upstreambaseCD.','NoGame/main/itemsedits.']}
out['currentSlotConfigInstaller']={'slotInitialization':'2fa68b4 preserves x3 as config handle and w1 as slot; w1→SkillSlot+a8 at2fa68f8, config x3→+e0/+e8/+f0 at2fa69d0..e4.', 'creation':'2f823fc preserves incoming w2 skillID in w25, passes to resolver37286c4 at2f82484..98; resolver returns config handle into sp58;2f8260c passes that exact handle address as x3 to2fa68b4.', 'tableLookup':'37286c4 stores incoming skillID atsp5c; world RootData+38→slot4bd65b8→409e4d4 returns table62 raw row into sp30. Same source loader used by calculated GetCD explicit-ID branch.', 'configRowInstall':'372891c passes sp30 as x2 and source skillID as w1 to config virtualf0; ordinary config ctor2d2cc0c writes vtable473c798, whose f0→2d2b6f0→4ad0730→2d2b558.2d2b59c..b8 copies exact lookup DataRef into config+88..a0.', 'branch':'Row+60==1 selects an alternate config class; ordinary class selection is source branch372871c..98. All three basic fixtures have exact raw row+60=0 and take ordinary config factory branch. Both are invoked through virtualf0, but alternate override has not been traced.', 'remaining':'Actor initial basic-slot0 skillID assignment, dynamic replacement skill routes and source row+60 alternate config override remain qualified.'}
out['attackSpeed18']['growthConsumer']={'calculator':'Selector1 installed2fcf684 obtains dynamic base via4a73c20→260c478, then selects4aebaf0→2fcefb0→4aebaf8→2fcf014 for Total, or4aebb00→2fcf17c for Base.', 'baseFormula':'2fcf17c reads owner wrapper+78 HeroProperty+28 soulLevel, subtracts1, multiplies decoded growth+4c by that difference using signed32 MULw wrap; signed division10000 truncates towardzero, then adds supplied dynamic base.', 'totalFormula':'2fcf014 includes the same growth term before extra54*ratio60/10000, flat58, reduction50, percent64, postFlat5c and inherited contributions. See captured exact instructions for order/widths.', 'dynamicBase':'260c478 decodes base+48, then dynamic config+78. If config<1 it returns exact base unchanged at260c58c. Otherwise manager/table86 remaps per property; no blanket ordinary-hero zero assertion. Init2c2c1c4 encodes incomingw6→+78 at2c2c21c; wrapper receives this from static+98. Hero static+98 installer not yet bound.', 'limits':'Dynamic-base callback may override raw base. These source base/growth fixtures are not asserted to equal effective property18 total. Selected runtime actor is not observed at legal gate.'}
output=Path('public/reference/native-combat/basic-attack-cooldown.json');output.write_text(json.dumps(out,indent=2)+'\n');meta={'proofUrl':'/reference/native-combat/basic-attack-cooldown.json','proofSha256':sha(output.read_bytes()),'clockProofSha256':sha(clockBytes),'codeVersion':'12.1.1.6','scope':'Calculated slot-zero attack-speed/frame-quantization stage; whole cadence and active frame period remain qualified.'}
module='// Generated proof metadata; arithmetic mirrors the bounded native stage.\nexport const nativeBasicAttackCooldownSource = '+json.dumps(meta,indent=2)+' as const;\nexport const nativeBasicAttackCooldownFixtures = '+json.dumps({x['skillId']:x for x in fixtures},indent=2)+' as const;\n'
module+='''
function int32(value: number, name: string): void {
  if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) throw new RangeError(`${name} must be a signed native32 integer`);
}
/** Input base CD is already prepared by upstream native CD modifiers.
 * This is one eligibility timer, not an animation/cancellation cadence model.
 * The caller must choose the simulation frame interval explicitly. */
export function nativeBasicSkillCooldownMs(baseCooldownMs: number, totalAttackSpeedRaw: number, bAtkSpeedNoInfluenceCD: number, frameIntervalMs: number): number {
  int32(baseCooldownMs, 'baseCooldownMs');
  int32(totalAttackSpeedRaw, 'totalAttackSpeedRaw');
  int32(frameIntervalMs, 'frameIntervalMs');
  if (baseCooldownMs < 0 || frameIntervalMs <= 0) throw new RangeError('Ordinary nonnegative base CD and positive frame interval required');
  if (!Number.isInteger(bAtkSpeedNoInfluenceCD) || bAtkSpeedNoInfluenceCD < 0 || bAtkSpeedNoInfluenceCD > 255) throw new RangeError('Native influence byte0..255 required');
  if (bAtkSpeedNoInfluenceCD === 1) return baseCooldownMs;
  const speed = bAtkSpeedNoInfluenceCD === 0 ? totalAttackSpeedRaw : Math.trunc(Math.imul(totalAttackSpeedRaw, bAtkSpeedNoInfluenceCD) / 100) | 0;
  const denominator = (10000 + speed) | 0;
  if (denominator <= 0) throw new RangeError('Unresolved nonpositive attack-speed factor');
  const calculated = Math.max(0, Math.trunc(Math.imul(baseCooldownMs, 10000) / denominator) | 0);
  if (frameIntervalMs === 66) return calculated;
  return (Math.imul(Math.ceil(calculated / 66), 66) + frameIntervalMs) | 0;
}
'''
Path('src/native-basic-attack-cooldown.ts').write_text(module);print(json.dumps({'proof':str(output),'moduleBytes':len(module),'fixtures':[(x['skillId'],x['baseCooldownMs'],x['rawHeroBaseAttackSpeed'])for x in fixtures],'proofSha256':meta['proofSha256']}))
