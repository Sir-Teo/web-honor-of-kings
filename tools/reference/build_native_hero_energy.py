#!/usr/bin/env python3
"""Small raw and typed energy ledger; does not claim finished MP HUD behavior."""
import argparse,hashlib,json,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();r=a.reference/'recovered';rosterPath=Path('public/reference/native-roster/roster.json');roster=json.loads(rosterPath.read_text());meta=(r/'global-metadata-o0.dat').read_bytes();layout=next(x for x in json.loads((r/'tdr-layout-candidates.json').read_text())['layouts']if x['name']=='ResHeroCfgInfo');fields=[x for x in layout['fields']if x['name']=='dwEnergyType'or x['name'].startswith('iEnergy')];source=roster['sources']['hero'];raw=(a.reference/'volume-0'/(source['sourceKey']+'.bin')).read_bytes();assert hashlib.sha256(raw).hexdigest()==source['sourceSha256'];rows={}
for hero in roster['heroes']:
 if hero['id']not in [142,166,169]:continue
 start=hero['source']['byteOffset'];assert struct.unpack_from('<I',raw,start)[0]==hero['id'];values={};proof=[]
 for f in fields:
  at=start+f['offset'];value=struct.unpack_from('<I'if f['name']=='dwEnergyType'else'<i',raw,at)[0];values[f['name']]=value;proof.append({'name':f['name'],'metadataFieldIndex':f['metadataFieldIndex'],'rowOffset':f['offset'],'rowOffsetHex':hex(f['offset']),'absoluteByteOffset':at,'encodedLE':raw[at:at+4].hex(),'value':value})
 rows[str(hero['id'])]={'id':hero['id'],'name':hero['selectorZeroName'],'sourceRow':hero['source'],'rawFields':values,'fields':proof}
assert rows['142']['rawFields']['iEnergy']==640;assert rows['169']['rawFields']['iEnergy']==600;assert rows['166']['rawFields']['iEnergy']==0
# Decode declared enum values exactly from metadata defaults.
so=struct.unpack_from('<I',meta,24)[0];to=struct.unpack_from('<I',meta,160)[0];fo=struct.unpack_from('<I',meta,96)[0];fd,fn=struct.unpack_from('<II',meta,64);dp=struct.unpack_from('<I',meta,72)[0];defs={f:d for f,t,d in struct.iter_unpack('<iii',meta[fd:fd+fn])}
def string(i):return meta[so+i:meta.index(0,so+i)].decode()
t=struct.unpack_from('<8I8i8H2I',meta,to+16143*88);enum=[]
for f in range(t[8],t[8]+t[18]):
 if f not in defs:continue
 x=meta[dp+defs[f]];assert x<128;enum.append({'name':string(struct.unpack_from('<I',meta,fo+f*12)[0]),'fieldIndex':f,'metadataDefaultOffset':dp+defs[f],'value':-(x>>1)-1 if x&1 else x>>1})
ld=struct.unpack_from('<I',meta,8)[0];lp=struct.unpack_from('<I',meta,16)[0];literals=[]
for row in json.loads((r/'overhead-energy-slots.json').read_text()):
 v=struct.unpack('<Q',bytes.fromhex(row['bytes']))[0]
 if v>>29!=5:continue
 i=(v&0x1fffffff)>>1;n,o=struct.unpack_from('<II',meta,ld+i*8);literals.append({**row,'literalIndex':i,'text':meta[lp+o:lp+o+n].decode()})
assert literals[0]['text']=='EnergyFore'
# Registered Energy component fields establish the actual target binding.
t=struct.unpack_from('<8I8i8H2I',meta,to+42156*88);offs=struct.unpack('<'+'i'*t[18],(a.reference/'android-runtime/field-offsets/overhead-energy-offsets.bin').read_bytes());fm={string(struct.unpack_from('<I',meta,fo+(t[8]+i)*12)[0]):o for i,o in enumerate(offs)};assert fm['m_energyImage']==0x48 and fm['m_energyForeObj']==0x50
generic=json.loads((r/'overhead-energy-generic.json').read_text());gtype=next(x for x in generic if 'inst-type-'in x['name']);typeData=struct.unpack_from('<Q',bytes.fromhex(gtype['bytes']))[0];assert divmod(typeData-0x714b400000-to,88)==(30311,0)
methods=[]
for fn in ['overhead-energy-bindings-annotated.json','overhead-energy-sprite-getter.json','overhead-energy-context-sprite.json']:methods.extend(json.loads((r/fn).read_text())['methods'])
validation=json.loads(Path('public/reference/native-roster/field-offset-validation.json').read_text());heroValidation=next(x for x in validation['types']if x['type']=='ResHeroCfgInfo');assert heroValidation['allRelativeOffsetsMatch'];assert heroValidation['registeredOffsetBias']==8
report={'schemaVersion':1,'apkVersion':'12.1.1.6','apkSha256':roster['apkSha256'],'sourceTable':source,'metadataSha256':hashlib.sha256(meta).hexdigest(),'heroes':rows,'energyEnum':{'typeDefinitionIndex':16143,'name':'RES_BATTLE_ENERGY_TYPE','values':enum},'rawOffsetQualification':'iEnergy raw-record offset0x200=512 decimal; registered boxed relative field offset includes uniform+8 captured bias. Growth/regen values remain raw; no unproved denominator applied.','registeredHeroFieldValidation':heroValidation,'authoredEnergyWidget':{'profile':'heroDefault','node':'Blood_Bar_Hero/EnergyFore','sprite':'Battle_BuleMp','serializedGameObjectActive':False,'binding':'Hud3DEnergyComponent.InitPvpHeroHudUI0x6882978 FindChild(EnergyFore)0x6882ac8 stores m_energyForeObj+0x50, GetComponent<Sprite3D>0x6882b1c stores m_energyImage+0x48. Registered component typedef42156 offsets verified.','literalProof':literals,'genericSprite3DProof':generic,'spriteSelectionChain':'GetEnergySpriteName0x6884ca8→ValueLinkerComponent.GetEnergySpriteName0x5b9fdf0→EnergyContext.GetSpriteName0x6ac929c. Runtime state selects0/1 string entries. Authored Battle_BuleMp is not asserted to be every runtime resource state.','fill':'SetEnergyFill0x68862fc calls Sprite3D.set_FillAmount, same horizontal crop setter used by HP; visibility and resource state require separate consumers.'},'methods':methods,'limits':['Base resource energy is source-backed raw data, not proof of full MP HUD runtime visibility, sprite-state selection or regeneration timing.','Arthur native resource type isNONE1 with zero base energy; do not infer a visible mana bar for every hero.','Static raw rows are original APK.6; registered field offsets were observed after native .7 asset auto-update while verified code/meta bytes still match .6.']};out=Path('public/reference/native-hud-overhead/energy-policy.json');out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');compact={'heroes':rows,'sourceTable':source,'enumType':'RES_BATTLE_ENERGY_TYPE','sourceReferenceUrl':'/reference/native-hud-overhead/energy-policy.json'};Path('src/native-hero-energy.ts').write_text('// Generated from exact retained native ResHeroCfgInfo rows. Resource fields only; no MP HUD completion claim.\nexport const NATIVE_HERO_ENERGY = '+json.dumps(compact,ensure_ascii=False,indent=2)+' as const\n');print({k:x['rawFields']for k,x in rows.items()})
