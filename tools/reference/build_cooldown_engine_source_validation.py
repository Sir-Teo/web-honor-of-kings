"""Retain cooldown worker/producer research before Game wiring."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/cooldown-engine-source-1031';sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(p):return dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2586,'pass':2586,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']is True
previous=ROOT/'public/reference/native-combat/skill-cdr-integration.json';assert sha(previous.read_bytes())=='e6f6c639d290f2fe388e7c7af3979b785d29bd357a72145a36a28941bc902c41'
old=json.loads(previous.read_bytes());game=next(r for r in old['implementation']if r['role']=='game');assert sha((ROOT/game['path']).read_bytes())==game['sha256']
proofs=['hero-cooldown-trigger-phases','hero-cooldown-tick','skill-cd-cache','skill-cd-property-listeners','skill-slot-clock-order',
 'angela-r-cooldown-recovery','angela-r-charge-receiver','angela-r-recast-admission']
sources=['src/browser-hero-cooldowns.ts','src/native-hero-cooldown-tick.ts','src/native-skill-cd-cache.ts',
 'tests/browser-hero-cooldowns.test.mjs','tests/native-skill-cd-cache.test.mjs','tools/extraction/capture_native_event507_observers.py']
doc=dict(schemaVersion=1,checkpoint='Shared native cooldown state, ordinary producer/Actor order and bounded AngelaR investigation before Game wiring',
 generator=receipt(Path(__file__).resolve()),previousGameSeal=receipt(previous),normalGameUnchanged=game,
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],
 proofs=[receipt(ROOT/'public/reference/native-combat'/(n+'.json'))for n in proofs],
 stagedSources=[receipt(ROOT/p)for p in sources],evidence=[receipt(p)for p in sorted(D.iterdir())],
 findings=['Six ordinary Q/E roots request cooldown on their first positive eligible Action pass.',
  'Remaining3c,total40,cache44 andSlot35 are separate; owner rates use MULW before signed division.',
  'Original cache refresh changes44 only under nonmutating listeners; property19 equipment updates reach it synchronously.',
  'Whole Actor→SkillComponent→Slot execution ticksCD before ChangeSkillUnit; strict-negative expiry starts a fresh cooldown after that tick.',
  'Preferred14231 alone leaves base14230GetCD unchanged; later accepted execution can promote the preferred configuration.',
  'AngelaR stop-only, timed recovery and controller abort/recast requests must be joined; configured refresh-button notifications return before FSM transition.'],
 limits=['The new browser component is tested in isolation and not connected to the normal Game at this checkpoint.',
  'Game remains at the previous CDR implementation; existing remaining arrays and start policies are not newly certified.',
  'Dynamic event507 observers and complete AngelaR command/root/replacement/notification lifecycle remain under investigation.',
  'The passive507 collector was syntax/help checked only; no new device observation or empty507 list is claimed.',
  'Source fixtures remain explicitly prepared; native current slot observation, all notifications and whole skill parity are not claimed.'])
out=ROOT/'docs/native-cooldown-engine-source-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Cooldown source validation is frozen; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
