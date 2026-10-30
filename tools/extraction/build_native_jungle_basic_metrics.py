#!/usr/bin/env python3
"""Small exact configured Slot0 metrics for the20 ordinary browser camp members."""
from pathlib import Path
import json,hashlib,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
from decode_age_actions import header
sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_bytes())
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
ids=[266010,266008,2660081,266023,266050,266011,266052,2660521,266054,266060,2660142,266051,266053,2660531,2660541,266061]
mp=REF/'recovered/entity-tdr-rows.json';sp=REF/'recovered/tdr-decoded-candidates.json';mt=load(mp)['ResMonsterCfgInfo'];st=load(sp)['ResSkillCfgInfo'];mb=(REF/'volume-0'/(mt['sourceKey']+'.bin')).read_bytes();sb=(REF/'volume-0'/(st['sourceKey']+'.bin')).read_bytes();assert sha(mb)==mt['sourceSha256'];assert sha(sb)==st['sourceSha256']
mi={(r['iCfgID'],r['iDifficultyLevel']):(i,r)for i,r in enumerate(mt['rows'])};si={r['iCfgID']:(i,r)for i,r in enumerate(st['rows'])}
layout=load(REF/'recovered/tdr-layout-candidates.json')['layouts'][0];offsets={f['name']:f['offset']for f in layout['fields']}
assert offsets['iMaxAttackDistance']==0xf4 and offsets['iCoolDown']==0xc0 and offsets['bNoInfluenceAnim']==0x158 and offsets['bAtkSpeedNoInfluenceCD']==0x159
configuredPath=ROOT/'public/reference/native-jungle-config/alternate/configured-actors.json';configured=load(configuredPath)['profiles'];records={};identities=[]
fields=['iMaxAttackDistance','iGuideDistance','iFixedDistance','iMaxSearchDistance','iMaxSearchDistanceGrowthValue','iCoolDown','iCoolDownGrowth','iCoolDownGrowthWithLevel','bAtkSpeedNoInfluenceCD','bNoInfluenceAnim','bImmediateUse','bSkillTargetRule','bAgeImmeExcute']
for cfg in ids:
 identity=f'{cfg}:1';ix,m=mi[cfg,1];raw=mb[152+ix*624:152+(ix+1)*624];sid=struct.unpack_from('<I',bytes.fromhex(m['SkillIDs_bytes']['hex']))[0];assert configured[identity]['skillIds'][0]==sid
 sx,s=si[sid];sraw=sb[152+sx*1088:152+(sx+1)*1088];assert struct.unpack_from('<i',sraw,0)[0]==sid
 for f in fields:
  fmt='<B'if f.startswith('b')else'<i';assert struct.unpack_from(fmt,sraw,offsets[f])[0]==s[f],f
 assert raw[0xcf]==m['bAtkSpeedType']==0
 path=s['strIdPrefab']['text'].removesuffix('.xml').removesuffix('.bytes');pk=key('/RawAssets/Shared/'+path+'.bytes');pb=(REF/'volume-0'/(pk+'.bin')).read_bytes();h=header(pb)
 record=dict(cfgId=cfg,difficulty=1,slot=0,skillId=sid,attackRangeRaw=s['iMaxAttackDistance'],guideRangeRaw=s['iGuideDistance'],searchRangeRaw=s['iMaxSearchDistance'],searchRangeGrowthRaw=s['iMaxSearchDistanceGrowthValue'],fixedDistanceRaw=s['iFixedDistance'],cooldownMs=s['iCoolDown'],cooldownGrowthMs=s['iCoolDownGrowth'],cooldownGrowthWithLevel=s['iCoolDownGrowthWithLevel'],attackSpeedNoInfluenceCdRaw=s['bAtkSpeedNoInfluenceCD'],noInfluenceAnimRaw=s['bNoInfluenceAnim'],monsterAttackSpeedTypeRaw=m['bAtkSpeedType'],dynamicPropertyId=m['dwDynamicPropertyCfg'],authoredActionDurationMs=h['durationRaw'],nativeRepeatIntervalMs=None)
 records[identity]=record;identities.append(dict(identity=identity,monsterRowIndex=ix,monsterRowOffset=152+ix*624,monsterRowSha256=sha(raw),skillRowIndex=sx,skillRowOffset=152+sx*1088,skillRowSha256=sha(sraw),sourceSkillFields={f:s[f]for f in fields},programKey=pk,programLogicalPath=path,programSha256=sha(pb),programDeclaredDurationMs=h['durationRaw']))
code=[]
for label,a,n in [('named-range-wrapper',0x2d100d8,0x4c),('selected-range-getter',0x36878bc,0xac)]:
 b=read(a,n);code.append(dict(label=label,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
r=source_relocations();deps=[configuredPath,ROOT/'public/reference/native-jungle-combat/attack-programs.json',ROOT/'public/reference/native-jungle-combat/ai-skill-methods.json']
camps=ROOT/'public/reference/native-jungle-config/browser-fixed-camps.json'
assert camps.exists();deps.append(camps)
selectedMembers=[m for g in load(camps)['groups']if g['classification']=='ordinary-camp'for m in g['members']]
assert len(selectedMembers)==20 and {m['configuredKey']for m in selectedMembers}==set(records)
p=dict(schemaVersion=1,authority='Exact16 configured difficulty1 Slot0 metrics for20 ordinary camp members, source table fields and AGE header lengths. No native AI repeat cadence.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],tables=dict(monster=dict(key=mt['sourceKey'],sha256=sha(mb),stride=624,attackSpeedTypeOffset=0xcf),skill=dict(key=st['sourceKey'],sha256=sha(sb),stride=1088,fieldOffsets={f:offsets[f]for f in fields})),selectedMembers=[dict(id=m['id'],configuredKey=m['configuredKey'])for m in selectedMembers],identities=identities,records=records,code=code,rangeGetterSlot=resolve(r[0x4b35ca8][1]),admission=dict(configuredSlot0Metrics=True,currentEffectiveRange=False,currentEffectiveAttackSpeed=False,nativeRepeatCadence=False,fullAiParity=False),limits=['Difficulty1 is the browser selected configured context; authored ActorMeta0/current mode resolution remains separate.','GetSkillAttackRange reads selected configF4 and adds signed32 per-slot map bonus fromSkillComponent5C8 when present. attackRangeRaw alone chooses configured no-override/zero-bonus browser policy.','Monster bAtkSpeedType0 is a source mode byte, not a numeric attack frequency. Dynamic table86 iAtkSpdAdd is a stat input already available through the separate configured growth helper, not an interval.','All selected SkillCD0 remains cooldown data, never a repeat rate. AuthoredActionDurationMs is unscaled program length, not proof that AI restarts then; accepted use, rate, completion, interruption and tree scheduling remain separate.','No simulation-unit conversion or fixed native attack interval is exported. Unknown identities and missing Slot0 must reject rather than inherit generic metrics.'])
out=ROOT/'public/reference/native-jungle-combat/basic-metrics.json';out.write_text(json.dumps(p,indent=2)+'\n');profile=ROOT/'src/native-jungle-basic-metrics-profile.ts';profile.write_text('// Generated configured inputs only; authored duration is not native attack cadence.\nexport const NATIVE_JUNGLE_BASIC_METRICS_SOURCE = '+json.dumps(dict(url='/reference/native-jungle-combat/basic-metrics.json',sha256=sha(out.read_bytes())))+' as const;\nexport const NATIVE_JUNGLE_BASIC_METRICS = '+json.dumps(records,separators=(',',':'))+' as const;\n');print(sha(out.read_bytes()),len(records),profile.stat().st_size)
