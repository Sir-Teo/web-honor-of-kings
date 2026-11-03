#!/usr/bin/env python3
"""Retain selected impact inputs and original offline native consumers."""
from pathlib import Path
import hashlib
import json
import math

from native_sparkforged_impact_assets import read_assets
from native_sparkforged_impact_geometry_fixtures import run_fixtures as geometry_fixtures
from native_sparkforged_impact_module_fixtures import run_fixtures as module_fixtures
from native_sparkforged_impact_placement_fixtures import run_fixtures as placement_fixtures

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def clean(value):
    if isinstance(value, float) and not math.isfinite(value):
        return 'NaN' if math.isnan(value) else 'Infinity' if value > 0 else '-Infinity'
    if isinstance(value, dict):
        return {key: clean(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [clean(item) for item in value]
    return value


def build():
    assets = read_assets()
    modules = module_fixtures()
    geometry = geometry_fixtures()
    placement = placement_fixtures()
    assert modules['nativeImage']['sha256'] == geometry['nativeImage']['sha256']
    assert len(geometry['fixtures']) == 21
    assert geometry['fixtures'][-1]['nativeRollWordsU32'] == [0, 0, 0, 0]
    index_path = ROOT / 'public/reference/native-projectiles/angela-s1-stretched-geometry.json'
    indices = json.loads(index_path.read_bytes())
    assert indices['unitySha256'] == modules['nativeImage']['sha256']
    assert indices['indexBuffer']['writerRva'] == '0x1a6b7f8'
    assert len(indices['indexBuffer']['selectedThreeQuadIndices']) == 18
    return clean(dict(
        schemaVersion=1, sourceVersion='12.1.1.6', targetCalls=0,
        authority='Recovered exact impact assets and original offline ARM64 FPCR0 typed module/geometry consumers, with explicit prepared providers.',
        assets=assets, modules=modules, geometry=geometry, placement=placement,
        indexBuffer=dict(dependency=dict(path=str(index_path.relative_to(ROOT)), sha256=sha(index_path.read_bytes())),
                         **indices['indexBuffer']),
        extractionHelpers={name: sha((ROOT / 'tools/extraction' / name).read_bytes()) for name in [
            'native_sparkforged_impact_assets.py', 'native_sparkforged_impact_module_fixtures.py',
            'native_sparkforged_impact_geometry_fixtures.py', 'native_sparkforged_impact_placement_fixtures.py']},
        fixtureContract=dict(originalAssetBytesAuthenticated=True, originalTypedCurveGradientConverters=True,
                             originalOrdinaryBirthInitializer=True, originalMode0CutoutGeometry=True,
                             originalTickDefaultHeightAdjustment=True, emptyContextConstructorAndClone=True,
                             sourceNonfiniteValuesRetainedAsStrings=True, nativeTargetOperations=False,
                             actualNativeParticle=False, activeLod=False, actualNativeCamera=False,
                             jointRendererAgeOrActorAttachment=False, actualGpuDraw=False),
        limits=['Fixed retained LOD4 is selected; LOD3 remains a distinct retained graph with an additional UV-animated line system.',
                'Initial RNG state, birth scheduling, module transfer/overrides, engine transforms and camera providers remain explicit. No active native particle/GPU observation.',
                'Current-value API controls supply remaining/initial lifetime; isolated birth controls disable over-life modules. They do not jointly execute the complete native renderer age pipeline.',
                'Native mode0 roll controls include invalid zero-quaternion preparation and separate unit-quaternion cases; only declared providers are authenticated.',
                'The final det-minus-one pitch42 frame is a supplied browser candidate with native roll0, not an observed native camera.',
                'Tick default height adjustment uses the context map; a supplied empty map retains authoredY1. Fresh/empty-parent context construction and cloning are authenticated; actual current overrides remain unobserved.',
                'Original managed pose arithmetic uses supplied current target matrix/quaternion. Incoming pool parent, effective Tick root scale, complete AGE ownership and native retirement remain separate.',
                'Nonfinite serialized values, including inactive curve slopes, use explicit strings; selected runtime projection inputs must be finite.']))


if __name__ == '__main__':
    proof = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-impact.json'
    encoded = (json.dumps(proof, indent=2, allow_nan=False) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), written=int(written))))
