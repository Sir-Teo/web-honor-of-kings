"""Bind the staged R effect source checkpoint without changing Game claims."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-r-self-effect-source-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
proofs={
 'angela-r-self-effect-startup':'02dca8a0a7d1105a0c2e09c8d82e3f38c694d6e35ac720e6d5964b7a6e0ab064',
 'angela-s3-shield-amount':'4b6639879d43573506ce1eb475bd401f8f8a5881fc8453bdf597510796d39886',
 'angela-s3-shield-depletion':'9db5c237f0ee4f336cfcf45f81221da7bd5e38f9666409602b3b5ef8063edf8f',
 'superarmor-control':'9a8d00cd71d33f4b483df443b2bbd5e3c0cd82b3654169a4aa473ae5b26f45ca',
 'event493-source-observers':'80bd31a9f7d1ca8d7b966da8e41e4886adeead7c0497aff3769779740e372c85'}
parsed={};bindings=[]
for name,digest in proofs.items():
 path=ROOT/'public/reference/native-combat'/(name+'.json');assert sha(path.read_bytes())==digest
 for build in ['dist','dist-pages']:assert sha((ROOT/build/'reference/native-combat'/(name+'.json')).read_bytes())==digest
 p=json.loads(path.read_bytes());parsed[name]=p;bindings.append(receipt(path))
 assert sha((ROOT/p['generator']['path']).read_bytes())==p['generator']['sha256']
 for code in p['code']:
  b=bytes.fromhex(code['bytesHex']);assert sha(b)==code['sha256']
assert len(parsed['angela-r-self-effect-startup']['fixtures'])==12
assert len(parsed['angela-s3-shield-amount']['fixtures'])==13
assert len(parsed['angela-s3-shield-depletion']['fixtures'])==4 and len(parsed['angela-s3-shield-depletion']['exhaustionFixtures'])==6
control=parsed['superarmor-control'];assert len(control['fixtures'])==204 and len(control['sourceRows'])==19
assert all('fixture' in r for r in control['sourceRows']) and control['emulation']['fixtureCount']==223
assert len(parsed['event493-source-observers']['producerFixtures'])==4 and len(parsed['event493-source-observers']['observerFixtures'])==16
oldPath=ROOT/'public/reference/native-combat/angela-r-integration.json'
assert sha(oldPath.read_bytes())=='0bee441c111e46fbd9191778cb728c3ae75c77c53841bbafc7da433afda38f30'
old=json.loads(oldPath.read_bytes())
for r in old['implementation']+[old['unchangedHud']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert sha((ROOT/'tests/helpers/integration-chain.mjs').read_bytes())=='561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1'
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2673,'pass':2673,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']
previous=json.loads((ROOT/'docs/verification/angela-r-1031/pages-verifier.json').read_bytes())
assert pages['entry']==previous['entry'],'Staged helpers must not silently change the Game entry'
generatorLogs=['startup-generator.log','amount-generator.log','depletion-generator.log','control-generator.log','observers-generator.log']
for name,digest in zip(generatorLogs,proofs.values()):assert digest in (D/name).read_text()
sources=['src/native-angela-r-self-effect-startup.ts','src/native-angela-r-shield-amount.ts','src/native-superarmor-control.ts','src/native-superarmor-control-profile.ts',
 'tests/native-angela-r-self-effect-startup.test.mjs','tests/native-angela-r-shield-amount.test.mjs','tests/native-angela-s3-shield-amount.test.mjs',
 'tests/native-angela-s3-shield-depletion.test.mjs','tests/native-superarmor-control.test.mjs','tests/native-event493-source-observers.test.mjs',
 'tools/extraction/native_superarmor_control_fixture.py','docs/native-angela-r-self-effect-source.md']
doc=dict(schemaVersion=1,checkpoint='Staged Angela R self-effect entry, amount, exhaustion/control and pre-execution observer contracts',
 generator=receipt(Path(__file__).resolve()),proofs=bindings,previousGameplayCheckpoint=receipt(ROOT/'docs/native-angela-r-validation.json'),
 unchangedImplementation=old['implementation']+[old['unchangedHud']],sources=[receipt(ROOT/n)for n in sources],evidence=[receipt(p)for p in sorted(D.iterdir())],
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,
 sourceExecution=dict(engine='Host Unicorn ARM64',targetCalls=0,fixtures=dict(entryCompositions=12,amount=13,exhaustionArithmetic=6,wholeStop=4,control=223,observerProducer=4,observerCallbacks=16)),
 findings=['All five new generators reproduce pinned source proofs; original integration/implementation bytes remain unchanged.',
  'Staged helper outputs match original machine fixtures, with explicit neutral amount admissions and strict provider domains.',
  'Shield exhaustion positively requests child Action stop; no preservation until3300 rule is inferred.',
  'CONTROL classification, mask and caster exemptions replace an unqualified class-name immunity inference.',
  'Event493 has positive mutable observer paths; current instance registration remains unresolved.'],
 limits=['This is a source/helper checkpoint. Game acceptance-time self-effect birth and380+15*soulLevel/control proxies are unchanged.',
  'Amount is not successful installation; live property defaults, modifier/layer arbitration and effective provider snapshots remain admitted inputs.',
  'No whole hurt-to-final-kind3-removal execution or whole-manager child birth/double-tick proof is claimed.',
  'No new live native cast/process/VM evidence. Mutable observers and complete input/owner-loss ordering remain unresolved.'])
out=ROOT/'docs/native-angela-r-self-effect-source-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen checkpoint; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
