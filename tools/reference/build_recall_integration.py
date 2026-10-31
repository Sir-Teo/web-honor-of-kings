"""Seal Recall channel integration with explicit Game and HUD predecessors."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def binding(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous=[('game','src/game.ts','public/reference/native-combat/recovery-integration.json','0c8e05bf02ef72eba1319c6efc77fca29b7cdfbac5454228905d7465e069f7b1','test-fixtures/game-before-recall-1031.ts.gz'),
 ('main','src/main.ts','public/reference/native-entities/jungle-source-camp-integration.json','ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237','test-fixtures/main-before-recall-1031.ts.gz')]
chains=[];snapshots=[];dependencies=[]
for role,path,proof,digest,snapshot in previous:
 raw=(ROOT/proof).read_bytes();assert sha(raw)==digest
 old=next(r for r in json.loads(raw)['implementation']if r['role']==role);current=binding(role,path)
 assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==old['sha256']
 assert old['path']==path and old['sha256']!=current['sha256']
 chains.append(dict(path=path,historical=[dict(proofPath=proof,proofSha256=digest,collection='implementation',role=role,sha256=old['sha256'])],current=current))
 snapshots.append(dict(**binding(role,snapshot),decompressedSha256=old['sha256']))
 dependencies.append(dict(path=proof,sha256=digest))
profile=json.loads((ROOT/'src/browser-recall-profile.ts').read_text().split(' = ',1)[1].removesuffix(' as const;\n'))
for r in profile['dependencies']:
 path='public'+r['url'];assert sha((ROOT/path).read_bytes())==r['sha256'];dependencies.append(dict(path=path,sha256=r['sha256']))
roles=[('game','src/game.ts'),('main','src/main.ts'),('types','src/types.ts'),('runtime','src/browser-recall.ts'),('profile','src/browser-recall-profile.ts'),('profileGenerator','tools/reference/build_recall_gameplay_profile.py')]
doc=dict(schemaVersion=1,scope='Configured kind1/Map20011 Recall90005 seven-second Action channel and HUD progress; native full skill-slot/controller/destination parity remains unfinished.',
 dependencies=dependencies,implementation=[binding(*r)for r in roles],supersessions=chains,historicalSourceSnapshots=snapshots,
 generator=binding('generator','tools/reference/build_recall_integration.py'),
 policies=dict(mapId=20011,skillId=90005,slot=7,channelMs=7000,moveEventMs=200,rootMs=9000,sourceSpeedModifierSelected=False,
  clock='ordinary integer Action phase; Enter strictly after7000;66ms steps return at7062',
  progress='same channel duration; equality7000 stays visible until return',
  cancellation='preserved browser movement/attack/skill/control/death and repeat-input policy; accepted damage before shield including Monster',
  destination='existing browser spawn; reset navigation and elevation',trailingAction='browser channel ends at return; native9000ms trailing slot not reconstructed'),
 limits=['Native current slot installation, command acceptance, complete abort/Action teardown and repeat-Recall/death routes remain unobserved.',
  'Source destination selection, minimap/progress notification subscribers and native particle/audio parity remain separate.',
  'Seven seconds is configured Action time. Actual display/runtime comparison and other modes/rates are not claimed.',
  'Historical proof bytes and chain verifier are preserved; historical Game/main snapshots replay original generators.'])
out=ROOT/'public/reference/native-combat/recall-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Recall seal changed; create a new successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
