#!/usr/bin/env python3
"""Sparkforged beam command binding and prepared live-ribbon source stages."""
from pathlib import Path
import hashlib
import json

from native_sparkforged_beam_service_fixtures import run_fixtures as service_fixtures
from native_sparkforged_line_transform_fixtures import run_fixtures as line_fixtures

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def build():
    service = service_fixtures()
    line = line_fixtures()
    visual_path = ROOT / 'public/reference/native-equipment/sparkforged-visual.json'
    visual = json.loads(visual_path.read_bytes())
    assert service['nativeImage']['derivedSha256'] == visual['beam']['nativeImage']['derivedSha256']
    assert line['nativeImage']['sha256'] == visual['line']['nativeImage']['sha256']
    assert line['applyActiveColorSpace']['sourceValue'] is False
    assert len(line['fixtures']) == 12
    return dict(
        schemaVersion=1, sourceVersion='12.1.1.6',
        dependency=dict(path=str(visual_path.relative_to(ROOT)), sha256=sha(visual_path.read_bytes())),
        authority='Original typed native recipient/managed command code, fresh passive callback metadata and offline original native geometry/gradient stages.',
        service=service, line=line,
        fixtureContract=dict(targetHelperCalls=0, freshPassiveMetadata=True,
                             originalRecipientAndCommandBodies=True, originalNativeGeometry=True,
                             activeCommandJournalAcceptance=False, actualNativeBeamRender=False,
                             actualLiveCameraSelection=False),
        limits=['Fresh callback cells/headers bind names, tokens and selected source RVAs; only used headers/cells repeat. Code/name reads and process samples are not an atomic/full-image observation.',
                'Original command452/453 source and managed callback identity join conditionally; generic header/metadata/actor getters and active journal acceptance retain their supplied endpoint contracts.',
                'Source LineRenderer field/gradient pack and finite camera-matrix geometry controls do not observe an active native scene camera or complete asset loader.',
                'Projection-collinear native output contains NaN position words. A browser may suppress this unrenderable subset only as an explicit policy.',
                'Nonzero caps/corners, multi-point lines, other alignment/texture/gradient modes, impact particles, material flashes and audio remain outside this selected path.'])


if __name__ == '__main__':
    proof = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-beam-presentation.json'
    encoded = (json.dumps(proof, indent=2, allow_nan=False) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), written=int(written))))
