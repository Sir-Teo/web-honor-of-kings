#!/usr/bin/env python3
"""Retained Sparkforged visual requests, assets and prepared source consumers."""
from pathlib import Path
import hashlib
import json

from native_sparkforged_beam_fixtures import run_fixtures as beam_fixtures
from native_sparkforged_visual_role_fixtures import run_fixtures as role_fixtures
from native_sparkforged_sprite_fixtures import run_fixtures as sprite_fixtures
from native_sparkforged_visual_assets import read_assets
from native_sparkforged_line_fixtures import run_fixtures as line_fixtures

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def build():
    beam = beam_fixtures()
    roles = role_fixtures()
    assert beam['nativeImage']['derivedSha256'] == roles['nativeImage']['derivedSha256']
    assets = read_assets()
    sprite = sprite_fixtures()
    line = line_fixtures()
    program_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
    program = json.loads(program_path.read_bytes())
    child = next(p for p in program['programs'] if p['logicalPath'].endswith('/1135E3'))
    assert beam['selectedSource']['key'] == child['key'] == assets['program']['e3']['key']
    assert beam['selectedSource']['sha256'] == child['sha256'] == assets['program']['e3']['sha256']
    assert beam['selectedSource']['track']['events'][0]['durationMs'] == 500
    dependencies = []
    for name in ['sparkforged-program.json', 'sparkforged-bounce-event.json', 'sparkforged-bounce-flight.json']:
        path = ROOT / 'public/reference/native-equipment' / name
        dependencies.append(dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes())))
    return dict(
        schemaVersion=1, sourceVersion='12.1.1.6', targetCalls=0,
        authority='Retained original program/registry/PPtr assets and offline original GameCore, IL2CPP and Unity consumers. Prepared endpoints are explicit; no rendered native instance.',
        dependencies=dependencies, beam=beam, actorRoles=roles, assets=assets, sprite=sprite, line=line,
        fixtureContract=dict(wholeTargetExecutionCloneWorker=True, nativeAllocation=False, ordinaryExecutionClone=True,
                             actorArrayFragmentOnly=True, actualBeamPhaseBodies=True,
                             nativePresentationService=False, actualEngineCamera=False,
                             actualParticleSimulation=False, runtimeVisualIntegration=False),
        limits=['The ordinary target-child clone preserves the supplied original source actor and replaces the old target with the request recipient. Full Buff activation/accepted damage remains separate.',
                'MoveBeam factory/registration/Enter/Leave request controls do not execute the presentation service or prove live resource/beam acceptance.',
                'Retained LOD3/LOD4 assets and script identities are authenticated; active LOD, resource pooling/attachment and display clocks remain explicit inputs.',
                'Prepared original line geometry and atlas UV consumers have their own bounded matrix/gradient/timer contracts; they do not establish a complete source visual timeline.',
                'The separate impact particle simulation, PlayMaterialEffectDuration, audio, current native display comparison and physical-phone/GPU behavior remain open.'])


if __name__ == '__main__':
    proof = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-visual.json'
    encoded = (json.dumps(proof, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), written=int(written))))
