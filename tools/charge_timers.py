"""Extract the Blood_Bar_Hero timer layers and their 12.1.1.10 AGE clocks."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack_from
from zipfile import ZipFile

from PIL import Image

from apk_fields import components
from battle_atlas import BARS, decode_atlas
from export import UnityPy, out, root
from skill_actions import Action, integer
from unpack import unpack, values

PREFAB = 'c3ea773931f200bb'
SCHEMAS = '7e9a5d098c1ae3fa'
TRACKS = {
    'cloud': 'a431d97bf674a7e4', 'strafe': '33dce97101a5eb6a',
    'hymn': '88ec2d007ac9557f', 'storm': 'deb6e2962cb28dab', 'volley': '9634e4f50417b3a7',
    'rise': 'e07d6a2f1257cd90', 'legacy': '20d28ff15295bfad',
    'shroud': '58a33bd42aa3d656', 'fury': 'c7ca5f09f56ddd8f'
}
LAYERS = {
    'ChargeTimer': 'frame', 'ChargeTimerYellowFrame': 'litFrame',
    'ChagelTimerRedBar': 'charge', 'ChagelTimerYellowBar': 'litCharge',
    'ChageTimerNormalBar': 'duration', 'SpellChannelNormalBar': 'channel',
    'ChagelTimerDivide': 'divider', 'ChagelTimerDivideHeight': 'litDivider'
}


def layers(data, schemas, atlas):
    parts = {}
    for path, obj, p in components(UnityPy.load(data).objects, schemas):
        if not path.startswith('Blood_Bar_Hero/ChargeTimer') or 'm_spriteName' not in p:
            continue
        name = LAYERS[path.split('/')[-1]]
        sprite = p['m_spriteName']
        assert p['m_atlas']['m_PathID'] == 1911018396880646819 and sprite in atlas
        assert p['m_sizeType'] == 1 and name not in parts
        item = dict(sprite=sprite, width=p['m_customizedPixelWidth'], height=p['m_customizedPixelHeight'])
        if p['m_renderType'] == 1:
            x, y = p['m_slicedLeft'], p['m_slicedTop']
            assert x == p['m_slicedRight'] and y == p['m_slicedBottom']
            assert 2*x <= atlas[sprite][2] and 2*y <= atlas[sprite][3]
            item.update(sliceX=x, sliceY=y)
        else:
            assert p['m_renderType'] == 3 and p['m_fillType'] == p['m_flipFillDir'] == 0
        parts[name] = item
    return {name: parts[name] for name in LAYERS.values()}


def timer(name, action):
    (at, duration, p), = action.events(0x0bb65b02)
    assert action.slots[integer(p[1], 0)] == 'self'
    mode = integer(p[3], 0)
    assert mode in (1, 2, 3) and p.get(4, b'\0') == b'\0'
    # These two records belong to the status, separate from the casting action.
    if name in ('shroud', 'fury'):
        (_, _, status), = action.events(0x75032941)
        assert unpack_from('<II', status[46]) == (1, 16709 if name == 'shroud' else 12904)
    assert p.get(5, b'\0') == (b'\1' if name == 'shroud' else b'\0')
    return dict(mode=mode, at=at, duration=duration)


def export_timers(check=False, apk=None):
    texture, meta, size, offset = BARS
    keys = {SCHEMAS, PREFAB, texture, meta, *TRACKS.values()}
    if check:
        export = json.loads((out/'sources.json').read_text())
        keys.update(meta['key'] for name, meta in export.items() if name.startswith('ying/charge/'))
    if apk:
        with ZipFile(apk) as archive:
            records = {k: bytes(raw) for k, raw in unpack(archive, 'assets/bin/Data/Package/builtin/0/0') if k in keys}
    else:
        records = {k: (root/k).read_bytes() for k in keys}
    schemas = {key: bytes(raw) for key, raw in values(records[SCHEMAS])}
    image, rects = decode_atlas(records[texture], records[meta], size, offset)
    if check:
        assert rects == json.loads((out/'bars.json').read_text()), 'Stale bar UVs'
        with Image.open(out/'bars.png') as web:
            assert web.size == image.size and web.tobytes() == image.tobytes(), 'Stale bar atlas'
    parts = layers(records[PREFAB], schemas, rects)
    actions = {name: Action(key, records[key]) for name, key in TRACKS.items()}
    clocks = {name: timer(name, action) for name, action in actions.items()}
    sources = {name: dict(key=key, sha256=sha256(records[key]).hexdigest())
               for name, key in [('prefab', PREFAB), ('layouts', SCHEMAS)]}
    sources.update({name: action.source for name, action in actions.items()})
    body = '// Extracted by tools/charge_timers.py from 12.1.1.10. Pixels and milliseconds.\n'
    for name, data in [('timerLayers', parts), ('timerTracks', clocks), ('timerSources', sources)]:
        rows = [f'  {k}: '+json.dumps(v, separators=(',', ':')) for k, v in data.items()]
        body += 'export const '+name+'={\n'+',\n'.join(rows)+'\n}\n'
    path = out/'charge-timers.js'
    if check:
        assert path.read_text() == body, f'Stale {path}'
        from ying import charge_trail_asset
        def read_source(name, key):
            raw = records[key]
            assert export[name] == dict(key=key, sha256=sha256(raw).hexdigest()), f'Changed {name}'
            return raw
        trails = charge_trail_asset(read_source, schemas, actions['cloud'])
        assert (out/'charge-trails.js').read_text() == trails, 'Stale Cloudchaser trail curves'
    else:
        path.write_text(body)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--apk', type=Path, help='read records and detached type trees directly from the APK')
    args = parser.parse_args()
    export_timers(args.check, args.apk)
