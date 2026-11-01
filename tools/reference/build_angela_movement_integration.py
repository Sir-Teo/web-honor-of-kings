"""Seal actual Game142901 own movement lifecycle without rewriting old proofs."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/angela-beam-integration.json';digest='2c7b4f2ea69fc29086833d12d90a913f6790a69f89a05a5943925754cd6f8f65'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest;old=json.loads(raw)
oldGame=next(r for r in old['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-angela-movement-1101.ts.gz';assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==oldGame['sha256']
unchanged=[r for r in old['implementation']if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
text=(ROOT/'src/browser-angela-movement-profile.ts').read_text();source=json.JSONDecoder().raw_decode(text.split('export const BROWSER_ANGELA_MOVEMENT_SOURCE = ',1)[1])[0]
deps=[dict(path=previous,sha256=digest)]+source['dependencies']+[bind('movementProperty','src/native-boot-movement.ts'),bind('movementKernel','src/native-movement.ts')]
for r in deps:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
current=bind('game','src/game.ts');assert current['sha256']!=oldGame['sha256']
doc=dict(schemaVersion=1,scope='Actual Game prepared Angela142901 own-stack replacement, independent Action lifetime and additive movement integration; not full native current-property/passive scheduling parity.',
 dependencies=deps,implementation=[current,bind('movement','src/browser-angela-movement.ts'),bind('profile','src/browser-angela-movement-profile.ts'),bind('profileGenerator','tools/reference/build_angela_movement_profile.py')],
 previousBeamImplementationUnchanged=unchanged,
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=oldGame['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**bind('game',snapshot),decompressedSha256=oldGame['sha256']),unchangedHud=bind('main','src/main.ts'),generator=bind('generator','tools/reference/build_angela_movement_integration.py'),
 policies=dict(producer='Existing Game successful damaging14200/P1E2 adapter now requests separate fresh caster-self142901. Own layer is independent of all target marks and auxiliary14201. S1 projectile/S2 pool/S3 beam paths supply full current integer frame delta.',
 admission='Unchanged row/rule4/max10, fresh clear-context self actor mapping, explicit224zero and own BuffContext layer provider. Successful prior Game passive dispatch is selected input; zero additive max/duration overrides and no other context writers.',
 replacement='Eligible own old context is synchronously stopped at depth0, then new layer min(old+1,10) installs, including cap10 replacement. Unentered eligible context still contributes its own layer to next admission. Expired/changed-life contexts restart at1.',
 clock='Independent unit-rate3000 Action. Immediate fresh child receives one full current frame, not originating overshoot; zero waits for positive Duration entry. Existing movement effects advance once at start of Game projectile Action pass before this pass producers. Equality3000 remains active; strict crossing enters/clamps then leaves. Actor mark ticks and paused default Game delivery do not age it.',
 contribution='One positive200 basis points per own layer at entry, saved per instance. Own Leave subtracts exactly saved114 once, preserving other contributions. Prepared property15 byte94true shares additive percent64 with equipment/Arthur/Afterglow/jungle effects after base+selected boots flat and before ordinary integer percentage/floor. No separate final flame multiplier remains.',
 ownerLoss='Explicit Game dead/missing-generation policy stops and deletes old-life source effect on next Action visit; current movement read rejects changed-life contribution. Respawn clears map. Universal native death/persistence/removal reentrancy remains separate.',
 damage='Existing damage/passive amount, direct adapter order and receiver admission remain unchanged; full native P1E2/142900 delayed child and death-reentrant scheduling are not established by this movement checkpoint.'),
 limits=['Selected ordinary source initialization establishes additive byte94true, not every current native Property15 object or alternate compound-mode installation.',
 'Final native movement getters can include unmodeled overrides, caps, extra accumulators and hooks. This integrates the effect into the existing explicitly qualified ordinary Game property subset.',
 'No new live native142901 activation or whole passive-to-property differential capture was obtained. Original-code source fixtures and browser regression/runtime checks have distinct scopes.',
 'Successful source-role/context creation, no additive-max/duration/parameter modifiers, independent Action rate, depth0/no-veto/no-reentrant Leave and Game cross-family order are explicit admissions.',
 'Existing generic slow remains a separate browser multiplier. Source-based percentage slows combine in percent64 before that proxy and controller movement restrictions.',
 'All previous proofs, source generators, stage helper literals and chain verifier remain unchanged; the explicit successor retains exact historical Game bytes.'])
out=ROOT/'public/reference/native-combat/angela-movement-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen integration; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
