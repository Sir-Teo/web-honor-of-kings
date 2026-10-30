"""Immutable base-key16900 admission for the original a4b12s3 condition0."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
p=ROOT/'tools/extraction/build_native_hou_yi_bezier.py'
ns={'__file__':str(p)}
s=p.read_text();exec(s[:s.index('programs=[]')],ns)
logical='prefab_characters/prefab_hero/169_HouYi/skill/a4b12s3'
k=ns['ns']['key']('/RawAssets/Shared/'+logical+'.bytes')
b=(ns['REF']/'volume-0'/f'{k}.bin').read_bytes();h=ns['header'](b)
t=h['tracks'][0];sc=ns['schemas'][t['typeHash']]
assert sc['eventClass']=='AGE::FilterTargetType' and t['kind']==0 and t['conditions']==[]
ev=t['events'][0];fields={}
for prop in ev['properties']:
 f=sc['properties'][prop['propertyIndex']];raw=bytes.fromhex(prop['rawHex']);assert raw[0]==0
 fields[f['name']]=ns['ns']['value'](f['nativeValueTypeName'],raw[1:])
assert fields==dict(targetId=0,operatorType=0,bSelectSkinID=True,skinIDs=[16907])
assert ev['startRaw']==ev['durationRaw']==0
shared=ROOT/'public/reference/native-projectiles/angela-s1-fly-admission.json'
q=json.loads(shared.read_bytes())
assert q['native']['properties'][0]['name']=='bSelectSkinID'
bezier=ROOT/'public/reference/native-combat/hou-yi-s1-bezier.json'
program=next(p for p in json.loads(bezier.read_bytes())['programs']if p['name']=='a4b12s3')
assert program['key']==k and program['sourceSha256']==sha(b)
tracks=program['tracks']
normal=[x for x in tracks if x['events'][0]['fields']['targetId']==2]
alternate=[x for x in tracks if x['events'][0]['fields']['targetId']==3]
assert len(normal)==len(alternate)==2
assert all(x['conditions']==[{'id':0,'value':False}]for x in normal)
assert all(x['conditions']==[{'id':0,'value':True}]for x in alternate)
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',scope='Prepared valid ordinary hero169 effective skin key16900, original literal/default FilterTargetType and no context/reference override. Not current native skin observation.',dependencies=[dict(url='/reference/'+str(x.relative_to(ROOT/'public/reference')),sha256=sha(x.read_bytes()))for x in[shared,bezier,ROOT/'public/reference/native-combat/hou-yi-passive-aggregate.json']],program=dict(logicalPath=logical,key=k,sourceSha256=sha(b)),producer=dict(trackIndex=0,kind=0,conditions=[],eventClass=sc['eventClass'],localMs=0,durationMs=0,fields=fields,rawTrack=t),normalObject2Tracks=normal,alternateObject3Tracks=alternate,preparedContext=dict(heroId=169,actorType=0,effectiveSkinKey=16900,noContextOrTemplateReferenceOverrides=True),sourceContract=dict(skinLookup='2c57a30; actor context effective key through4a52dd0→235ea04→410aae8;4b306d8→3603df0 returns membership index or−1.',missPolarity='2c57ba8..bac turns index−1 into miss. Default avatar selection=false gives avatarMiss=false. Default bSkinAvatarUseOr=false ORs miss flags; any miss clears component+2e.',noNegation='operatorType0 is serialized, but skin membership does not call the numeric comparator or invert membership. No separate negate property is serialized.',noRestoration='Same original aggregate/default contract as pinned skin proof: bImmediateRevive115,bOnlySelf113,bOnlySelfAndSelfCallMonster114 omittedfalse; HeroMainPropertye0 omitted0. Organ-specific restoration requires actorType2 plus enabled organ filter, absent for ordinary hero0. Control-effect stage ANDs existing result; other retained stores only clear. Generic ordinary169 aggregate execution is independently pinned by passive-aggregate dependency.',defaults=q['native']['polarity'][4:7]),fixtures=[dict(effectiveSkinKey=x,skinList=[16907],membershipIndex=0 if x==16907 else -1,skinStageClearsResult=x!=16907)for x in[16900,16907,16901]],admission=dict(selectedOrdinaryBaseCondition0=False,normalObject2Branch=True,alternateObject3Branch=False,currentNativeSkinObserved=False,successfulFlightOrHit=False),limits=['Only the fixed browser base16900/no override context is admitted. Actual native current skin, disguised/summoned actors, callback/reference overrides and other skins are outside this contract.','No new claim about branch true for16907: a membership success does not alone prove every later optional predicate succeeds.','No Game/view edits, runtime capture, target calls/hooks/writes or UI input.'])
out=ROOT/'public/reference/native-combat/hou-yi-extra-skin-admission.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
