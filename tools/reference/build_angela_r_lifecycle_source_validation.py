"""Seal the R source lifecycle and staged coordinator before Game wiring."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-r-lifecycle-source-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1)) for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2640,'pass':2640,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text() for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified'] is True
previous=ROOT/'public/reference/native-combat/hero-cooldown-integration.json'
assert sha(previous.read_bytes())=='a790c6ca9943031ddd9bd2c0d6afdfdb9905b30b80ec475f276ff0e94b9c6c6d'
game=next(r for r in json.loads(previous.read_bytes())['implementation'] if r['role']=='game')
assert sha((ROOT/game['path']).read_bytes())==game['sha256']
oldValidation=ROOT/'docs/native-hero-cooldown-validation.json'
assert pages['entry']==json.loads(oldValidation.read_bytes())['pages']['entry']
names=['skill-rank-cache-refresh','angela-r-abort-windows','angela-r-queued-stop','angela-r-context-stop','angela-r-stop-callback-flag','angela-s3-self-effect']
sources=['src/browser-angela-r-cooldown-lifecycle.ts','src/native-angela-r-lifecycle-profile.ts','tests/browser-angela-r-cooldown-lifecycle.test.mjs','tools/reference/build_angela_r_lifecycle_profile.py']
doc=dict(schemaVersion=1,checkpoint='Source-bound R stop queue, abort windows/context, separate self effect and staged cooldown coordinator',
 generator=receipt(Path(__file__).resolve()),previousGameSeal=receipt(previous),previousValidation=receipt(oldValidation),normalGameUnchanged=game,
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,
 proofs=[receipt(ROOT/'public/reference/native-combat'/(name+'.json')) for name in names],stagedSources=[receipt(ROOT/path) for path in sources],
 evidence=[receipt(p) for p in sorted(D.iterdir())],
 findings=['Native rank setter writes rawSlot10 then refreshes cache synchronously.180 original setter/cache/GetCD fixtures preserve remaining,total,ready under declared nonmutating endpoints.',
  'Original whole Forbid helper and actual Slot predicate close reason3 abort-mask selection. Exact500 retains initial restriction; the later event enters past500 and remains through3300.',
  'Original ActionManager drains stops both before and after active updates; a natural crossing executes stop-only track37 in the same post-action drain.11 original composed manager fixtures retain reason1 suppression.',
  'Same-slot reason3 reaches Skill/ActionStop as forcedfalse/reason0, then reaches the replacement recovery guard as original3 after the old Action handle clears.',
  'Fresh ordinary U1 optional stop callback6c isfalse from ctor/reset and454 inline property discriminators; it is not inferred solely from headerflags0.',
  'Independent self combine142310 has3300 duration and a rescaled self Action containing shield-function27 and SuperArmor tracks. Root cancellation alone does not prove their removal.',
  'Staged coordinator composes all11 manager fixtures and all9 Slot clock-order fixtures with shared CD state, current-cache use and explicit later execution boundary.'],
 limits=['Game remains at de5d9c0: Q/E and integer CD state are integrated; AngelaR still uses its previous immediate browser start until the staged coordinator is wired.',
  'Action-end/notification mutation, native live caster/controller state, alternate skins/rates, source input replay and complete U11 execution remain separate. The staged same-slot route assumes current base14230; actual UI routing and possible promotion before that route still need positive caller proof.',
  'Shield final amount/modifiers, depletion/control-immunity semantics and complete cancellation/death cleanup remain unresolved; source literals are not substituted for final native output.',
  'The coordinator owns root/replacement/CD requests only and does not synthesize beam or self-effect removal. Native/managed runtime was not launched or invoked for this checkpoint.',
  'Prepared source/helper fixtures and green builds do not establish whole AngelaR or whole-game parity. The active development goal remains open.'])
out=ROOT/'docs/native-angela-r-lifecycle-source-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; create a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
