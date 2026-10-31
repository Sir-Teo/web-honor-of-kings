"""Seal source owner/property19 cooldown integration after Flash."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def binding(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/flash-integration.json';digest='61e2176c1c2ffbf6c49818e8a25aa4bb94a7e48efe62d17c13bb6b72c10e1346'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest;old=json.loads(raw);game=next(r for r in old['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-skill-cdr-1031.ts.gz';assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==game['sha256']
current=binding('game','src/game.ts');assert current['sha256']!=game['sha256']
profile=json.loads((ROOT/'src/browser-skill-cdr-profile.ts').read_text().split(' = ',1)[1].removesuffix(' as const;\n'))
dependencies=[dict(path=previous,sha256=digest)]
for r in profile['dependencies']:
 path='public'+r['url'];assert sha((ROOT/path).read_bytes())==r['sha256'];dependencies.append(dict(path=path,sha256=r['sha256']))
unchanged=[r for r in old['implementation']if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
doc=dict(schemaVersion=1,scope='Configured Map20011 ordinary hero equipment property19 and native integer nonbasic cooldown arithmetic; current live cache/whole skill parity remain separate.',
 dependencies=dependencies,
 implementation=[binding(*r)for r in [('game','src/game.ts'),('runtime','src/native-skill-cdr.ts'),('profile','src/browser-skill-cdr-profile.ts'),('profileGenerator','tools/reference/build_skill_cdr_gameplay_profile.py')]],
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=game['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**binding('game',snapshot),decompressedSha256=game['sha256']),
 previousFlashImplementationUnchanged=unchanged,unchangedHud=binding('main','src/main.ts'),generator=binding('generator','tools/reference/build_skill_cdr_integration.py'),
 policies=dict(mapId=20011,capPolicy=0,propertyId=19,upper=4000,lower=0,staticOverride86=0,
  equipment='per-instance raw dwCDReduce in extra54; ratio10000; neutral other accumulators and ordinary null callback; source policy clamp then store basis/10000 in existing haste field',
  cache='source configured raw rank before ordinary native owner reduction; signed integer milliseconds before browser seconds bridge',
  trigger='existing configured trigger phases preserved; Arthur/HouYi U1 wait for first positive root Action; other existing cast-start policies retained',
  flash='source Flash slot6 skips property19 Total under ordinary zero optional modifiers; configured120000 remains unchanged',
  optionalFields='SkillCD30=0,upperExtra74=0,owner170byte436=0,no owner observer mutations',
  storage='nearest integer haste*10000 recovers exact resolved property basis points'),
 limits=['Configured profile uses ordinary hero provider and no later override86 mutation; alternate providers/context/conversion/percentage/buff contributions remain separate.',
  'Equipment passives and active effects beyond already supported effects are not synthesized by raw dwCDReduce.',
  'Native cooldown cache refresh, current-slot initialization, full integer countdown for all hero skills and complete trigger/reset behavior remain unfinished.',
  'Prepared source arithmetic and configured cap do not claim a freshly observed live effective property or cooldown.',
  'Earlier Flash/Recall/Recovery/mana proof bytes, stage helper literals and original chain verifier remain unchanged.'])
out=ROOT/'public/reference/native-combat/skill-cdr-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'CDR seal changed; create a new successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
