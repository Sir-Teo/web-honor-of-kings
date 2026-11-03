#!/usr/bin/env python3
"""Retained concrete BounceBulletDuration factory and offline phase guards."""
from pathlib import Path
import hashlib
import json

from native_sparkforged_bounce_event_fixtures import run_fixtures

ROOT = Path(__file__).resolve().parents[2]


if __name__ == '__main__':
    proof = run_fixtures()
    proof.update(schemaVersion=1,
                 authority='Retained exact factory/vtable/worker bytes and original host ARM64 setup/Enter/Process with explicit role/movement/base endpoints. No target calls.',
                 fixtureContract=dict(targetCalls=0, wholeSetupEnterProcess=True, wholeTargetWorker78=True, wholeArrivalDispatcher=True,
                                      initialRoleBindingExecuted=False, movementExecuted=False, targetSelectionExecuted=False))
    output = ROOT / 'public/reference/native-equipment/sparkforged-bounce-event.json'
    encoded = (json.dumps(proof, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=hashlib.sha256(encoded).hexdigest(), processFixtures=len(proof['processFixtures']), written=int(written))))
