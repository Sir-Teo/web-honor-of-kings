"""Seal ordinary frozen-profile Flash with an explicit Recall Game predecessor."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
def binding(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/recall-integration.json'
digest='b331d2f2210faacf5d0742362e5fc39aac6f5b53f3eaa53b605aa8a57f5c9734'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest
old=next(r for r in json.loads(raw)['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-flash-1031.ts.gz'
assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==old['sha256']
current=binding('game','src/game.ts');assert current['sha256']!=old['sha256']
profile=json.loads((ROOT/'src/browser-flash-profile.ts').read_text().split(' = ',1)[1].removesuffix(' as const;\n'))
dependencies=[dict(path=previous,sha256=digest)]
for r in profile['dependencies']:
 path='public'+r['url'];assert sha((ROOT/path).read_bytes())==r['sha256'];dependencies.append(dict(path=path,sha256=r['sha256']))
roles=[('game','src/game.ts'),('runtime','src/browser-flash.ts'),('movement','src/browser-flash-movement.ts'),
 ('profile','src/browser-flash-profile.ts'),('profileGenerator','tools/reference/build_flash_gameplay_profile.py'),
 ('initialTarget','src/native-flash-initial-target.ts'),('initialRecovery','src/native-flash-initial-recovery.ts'),
 ('outerOptimized','src/native-flash-outer-optimized.ts'),('fallback','src/native-flash-fallback-navigation.ts'),
 ('postprocessor','src/native-flash-postprocessor.ts'),('world','src/native-flash-frozen-world.ts'),
 ('leaveRecovery','src/native-flash-leave-recovery-restored.ts'),('leaveCleanup','src/native-flash-leave-cleanup.ts')]
doc=dict(schemaVersion=1,scope='Browser-selected Flash80115 slot6, neutral120000ms cooldown and ordinary frozen frame0 teleport/Leave; full native Flash parity is not claimed.',
 dependencies=dependencies,implementation=[binding(*r)for r in roles],
 supersessions=[dict(path=old['path'],historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=old['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**binding('game',snapshot),decompressedSha256=old['sha256']),
 unchangedHud=binding('main','src/main.ts'),generator=binding('generator','tools/reference/build_flash_integration.py'),
 policies=dict(skillId=80115,slot=6,configuredCooldownMs=120000,rootMs=200,moveMs=100,initialDistanceRaw=4000,
  action='first positive Action pass starts CD then enters movement; NORMALUpdate only through inclusive100; late first pass still Enter+Leave',
  cooldown='integer effective Actor delta; neutral cache120000; no universal haste immunity inferred',
  geometry='retained five-map initialized frame0 masks129/0/0; both captured empty169-cell category9 profiles; no new registrations',
  physical='browser ordinary parentless B0/B4=0 profile; native coordinate requests through existing affine render bridge; cache exact raw commit until actor moves',
  leave='completion-dependent final-position worker followed by separate source ground-floor cleanup; restored10k/30k invalid-point recovery',
  lifecycle='existing browser command gates, accepted Flash cancels Recall, dead/replaced owner cancels root without CD refund',
  presentation='existing browser particles; native particle/audio subscribers and recorded-direction coupling unfinished'),
 limits=['Native active-slot installation, command-to-SkillUseContext production and current TLS selection remain unobserved.',
  'The keepY branch selected by buff545150 and ongoing spell direction coupling are not implemented.',
  'Ordinary component-state predicate is explicitly false; generic invalid-current cleanup repair and other physical profiles report unsupported.',
  'Restored snapshot radius cells bind this selected source profile, not a freshly observed native Flash cast.',
  'Native physical storage and all notification subscribers remain distinct from recorded source requests and the browser commit bridge.',
  'Historical Recall, Recovery, mana and earlier proof bytes and chain verifier remain unchanged.'])
content=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/flash-integration.json'
if out.exists():assert out.read_bytes()==content,'Flash seal changed; create a new successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
