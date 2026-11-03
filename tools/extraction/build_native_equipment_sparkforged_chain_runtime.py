#!/usr/bin/env python3
"""Original prepared callback, cleanup, counter reset and candidate selection.

Independent bounded fixtures; no native device/process operations or full
attack-to-bounce composition is claimed.
"""
from pathlib import Path
import hashlib
import json

from native_sparkforged_oneshot_fixtures import run_manager_fixtures, run_cleanup_fixtures
from native_sparkforged_bounce_motion_fixtures import run_fixtures as motion_fixtures
from native_sparkforged_bounce_target_fixtures import run_fixtures as target_fixtures

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def build():
    manager, cleanup = run_manager_fixtures(), run_cleanup_fixtures()
    counters, targets = motion_fixtures(), target_fixtures()
    identities = []
    for section in [manager, cleanup, counters, targets]:
        image = section.pop('nativeImage')
        identities.append({key: image[key] for key in ['sourceSha256', 'derivedSha256']})
    assert all(image == identities[0] for image in identities)
    dependencies = []
    for name in ['sparkforged-program.json', 'sparkforged-chain-lifecycle.json', 'sparkforged-bounce-event.json']:
        path = ROOT / 'public/reference/native-equipment' / name
        dependencies.append(dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes())))
    return dict(schemaVersion=1, nativeImage=identities[0],
                authority='Original host ARM64 callback construction/invocation, completed pool-return stale-handle suppression, poisoned counter reset, admitted arrival count and whole candidate selector. Provider/allocator/scheduling boundaries remain explicit.',
                dependencies=dependencies, manager=manager, cleanup=cleanup, counters=counters, targets=targets,
                fixtureContract=dict(targetCalls=0, jointAttackToBounce=False, actualMovement=False,
                                     sourceCandidateEnumeration=False, observedLiveManagerPopulation=False),
                limits=['Source method7 materializes a type33 manager record through original registration/clone/invoke; this is conditional composition, not a live populated-manager observation.',
                        'Completed pool return invalidates an old Buff handle without deleting its retained listener unit; Stop request→completion timing and pre-recycle reentrancy remain separate.',
                        'Standard pooled reset sets counter0. Admitted ordinary arrival increments through1/2/3; movement/reach/exemptions and initial actor pose remain upstream admissions.',
                        'Candidate selection uses supplied scene-list order, generation-valid handles and admitted source/controller/camp/filter state. It does not reproduce native scene enumeration.',
                        'No complete native attack→mark→nested births→bounce travel→accepted victim damage trace or browser bounce implementation is claimed.'])


if __name__ == '__main__':
    proof = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-chain-runtime.json'
    encoded = (json.dumps(proof, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), managerFixtures=len(proof['manager']['fixtures']),
                          cleanupFixtures=len(proof['cleanup']['fixtures']), arrivalCountFixtures=len(proof['counters']['arrivalCountFixtures']),
                          candidateFixtures=len(proof['targets']['fixtures']), searchCenterFixtures=len(proof['targets']['searchCenterFixtures']), written=int(written))))
