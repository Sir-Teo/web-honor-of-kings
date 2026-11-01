"""Retain staged beam source/helper checks without changing Game claims."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-beam-source-1031';sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(p):return dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))
digests={
 'angela-r-hit-scheduler':'3f629a26ef0990fe781e97c724c1514595b70dd4878187f24f57d0b862f51b34',
 'angela-s3-rotation':'a138d6173cbbc552c6da49e79e44b9788bb24110dc750d73494a8fc3330a7ff0',
 'angela-passive-movement-lifecycle':'577db46445008c6b0cd595f3e9b2aedb80a75fb7108e92be5045716b4915b354',
 'angela-auxiliary-startup':'b7cef5baa14b24ef1f0340f7af51644d08702538cf367989f8cbd3667919d2cb'}
proofs=[];parsed={}
for name,digest in digests.items():
 path=ROOT/'public/reference/native-combat'/(name+'.json');assert sha(path.read_bytes())==digest
 p=json.loads(path.read_bytes());parsed[name]=p;proofs.append(receipt(path))
 assert sha((ROOT/p['generator']['path']).read_bytes())==p['generator']['sha256']
 for build in ['dist','dist-pages']:assert sha((ROOT/build/'reference/native-combat'/(name+'.json')).read_bytes())==digest
scheduler=parsed['angela-r-hit-scheduler'];assert [len(scheduler[k])for k in ['cadenceFixtures','targetFixtures','candidateFixtures','totalFixtures']]==[6,7,8,5]
assert scheduler['constructorDefaults']['0x180']==-1 and scheduler['constructorDefaults']['0x148']==30
assert len(parsed['angela-s3-rotation']['fixtures'])==29 and len(parsed['angela-s3-rotation']['commandFixtures'])==16
assert len(parsed['angela-passive-movement-lifecycle']['admissionFixtures'])==8
assert len(parsed['angela-auxiliary-startup']['admissionFixtures'])==8 and len(parsed['angela-auxiliary-startup']['startupFixtures'])==8
oldPath=ROOT/'public/reference/native-combat/angela-self-effect-integration.json';assert sha(oldPath.read_bytes())=='bc5e5073638e813ac4a1253407aa0404828c58f78fd22c5ce40b13228d87b6e8'
old=json.loads(oldPath.read_bytes())
for r in old['implementation']+old['previousRImplementationUnchanged']+[old['unchangedHud']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert sha((ROOT/'tests/helpers/integration-chain.mjs').read_bytes())=='561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1'
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2709,'pass':2709,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']
previous=json.loads((ROOT/'docs/verification/angela-self-effect-1031/pages-verifier.json').read_bytes());assert pages['entry']==previous['entry']
for name,digest in zip(['scheduler-generator.log','rotation-generator.log','movement-generator.log','auxiliary-generator.log'],digests.values()):assert digest in (D/name).read_text()
sources=['src/browser-angela-beam-query.ts','src/browser-angela-beam-query-profile.ts','tools/reference/build_angela_beam_query_profile.py',
 'tests/browser-angela-beam-query.test.mjs','tests/native-angela-r-hit-scheduler.test.mjs','tests/native-angela-s3-rotation.test.mjs',
 'tests/native-angela-passive-movement-lifecycle.test.mjs','tests/native-angela-auxiliary-startup.test.mjs','docs/native-angela-beam-source.md']
doc=dict(schemaVersion=1,checkpoint='Staged integer R hit components and source auxiliary/rotation/movement lifecycle boundaries',generator=receipt(Path(__file__).resolve()),
 proofs=proofs,previousGameplayCheckpoint=receipt(ROOT/'docs/native-angela-self-effect-validation.json'),unchangedImplementation=old['implementation']+[old['unchangedHud']],
 sources=[receipt(ROOT/n)for n in sources],evidence=[receipt(p)for p in sorted(D.iterdir())],tests=dict(command='npm test',counts=counts),
 builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,
 findings=['Staged integer pair matches all six original whole-component cadence schedules, independent eligibility/history, exact end and same-clock backlog/target rejection.',
  'R omitted candidate/per-target/total accepted caps are-1. Original worker dispatches65 candidates; no other-skill32 cap is imported.',
  'Auxiliary142101 effective maximum0 admits coexisting fresh children; row duration0 preserves the3000ms authored Action. Mark entry is separate from query and Actor TTL.',
  'Movement142901 uses own-layer capped replacement and saved contribution undo, with strict-past3000 Action expiry.',
  'Rotation command/delta/counter routes are retained without inventing the unresolved angle conversion or trig quantization.'],
 limits=['Game remains unchanged; its floating beam loop, omitted auxiliary runtime path, existing speed/steering policies and full integration still require follow-through.',
  'Staged query caller must separately admit source/target handles, category/collision, effect success and child scheduling. No whole native cast/hit count follows from query cadence.',
  'Auxiliary admission assumes unchanged row and zero additive-max/duration overrides, D73false and nonmutating boundary callbacks. No whole query-to-mark-map joint execution is claimed.',
  'Rotation conversion initialization and integer trig quantization remain unresolved; source45 is not an admitted degrees/s conversion.',
  'Final native movement-stat aggregation, arbitrary property hooks, mutable observers and whole cross-family/owner-loss scheduling remain qualified.',
  'All source execution is offline host ARM64 emulation; no native VM/process launch, target calls or new UI evidence.'])
out=ROOT/'docs/native-angela-beam-source-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen source checkpoint; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
