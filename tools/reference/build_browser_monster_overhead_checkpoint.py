"""Record configured monster HUD integration without certifying full gameplay."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,re,struct
ROOT=Path(__file__).resolve().parents[2]
FOLDER=ROOT/'docs/verification/monster-overhead-1029'
def record(path):
    p=Path(path)
    if not p.is_absolute():p=ROOT/p
    return dict(path=str(p.relative_to(ROOT))if p.is_relative_to(ROOT)else str(p),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),bytes=p.stat().st_size)
def load(name):return json.loads((FOLDER/name).read_text())
rows=[]
for name,key,profile,cells,hp in [('small','266023:1','7',2,'2978'),('big','266010:1','8',19,'5708'),('boss','166012:1','4:soulGrow',3,'8214')]:
    j=load(name+'-impact.json');assert j['controls']['jungleKey']==key and j['controls']['monsterHp']==hp and j['fallbacks']==[]
    assert len(j['hud'])==1
    hud=j['hud'][0];assert hud['key']==key and hud['profile']==profile and hud['cells']==hud['draws']==cells
    # Sprite3D consumes Single; parsed browser transport can shift a double by1ULP.
    assert struct.pack('<f',hud['fill'])==struct.pack('<f',int(hp)/int(j['controls']['monsterMaxHp']))
    u=json.loads(j['controls']['ultimate']);assert u['appliedHurts']==2 and u['controlEntries']==1
    rows.append(dict(key=key,profile=profile,receipt=record(FOLDER/(name+'-impact.json')),image=record(FOLDER/(name+'-impact.jpg')),draw=hud,nativeFillFloat32Match=True))
c=load('small-cleanup.json');u=json.loads(c['controls']['ultimate'])
assert u['slowEntries']==u['slowLeaves']==2 and u['controlEntries']==u['controlLeaves']==1
assert u['casts']==u['receivers']['pendingActions']==u['auxiliaryActions']==0 and c['fallbacks']==[]
for name,fill,counts in [('gallery-75.json','0.75',[2,19,3,19]),('gallery-zero.json','0',[1,18,2,18]),('gallery-full.json','1',[2,19,3,19])]:
    j=load(name);assert j['fill']==fill and [r['cells']for r in j['profiles']]==counts
    assert all(r['draws']==r['cells']for r in j['profiles'])
assert load('battlefield-log.json')==load('gallery-log.json')==[]
log=Path('/tmp/hok-monster-overhead-tests.log');text=log.read_text()
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',text).group(1))for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']>=2205 and all(counts[k]==0 for k in ['fail','cancelled','skipped','todo'])
build=Path('/tmp/hok-monster-overhead-build.log');assert '✓ built in' in build.read_text()
entry=re.search(r'src="(/assets/[^\"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
proofs=['public/reference/native-hud-overhead/monster-policy.json','public/reference/native-hud-overhead/monster-sprite-mesh.json',
        'public/reference/native-hud-overhead/monster-sprite-template-current.json','public/reference/native-hud-overhead/monster-mode-current.json',
        'public/reference/native-hud-overhead/monster-overhead-integration.json']
report=dict(checkpoint='Configured monster native-frame health bars',createdAt=datetime.now(timezone.utc).isoformat(),
    status='Progress toward active core-gameplay goal; full fidelity remains unfulfilled',previousGoalTurnClassification='progress',
    productionChange='Configured jungle actors select source small/big/conditional boss frames instead of the generic marker HUD.',
    battlefield=rows,cleanup=record(FOLDER/'small-cleanup.json'),
    gallery=[record(FOLDER/name)for name in ['gallery-75.json','gallery-75.jpg','gallery-zero.json','gallery-full.json','gallery-log.json','battlefield-log.json']],
    tests=dict(command='npm test',counts=counts,log=record(log)),
    build=dict(command='npm run build',log=record(build),entry=record('dist'+entry),chunkSizeWarning=True),
    proofs=[record(p)for p in proofs],
    implementation=[record(p)for p in ['src/native-battlefield.ts','src/native-monster-overhead.ts','src/native-monster-overhead-mode-profile.ts',
      'tests/native-monster-overhead-renderer.test.mjs','tests/native-monster-overhead-mode.test.mjs','tests/native-monster-overhead-integration.test.mjs',
      'tools/interaction/jungle-combat-scene.ts','tools/interaction/monster-overhead-gallery.ts','tools/reference/build_browser_monster_overhead_checkpoint.py']],
    fixtureBuilds=[record(p)for p in ['dist/dev-fixtures/jungle-combat/scene.js','dist/dev-fixtures/monster-overhead/scene.js']],
    separateStartupEvidence=[record(p)for p in ['public/reference/native-combat/global-event-storage.json','public/reference/native-combat/global-event489-empty.json']],
    qualifications=['Battlefield actors are prepared with configured inputs; normal camp scheduling and AI are not installed by this change.',
      'The source mode predicates interpret captured managed fields. Actual virtual/hotfix dispatch and historic visible-prefab selection were not observed.',
      'Current/max HP is an explicit single-bar adapter; native multibar/first-bar quantization, shields, endurance, deduction, fade and full visibility remain unfinished.',
      'Original mesh topology and UVs are preserved; Canvas sampling/compositing is not certified as native GPU pixel parity.',
      'Native spawn/born action, acceptance/targeting, combat AI, death/respawn and initial actor ordering remain incomplete.'])
out=ROOT/'docs/native-browser-monster-overhead-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out),tests=counts,battlefieldProfiles=[r['profile']for r in rows],browserErrors=0)))
