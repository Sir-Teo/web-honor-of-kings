"""Bind actual Game self142310 integration and prepared browser verification."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-self-effect-1031';sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(p):return dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))
path=ROOT/'public/reference/native-combat/angela-self-effect-integration.json'
assert sha(path.read_bytes())=='bc5e5073638e813ac4a1253407aa0404828c58f78fd22c5ce40b13228d87b6e8';p=json.loads(path.read_bytes())
for r in p['implementation']+p['dependencies']+p['previousRImplementationUnchanged']+[p['historicalSourceSnapshot'],p['unchangedHud'],p['generator']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert sha((ROOT/'tests/helpers/integration-chain.mjs').read_bytes())=='561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1'
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2685,'pass':2685,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']
for build in ['dist','dist-pages']:assert sha((ROOT/build/'reference/native-combat/angela-self-effect-integration.json').read_bytes())==sha(path.read_bytes())
browser=json.loads((D/'browser-receipts.json').read_bytes())['receipts'];assert len(browser)==12
a,b,c,d,e,f,g,h,i,j,k,l=[r['receipt']for r in browser]
assert a['selfEffect']is None and a['shield']==a['genericImmune']==0
assert b['shield']==1388 and b['selfEffect']['amountRank']==2 and b['selfEffect']['effectiveApSnapshot']==100 and b['selfEffect']['remainingActionMs']==3234
assert c['stunned']is False and c['kind3Rejections']==1
assert d['shield']==1288 and d['hp']==b['hp'] and not d['selfEffect']['stopQueued']
assert e['shield']==0 and e['selfEffect']['stopQueued'] and e['selfEffect']['kind3Count']==1
assert f['selfEffect']==e['selfEffect'] and f['rCooldown']==0
assert g['selfEffect']is None and g['selfEffectPreDrains']==1 and g['channelFlag']==1 and not g['player']['root']['stopped'] and g['rCooldown']==0
assert h['stunned']is True
assert i['shield']==850 and i['player']['root']['currentMs']==330 and i['selfEffect']['remainingActionMs']==2970
assert j['selfEffect']is None and j['duringBreak']['stopQueued'] and j['duringBreak']['kind3Count']==1 and j['selfEffectPostDrains']==1
assert j['channelFlag']==1 and j['liveBeams']==1 and j['rCooldown']==0 and not j['player']['root']['stopped']
assert k['shield']==850 and k['selfEffect']['remainingActionMs']==0 and k['selfEffect']['kind3Count']==1
assert l['selfEffect']is None and l['shield']==0 and l['selfEffectPostDrains']==1 and l['slot']['remainingMs']==25000
logs=json.loads((D/'browser-logs.json').read_bytes());assert logs['logs']==[]
reload=json.loads((D/'browser-reload-error.json').read_bytes());assert len(reload)==1 and 'Failed to fetch' in reload[0]['message'] and reload[0]['timestamp']<logs['start']
sources=['tests/browser-angela-self-effect.test.mjs','tests/browser-angela-r-gameplay.test.mjs','tests/native-angela-self-effect-integration.test.mjs','tests/native-angela-r-integration.test.mjs',
 'tests/helpers/angela-self-effect-stage.mjs','tools/interaction/angela-self-effect-scene.ts','tools/interaction/angela-self-effect-scene.html','tools/interaction/build-angela-self-effect-scene.mjs','docs/native-angela-self-effect-gameplay.md']
doc=dict(schemaVersion=1,checkpoint='Actual Game self142310 entry, prepared rank/AP shield, own kind3 and queued depletion cleanup',
 generator=receipt(Path(__file__).resolve()),integration=receipt(path),previousSourceCheckpoint=receipt(ROOT/'docs/native-angela-r-self-effect-source-validation.json'),
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,
 sources=[receipt(ROOT/n)for n in sources],evidence=[receipt(p)for p in sorted(D.iterdir())],
 findings=['First positive root self-hit births one immediate child update; no acceptance/zero-Action shield or generic immunity proxy.',
  'Rank/AP baseline uses the staged signed32 source helper with explicit neutral modifier and installation policy.',
  'Partial/equal/overshoot shield handling and pre/post cleanup preserve independent root/beam/CD and unrelated generic status.',
  'Tracked incoming control requests use source row CONTROL2/mask gate; existing controls and damage remain independent.',
  'Twelve prepared Chrome receipts and screenshots reproduce Action/Actor boundaries and a visible continuing beam after shield cleanup.',
  'One asset reload failed and is retained. Restarted local server and healthy document retry completed; no warning/error in the scoped healthy retry log.'],
 limits=p['limits']+['Browser scene disables AI and regeneration and uses manual phase/control/damage inputs. It is not a native cast or full battle replay.',
  'Internal unported child families are not all routed through one universal Buff-admission layer. The selected ingress list is recorded in the gameplay document.'])
out=ROOT/'docs/native-angela-self-effect-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
