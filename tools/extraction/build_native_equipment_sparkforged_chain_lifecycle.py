#!/usr/bin/env python3
"""Sparkforged mark creation/expiry and one-shot listener lifecycle.

Bounded original ARM64 execution on the host; no device or target calls.
"""
from pathlib import Path
import hashlib
import json

from native_sparkforged_insertion_fixtures import run_fixtures as insertion_fixtures
from native_sparkforged_oneshot_fixtures import run_fixtures as oneshot_fixtures
from native_arthur_mark_startup_fixtures import startup_fixture, data

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def build():
    dependencies = []
    for name in ['sparkforged-program.json', 'sparkforged-bounce.json', 'doomsday-proc.json']:
        path = ROOT / 'public/reference/native-equipment' / name
        dependencies.append(dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes())))
    starts = [startup_fixture(flag, context, delta) for flag, context, delta in [
        (1, 0, 0), (1, 0, 66), (1, 1, 66), (0, 0, 66), (2, 0, 66)]]
    assert [len(case['initialUpdates']) for case in starts] == [1, 1, 1, 0, 0]
    return dict(schemaVersion=1,
                authority='Exact retained Sparkforged rows and original offline mark/one-shot workers; prepared allocation, admission, registration and request endpoints remain explicit.',
                dependencies=dependencies, insertion=insertion_fixtures(), oneShot=oneshot_fixtures(),
                markActionStartup=dict(fixtures=starts,
                    code=[dict(rva=hex(address), length=length, bytesHex=data(address, length).hex(),
                               sha256=sha(data(address, length))) for address, length in [
                                   (0x2eba728, 0x10), (0x2d2a350, 0x54), (0x36a6de4, 8)]],
                    contract='Mark row108==1 sets owner60 true. Common-start gate requests full supplied frame delta, including zero, when owner60 OR contextD72; explicit valid owner/root/frame/action prepared.',
                    endpoints=['Owner virtualB8 inert; Action.Update records requests without executing an AGE action.',
                               'Mark/action allocation, rate scaling, manager insertion and actual Tick eligibility excluded.'],
                    targetCalls=0),
                limits=['These independent fixtures do not constitute a joint attack→mark→P2→listener→bounce event trace.',
                        'Mark Action immediate-update request is not proof of a same-hit bounce: the supplied delta, Tick entry and listener iteration boundary also matter.',
                        'Native bounce movement, candidate enumeration, victim packets, actual registration allocation and stop/unregister order remain separate integration obligations.',
                        'Browser runtime continues to implement only flat Sparkforged root911359.'])


if __name__ == '__main__':
    proof = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-chain-lifecycle.json'
    encoded = (json.dumps(proof, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), written=int(written))))
