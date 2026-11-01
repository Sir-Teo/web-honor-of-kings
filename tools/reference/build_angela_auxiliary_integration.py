"""Seal cross-skill142101 integration and independent S2 query pair."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/angela-movement-integration.json';digest='f8a5b93d419e2eb5b2ed9c5b2ce21a7fa9e3cbefc8a8cd3a5294d017f6397f65'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest;old=json.loads(raw);oldGame=next(r for r in old['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-angela-auxiliary-1101.ts.gz';assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==oldGame['sha256']
unchanged=[r for r in old['implementation']if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
text=(ROOT/'src/browser-angela-auxiliary-profile.ts').read_text();source=json.JSONDecoder().raw_decode(text.split('export const BROWSER_ANGELA_AUXILIARY_SOURCE = ',1)[1])[0]
deps=[dict(path=previous,sha256=digest)]+source['dependencies']+[bind('ordinaryCategories','src/native-angela-s2-pool-role-gates.ts'),bind('sourceProjectileInputs','src/native-angela-projectile-profile.ts'),bind('sourceProjectile','src/native-angela-projectile.ts'),bind('sourcePoolClock','src/native-angela-s2-collision.ts'),bind('configuredJungleCategory','src/native-jungle-hou-yi-16930-eligibility.ts')]
for r in deps:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
current=bind('game','src/game.ts');assert current['sha256']!=oldGame['sha256']
doc=dict(schemaVersion=1,scope='Game S1 secondary142101, independent S2 tracks17/18, shared deferred auxiliary children and ordinary lane/jungle auxiliary filtering; prepared source composition, not full native dispatch/RNG/phase parity.',
 dependencies=deps,implementation=[current]+[bind(*r)for r in [('poolPair','src/browser-angela-pool-query.ts'),('mode0','src/native-angela-mode0-selection.ts'),('profile','src/browser-angela-auxiliary-profile.ts'),('profileGenerator','tools/reference/build_angela_auxiliary_profile.py')]],
 previousMovementImplementationUnchanged=unchanged,supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=oldGame['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**bind('game',snapshot),decompressedSha256=oldGame['sha256']),unchangedHud=bind('main','src/main.ts'),generator=bind('generator','tools/reference/build_angela_auxiliary_integration.py'),
 policies=dict(s1='Source hero-oriented accepted component carries142100 then142101. Current ordinary Game roles keep native Monster1 lane/jungle on the nonhero component. Native-motion path uses source mode0 budget1/32 over the chosen Game vector before its accepted-history check. Legacy unconfigured fireProjectile seam retains its declared role/order proxy.',
 s2='Two independent Duration components own first flags,500ms accumulator/previous time and raw unsigned actor-ID histories. Source per-target interval30 rejects equality; per-target/total count limits are-1. Each component selects at most32 records from its own supplied vector. No HP-derived acceptance or refill after a rejected selected record.',
 sourceGate='Game installs no225416 producer and explicitly supplies source absence. Pair supports permanent StopTrack18 under prepared positive source15 aggregate predicate; candidate14200/14201 marks never supply this source buff gate.',
 selection='Original mode0 all-copy when count<=budget; otherwise supplied range sample chooses consecutive wrapping indices. Game Math.random supplies a browser range sample separately per component. Native RNG state and complete upstream vector construction/filter placement remain unobserved.',
 categories='Normal organ excluded. Ordinary Hero0 auxiliary passes. Configured lane source subtype1 and jungle subtype1/2/3 use selected unchanged static provider and ActorRoot+50=nonzero cfgId, so auxiliary rejects both. This fixes prior R browser-kind monster-only filtering. Unknown browser nonhero roles retain an explicit rejection proxy; native zero-config and special/CALL branches are not silently admitted.',
 startup='Fresh S2 start-zero Duration waits for positive local time. Pool movement precedes both component visits. Exact3000 stays eligible; strict crossing stops before a final query. Existing S2 local activation/motion source profile and current Game pool owner-life policy remain selected.',
 children='Shared old auxiliary snapshot now advances at the start of the projectile Action pass before all S1/S2/R producers. Fresh D73false children created by S1 cannot enter in that pass areas. Accepted contexts coexist and later add14201 once, independently of HP, damaging14200, repeat attenuation and142901 movement. Area removal does not cancel accepted children; explicit dead/changed-life cleanup remains.',
 receivers='Existing immediate Game S1/S2 active/passive damage and provisional S2 slow adapter remain. Main hurt death reentrancy, accepted dispatch failure and complete native child/controller/visual/audio scheduling are not closed by this query/auxiliary integration.'),
 limits=['Original selector fixtures execute whole source mode dispatcher/selection bodies with prepared vectors/RNG return and append-recording endpoints, not a complete native battle worker.',
 'Game candidate vectors use current enemy enumeration, ordinary category and configured-sphere/proxy geometry. Native broadphase order, upstream rejection placement, target state/hooks and callbacks remain separate.',
 'Browser random samples are not native RNG observations. Counts beyond ordinary uint16 and alternate selection modes/overrides remain outside these helpers.',
 'Source225416 lifetime and aggregate nonordinary branches are not implemented. Source absence is explicit in Game; the staged pair does not fabricate a native observation.',
 'Ordinary category helper requires actual unchanged static provider and nonzero ActorRoot+50. Game selects configured row identity; no arbitrary native actor-field read, zero-config, subtype6/7 or CALL equivalence is claimed.',
 'Shared Action snapshot and direct receiver order are browser composition policies. No whole query-to-child-to-mark native runtime observation, complete HP pipeline or effect/audio parity is asserted.',
 'All preceding seals, original generators, helper literals and chain verifier remain unchanged. Exact historical Game bytes preserve original generator replay.'])
out=ROOT/'public/reference/native-combat/angela-auxiliary-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen integration; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
