#!/usr/bin/env python3
"""Original prepared Sparkforged source roles, birth pose, time and motion."""
from pathlib import Path
import hashlib
import json

from native_sparkforged_bounce_birth_fixtures import run_fixtures as birth_fixtures
from native_sparkforged_bounce_step_fixtures import run_fixtures as step_fixtures
from native_sparkforged_category_fixtures import run_fixtures as category_fixtures
from native_sparkforged_bounce_tail_fixtures import run_fixtures as tail_fixtures

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def build():
    birth, step, category, tail = birth_fixtures(), step_fixtures(), category_fixtures(), tail_fixtures()
    images = [section.pop('nativeImage') for section in [birth, step, category, tail]]
    identity = {key: images[0][key] for key in ['sourceSha256', 'derivedSha256']}
    assert all(all(image[key] == value for key, value in identity.items()) for image in images)
    dependencies = []
    for name in ['sparkforged-program.json', 'sparkforged-bounce-event.json', 'sparkforged-chain-runtime.json']:
        path = ROOT / 'public/reference/native-equipment' / name
        dependencies.append(dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes())))
    return dict(schemaVersion=1, nativeImage=identity, dependencies=dependencies,
                authority='Original ordinary SpawnObject pose, bounded source/target role copies, whole selected Bounce movement kernel and actual event-relative runner D0 fragment. No target calls.',
                birth=birth, step=step, childCategory=category, tail=tail,
                fixtureContract=dict(targetCalls=0, jointAttackToBounce=False,
                                     actualActorAllocation=False, actualPositionReceiver=False, actualDamage=False),
                limits=['Standard direct BuffContext source/request-target roles and original ordinary SpawnObject flags are explicit admissions.',
                        'Birth fixtures request actor0 physical pose. Authored _TargetPos alone does not select target-position birth.',
                        'Movement receives an actual event-relative timestamp; travel uses wrapped signed32 delta×speed/1000, horizontal inclusive reach, and full3D integer normalization.',
                        'Position getter/setter, optional height query, history storage and arrival receiver remain explicit endpoints; no full terrain/actor-installation/accepted-damage parity.',
                        'Negative/wrapped controls authenticate source arithmetic; the ordinary browser subset must enforce bounded nonnegative event time.'])


if __name__ == '__main__':
    proof = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-bounce-flight.json'
    encoded = (json.dumps(proof, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), written=int(written))))
