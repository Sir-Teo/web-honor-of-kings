#!/usr/bin/env python3
"""Build compact source-bound roster/equipment reference JSON; no playability claim."""
import argparse,collections,hashlib,json,struct
from pathlib import Path

def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def sref(v):
 if not isinstance(v,dict):return v
 return{k:v[k]for k in ['idHex','kind','text','indexRow','textByteOffset','dictionaryOffset']if k in v}
def nonzero(v):
 if isinstance(v,dict):
  if 'idHex'in v:return int(v['idHex'],16)!=0
  return any(nonzero(x)for k,x in v.items()if k!='hex')
 if isinstance(v,list):return any(nonzero(x)for x in v)
 return v not in [0,None,'',False]
def compact(v):
 if isinstance(v,dict):
  if 'idHex'in v:return sref(v)
  if 'elements'in v:return{'elementType':v.get('elementType'),'elementCount':len(v['elements']),'nonzeroElements':[{'index':i,'value':compact(x)}for i,x in enumerate(v['elements'])if nonzero(x)]}
  return{k:compact(x)for k,x in v.items()if k!='hex'}
 if isinstance(v,list):return[compact(x)for x in v]
 return v

def table_ref(table,index):return{'tableKey':table['sourceKey'],'sha256':table['sourceSha256'],'row':index,'byteOffset':152+index*table['recordSize'],'stride':table['recordSize']}
def validate_offsets(layouts,folder,metadata):
 b=metadata.read_bytes();to=struct.unpack_from('<I',b,160)[0];rows=[]
 for l in layouts:
  tid=l['typeDefinitionIndex'];p=folder/f'{tid}-offsets.bin';raw=p.read_bytes();registered=struct.unpack('<'+str(len(raw)//4)+'i',raw);r=struct.unpack_from('<8I8i8H2I',b,to+tid*88);checks=[]
  for f in l['fields']:
   offset=registered[f['metadataFieldIndex']-r[8]];checks.append({'field':f['name'],'tdrOffset':f['offset'],'registeredOffset':offset,'difference':offset-f['offset']})
  if set(c['difference']for c in checks)!={8}:raise ValueError('Native relative offsets disagree: '+l['name'])
  rows.append({'type':l['name'],'typeDefinitionIndex':tid,'registeredOffsetBias':8,'checkedFields':len(checks),'allRelativeOffsetsMatch':True,'captureSha256':sha(p),'captureReceipt':json.loads(p.with_suffix('.bin.json').read_text()),'fields':checks})
 return{'authority':'passive process registration observation; relative field offsets agree with retained metadata/row candidates','activeCodeSha256':'b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86','activeMetadataSha256':'e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204','qualification':'Code and metadata hashes match retained APK .6; native runtime auto-updated asset patch .7 before observation. This is not evidence that live table bytes equal retained .6 TDRs.','biasMeaning':'Uniform +8 observed; object-header/boxing semantics not assigned here.','types':rows}

def main():
 p=argparse.ArgumentParser();p.add_argument('reference_root',type=Path);p.add_argument('assets',type=Path);p.add_argument('output',type=Path);a=p.parse_args();r=a.reference_root;d=json.loads((r/'localization/localized-tdr-tables.json').read_text());tabs=d['tables'];hero_table=tabs['ResHeroCfgInfo'];skill_table=tabs['ResSkillCfgInfo'];equip_table=tabs['ResEquipInBattle'];shop=json.loads((r/'recovered/hero-shop-rows.json').read_text())['ResHeroShop'];shopmap={x['dwCfgID']:(i,x)for i,x in enumerate(shop['rows'])};assets=json.loads(a.assets.read_text());images=collections.defaultdict(list)
 for i,x in enumerate(assets['candidates']):
  for hid in x['heroIds']:images[hid].append({'manifestCandidateIndex':i,'textureUrl':x['textureUrl'],'width':x['pngRect']['width'],'height':x['pngRect']['height'],'spriteSource':x['spriteSource'],'associationStatus':x['associationStatus'],'hasExactPrefabAssociation':bool(x['prefabAssociations'])})
 heroes=[];needed_skills=set();shopfields=['bShowInShop','bIsTrainUse','bIsPkAIUse','bIsBanAITraining','bIsBanForFormalSvr','bIsBanForExperienceSvr','bIsBanForCompeteSvr','bIsBanForAsianGames','dwReleaseId','strIdOnTimeStr','strIdOffTimeStr','dwOnTimeGen','dwOffTimeGen','bIsRegisterChk','dwServerIndex','bIsModified','bIsStrengthen']
 for i,row in enumerate(hero_table['rows']):
  hid=row['dwCfgID'];variants=[{'languageSelector':v['languageSelector'],'sourceRow':v['sourceRow'],'sourceByteOffset':v['sourceByteOffset'],'name':sref(v['fields']['strIdHeroName']),'nickname':sref(v['fields']['strIdNickName'])}for v in row.get('nameVariants',[])];default=next((v for v in variants if v['languageSelector']==0),None);shoprow=shopmap.get(hid);availability={}
  if shoprow:
   si,s=shoprow;availability={'source':table_ref(shop,si),'raw':{k:compact(s[k])for k in shopfields},'staticFilter':{'showFlagOne':s['bShowInShop']==1,'formalBanFlagZero':s['bIsBanForFormalSvr']==0,'dateStringsBracket20261027':s['strIdOnTimeStr'].get('text','')<='20261027235959'<s['strIdOffTimeStr'].get('text','')}}
  slots=[]
  for index,slot in enumerate(row.get('astSkill_bytes',{}).get('elements',[])):
   slots.append({'slot':index,'raw':compact(slot)})
   for key,val in slot.items():
    if key.lower().endswith('skillid')and isinstance(val,int)and val:needed_skills.add(val)
  hero={'id':hid,'source':table_ref(hero_table,i),'nameVariants':variants,'selectorZeroName':default['name'].get('text')if default else None,'nickname':default['nickname'].get('text')if default else None,'namePlaceholder':sref(row['strIdName']),'internalPinyin':sref(row['strIdNamePinYin']),'imageKey':sref(row['strIdImagePath']),'characterPath':sref(row['strIdCharacterInfo']),'jobRaw':{k:row[k]for k in ['bMainJob','bMinorJob','bTeamFightPosition','bRecommendBranchRoad','bAttackDistanceType','wHeroDifficulty','dwShowSortId','dwIsGlobalHero']},'baseStatsRaw':{k:row[k]for k in ['iBaseHP','iBaseATT','iBaseINT','iBaseDEF','iBaseRES','iBaseSpeed','iSightR','iHPAddLvlup','iBaseAtkSpd','iAtkSpdAddLvlup','iHpGrowth','iAtkGrowth','iDefGrowth','iResistGrowth']},'skillSlots':slots,'description':sref(row['strIdHeroDesc']),'availability':availability,'portraitCandidates':images.get(hid,[])}
  hero['matchesStaticReferenceFilter']=bool(default and availability and all(availability['staticFilter'].values()));heroes.append(hero)
 skills=[];skillfields=['iCoolDown','iCoolDownGrowth','iEnergyCost','iEnergyCostGrowth','bSkillType','bSkillTargetType','iBaseDamage','iMaxSearchDistance','iMaxAttackDistance']
 for i,row in enumerate(skill_table['rows']):
  if row['iCfgID']not in needed_skills:continue
  skills.append({'id':row['iCfgID'],'source':table_ref(skill_table,i),'name':sref(row['strIdSkillName']),'label':sref(row['strIdSkillLabel']),'descriptionTemplate':sref(row['strIdSkillDesc']),'simplifiedTemplate':sref(row['strIdSimplifySkillDesc']),'valueTemplate':sref(row['strIdSkillValueDesc']),'propertyDescriptions':compact(row.get('astSkillPropertyDescInfo_bytes',{})),'raw':{k:row[k]for k in skillfields if k in row}})
 def equipment(table,label):
  rows=[]
  for i,row in enumerate(table['rows']):
   fields=['bFunctionType','bPriceType','bShowID','bLevel','bType','bUsageType','bStackAmount','wGroup','bInvalid','bForbidInShop','bNeedPunish','dwBuyPrice','dwSalePrice','dwUnlockTime','bIsBelongLevel','bLvlOfBelongLevel','wUsageMask','dwEnableGroupID','dwBindHeroGroupID']
   stats=[k for k in row if k.startswith('dw')and any(x in k for x in ['Attack','Speed','Critical','Steal','Magic','PhyDef','Health','CDReduce','MoveSpeed','MgcHem'])]
   rows.append({'id':row['wID'],'source':table_ref(table,i),'name':sref(row['strIdName']),'description':sref(row['strIdDesc']),'description2':sref(row['strIdDesc2']),'additionalDescription':sref(row['strIdAdditionDesc']),'iconPath':sref(row['strIdIcon']),'prerequisites':sref(row['strIdPreEquipID']),'requiredEquip':sref(row['strIdRequireEquip']),'raw':{k:row[k]for k in fields+stats if k in row},'passive':compact(row['astPassiveSkill_bytes']),'effects':compact(row['astEffectCombine_bytes']),'active':compact(row['astActiveSkill_bytes'])})
  return{'variant':label,'modeSelection':'unresolved; retain independently','source':{k:table[k]for k in ['sourceKey','sourceSha256','recordCount','recordSize']},'rows':rows}
 equipment_variants=[equipment(equip_table,'A')];alt=json.loads((r/'localization/localized-tdr-alternative-equipment.json').read_text());equipment_variants.append(equipment(alt['tables']['ResEquipInBattle'],'B'));del alt
 layouts=json.loads((r/'recovered/tdr-layout-candidates.json').read_text())['layouts']+json.loads((r/'recovered/hero-shop-layout.json').read_text())['layouts']+json.loads((r/'recovered/hero-name-layout.json').read_text())['layouts'];offsets=validate_offsets(layouts,r/'android-runtime/field-offsets',r/'recovered/global-metadata-o0.dat')
 result={'schema':1,'apkVersion':'12.1.1.6','apkSha256':assets['apkSha256'],'sourceContext':'retained original APK resource volumes only; live patch .7 not merged','asOfDateForStaticFilter':'2026-10-27','staticFilterDefinition':'Has selector-zero English name and ResHeroShop row with bShowInShop==1, bIsBanForFormalSvr==0, and literal on/off YYYYMMDDhhmmss strings bracketing 20261027235959. This is a reproducible static reference filter, not live release/ownership/region availability.','counts':{'heroCandidates':len(heroes),'namedHeroCandidates':sum(bool(h['nameVariants'])for h in heroes),'staticReferenceFilter':sum(h['matchesStaticReferenceFilter']for h in heroes),'heroShopRows':len(shop['rows']),'referencedSkillRows':len(skills)},'sources':{'hero':{k:hero_table[k]for k in ['sourceKey','sourceSha256','recordCount','recordSize']},'skills':{k:skill_table[k]for k in ['sourceKey','sourceSha256','recordCount','recordSize']},'shop':{k:shop[k]for k in ['sourceKey','sourceSha256','recordCount','recordSize']},'localization':d['languageSource'],'heroNames':d['heroNameSource'],'assetManifest':'/assets/native/roster/manifest.json'},'heroes':heroes,'skills':skills,'equipmentVariants':equipment_variants,'limitations':['Candidate TDR identities are structurally validated; named native loader/path binding and active mode selection remain separate.','Relative registered field offsets match uniformly with +8 bias; effective runtime asset patch differs and is not merged.','Numeric fields retain native names/raw units; formula formatting and current balance are not asserted.','All hero config rows retained, including unnamed/non-shop rows. No claim that all rows are released/playable.','Exact native UI prefab image associations are distinguished from TDR-key/named-Sprite candidates.']}
 a.output.mkdir(parents=True,exist_ok=True);(a.output/'roster.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');(a.output/'field-offset-validation.json').write_text(json.dumps(offsets,indent=2)+'\n');print(json.dumps(result['counts']|{'bytes':(a.output/'roster.json').stat().st_size}))
if __name__=='__main__':main()
