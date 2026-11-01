"""Bind actual Game beam/auxiliary integration as an explicit frozen successor."""
from pathlib import Path
import gzip, hashlib, json
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/angela-self-effect-integration.json'
digest='bc5e5073638e813ac4a1253407aa0404828c58f78fd22c5ce40b13228d87b6e8'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest
old=json.loads(raw);old_game=next(r for r in old['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-angela-beam-1101.ts.gz'
assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==old_game['sha256']
unchanged=[r for r in old['implementation']if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
dependencies=[dict(path=previous,sha256=digest)]+[bind(*r)for r in [
 ('scheduler','public/reference/native-combat/angela-r-hit-scheduler.json'),
 ('auxiliaryStartup','public/reference/native-combat/angela-auxiliary-startup.json'),
 ('auxiliaryMark','public/reference/native-combat/angela-auxiliary-mark.json'),
 ('categories','public/reference/native-combat/angela-s23-eligibility.json'),
 ('markClock','src/native-angela-passive.ts')]]
current=bind('game','src/game.ts');assert current['sha256']!=old_game['sha256']
doc=dict(schemaVersion=1,scope='Actual Game integer Angela R track28/29 and deferred auxiliary142101 integration; prepared browser composition, not whole native runtime parity.',
 dependencies=dependencies,implementation=[current,bind('query','src/browser-angela-beam-query.ts'),bind('profile','src/browser-angela-beam-query-profile.ts')],
 previousSelfEffectImplementationUnchanged=unchanged,
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=old_game['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**bind('game',snapshot),decompressedSha256=old_game['sha256']),unchangedHud=bind('main','src/main.ts'),
 generator=bind('generator','tools/reference/build_angela_beam_integration.py'),
 policies=dict(clock='Both components consume current integer root Action time, not area floating seconds. Inclusive3300 query remains; strict crossing has no final query. Root stop removes beam while accepted independent children remain.',
 history='Independent per-track raw unsigned Game actor ID histories; no life suffix. Source owner life is separately checked. Unbounded current Game enemy enumeration, selected clear component flags and successful ordinary effect dispatch.',
 categories='Ordinary tower/crystal excluded on both tracks; monsters excluded only on29. Configured spheres use original Box24 helper; unconfigured targets retain explicit legacy proxy geometry.',
 auxiliary='Unchanged142101 row, effective max0, layer1, no additive-max or duration modifiers, D73false. Multiple fresh children coexist. Fixed old-child snapshot before current beam producers defers entry until a later positive Action pass. Row duration0 preserves3000 authored Action; strict crossing enters then leaves even on fresh skip.',
 mark='Candidate-owned14201 keyed separately by originating raw actor ID. Enter adds once, no HURT/TRIGGERMARK, no damaging14200 increment. Existing shared mark helper supplies cap10, refresh and inclusive3000 Actor expiry. Child Leave does not clear mark.',
 ordering='Selected Game old auxiliary children then current beam tracks28/29 in candidate array order. Paired Game frame uses existing Actor-before-Action scheduling; independent phase calls remain available for validation.',
 ownerLoss='Explicit Game policy drops children with dead, missing or changed-life source/target. Hero respawn clears auxiliary marks. Raw query history still has no generation suffix.',
 steering='Existing browser steering calibration retained; no unsupported45degrees/second conversion inferred.'),
 limits=['Current native collision providers, actor flags, enumeration order, dispatch failures, mutable observers and global manager membership remain unobserved admissions.',
 'No whole query-to-mark native runtime execution is claimed. This composes retained bounded source contracts with explicit Game phase and owner-loss policies.',
 'Damage142300 and damaging passive14200 still use existing immediate Game receiver adapter; complete native damage/child scheduling and movement142901 remain separate.',
 'Auxiliary S1 and S2 producers are not connected by this R-only checkpoint. Visual/audio effects and native angular conversion remain unfinished.',
 'Original proofs, source generators, stage helper literals and chain verifier remain frozen. This successor preserves their exact historical Game source.'])
out=ROOT/'public/reference/native-combat/angela-beam-integration.json'
content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen integration; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
