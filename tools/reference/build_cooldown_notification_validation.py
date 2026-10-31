"""Seal source-notification continuation while retaining the prior Game checkpoint."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2]
D=ROOT/'docs/verification/cooldown-notifications-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
log=(D/'tests.log').read_text()
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1)) for k in ['tests','pass','fail','skipped']}
assert counts['tests']>=2598 and counts['pass']==counts['tests'] and counts['fail']==counts['skipped']==0
assert all('✓ built' in (D/n).read_text() for n in ['build.log','pages.log'])
assert json.loads((D/'pages-verifier.json').read_bytes())['verified'] is True
prior=ROOT/'docs/native-cooldown-engine-source-validation.json'
previous=json.loads(prior.read_bytes());game=previous['normalGameUnchanged']
assert sha((ROOT/game['path']).read_bytes())==game['sha256']
names=['event507-forwarding','skill-timer-method-registry','skill-change-timer-consumer','managed-skill-change-timer-ui','angela-r-natural-stop']
proofs=[receipt(ROOT/'public/reference/native-combat'/(name+'.json')) for name in names]
doc=dict(schemaVersion=1,checkpoint='Guarded event507→message1219 registry→managed timer/HUD continuation before Game wiring',
 generator=receipt(Path(__file__).resolve()),previousCheckpoint=receipt(prior),normalGameUnchanged=game,
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],
 proofs=proofs,evidence=[receipt(p) for p in sorted(D.iterdir())],
 findings=['A guarded restored host169 frame428 capture retains one enabled507 main listener in each of two forwarding managers; the native callback filters the actor and queues message1219.',
 'Separate fresh MethodInfo/GOT capture and exact indexed initialization positively bind managed1219 to packet reader5da6c08. PID, used mappings and paired bytes are guarded; that collector does not inspect the native frame.',
 'Original flat reader and typed handler fixtures update linker timer fields and emit managed event54 through a declared dispatch endpoint.',
 'FightForm and SmoothUpdateCombo have initialized captured MethodInfos. Watch/Death retain encoded metadata references positively source-resolved to their declarations, rather than observed initialized callbacks.',
 'The traced presentation route updates combo display, a managed smooth timer and image fill. Existing positive UI timers can ignore partial packets; this is not a native Actor countdown.',
 'Observed delegate constructor target4f49c48 differs from original ELF relocation4f49b48; new proofs use the captured target.',
 'Original ordinary ActionUpdate requests natural stop strictly after3750, clamps track update to3750 and queues Stop. Stop-only track37 uses full duration temporarily; queue drain timing remains outside the bound.'],
 limits=['Queue delivery/timing, all dynamic observers and complete live AngelaR execution are outside these prepared source fixtures.',
 'Bounded presentation-body findings do not prove that every possible downstream callback is nonmutating.',
 'The staged browser cooldown engine remains unconnected at this source checkpoint. Production Q/E/R arrays and start policies remain at the prior Game seal.',
 'The isolated reference clone was restored for passive reads, then shut down without saving its state. Original AVD and frozen proofs remain unchanged.'])
out=ROOT/'docs/native-cooldown-notification-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
