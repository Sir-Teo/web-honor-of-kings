"""Prepared142901 inputs from frozen original-code lifecycle fixtures."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(path):return dict(path=path,sha256=sha((ROOT/path).read_bytes()))
path='public/reference/native-combat/angela-passive-movement-lifecycle.json';raw=(ROOT/path).read_bytes()
assert sha(raw)=='577db46445008c6b0cd595f3e9b2aedb80a75fb7108e92be5045716b4915b354';p=json.loads(raw);c=p['combine']
assert [c[k]for k in ['id','durationMs','overlayRule','maxOverlay','immediateExecute','immediateStop']]==[142901,3000,4,10,True,True]
assert [f['incomingOverlay']for f in p['admissionFixtures']]==[1,2,3,10,10,1,1,1]
assert all(f['saved114']==200*f['ownBuffOverlay']for f in p['amountFixtures'])
assert [f['SSFStateDispatches']for f in p['durationPhases']]==[[0],[],[2]]
modePath='public/reference/native-combat/arthur-s1-lifecycle.json';modeRaw=(ROOT/modePath).read_bytes()
assert sha(modeRaw)=='ec13b12be91402568b47bb11eb951c5bfefab235dd5813b412b2ea500da9914a'
assert json.loads(modeRaw)['modeByteFixtures']==[dict(ultimateInitializerStackBoolean=0,modeByte94=1),dict(ultimateInitializerStackBoolean=1,modeByte94=0)]
source=dict(dependencies=[bind(path),bind(modePath),bind('public/reference/native-combat/angela-passive-movement-effect.json')],generator=bind('tools/reference/build_angela_movement_profile.py'))
profile=dict(combineId=c['id'],durationMs=c['durationMs'],maxOwnLayers=c['maxOverlay'],basisPointsPerOwnLayer=200,propertyId=15,
 immediateExecute=c['immediateExecute'],immediateStop=c['immediateStop'],overlayRule=c['overlayRule'],
 policy='Prepared unchanged142901, own-context layers/explicit224zero, ordinary property15 additive byte94true, independent unit-rate Action and depth-zero immediate old Leave; successful fresh self dispatch, no dynamic max/duration/parameter overrides, remaps or reentrant callbacks.')
out=ROOT/'src/browser-angela-movement-profile.ts'
out.write_text('// Generated prepared Angela passive movement inputs.\nexport const BROWSER_ANGELA_MOVEMENT_SOURCE = '+json.dumps(source,indent=2)+' as const;\nexport const BROWSER_ANGELA_MOVEMENT_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()))))
