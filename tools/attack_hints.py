"""Extract the two auxiliary attack highlights and ApplyAttactOrgan from 12.1.1.10."""
from hashlib import sha256
import json
import math

from apk_fields import fields
from attack_buttons import BASE, PREFAB, SCHEMAS
from export import export_args, package_records, UnityPy, decode, out
from skill_controls import ATLAS, PIXELS, atlas_sprites, lookup
from unpack import values

LIGHT = '0ba62d1bb99d4689'
GROUP = BASE+'NormalSkillBtnGroup/'
TOWER = GROUP+'AttackOrganBtn/Light'


def animation(obj, schemas):
    timing = fields(obj, schemas)['m_SelfClip']
    dense = timing['m_Clip']['data']['m_DenseClip']
    data = decode(bytes(144)+obj.get_raw_data(), {}, ui=True)
    rate = data['rate']
    assert timing['m_StartTime'] == dense['m_BeginTime']
    start, stop = [round(timing[key]*rate) for key in ('m_StartTime', 'm_StopTime')]
    assert (start, stop) == (1, 73) and len(data['rows']) == stop-start+2
    # Validate every binding before indexing the decoded scalar and quaternion columns.
    bindings = [('Image', 'm_SizeDelta.x'), ('Image', 'm_SizeDelta.y'), ('Image2', 'm_Color.a'),
                'Image2', ('Image', 'm_Color.a'), ('Image1', 'm_Color.a'), ('Image3', 'm_SizeDelta.y'),
                ('Image3', 'm_SizeDelta.x'), ('Image3', 'm_Color.a')]
    bindings += [(name, 'm_AnchoredPosition.'+axis) for name in ('Image', 'Image3') for axis in 'yx']
    assert data['tracks'] == [[key, 'quaternion' if key == 'Image2' else 'scalar'] for key in bindings]
    rows = []
    for w, h, spin, x, y, z, q, outer, steady, ih, iw, inner, *positions in data['rows'][:stop-start+1]:
        assert max(map(abs, [x, y, *positions])) < .001
        # Unity's positive rotation is counterclockwise. Unwrap the second turn.
        angle = -2*math.degrees(math.atan2(z, q))
        if rows:
            angle += 720*round((rows[-1][4]-angle)/720)
        rows.append([round(v, 4) for v in (outer, w, h, steady, angle, spin, inner, iw, ih)])
    assert all(rows[i][j] == 0 for i in (0, -1) for j in (0, 3, 5, 6))
    return rate, rows


def extract(records, check):
    schemas = {key: bytes(raw) for key, raw in values(records[SCHEMAS])}
    one = lookup(records, PREFAB, schemas)
    emit = atlas_sprites(records, check)
    obj, = UnityPy.load(records[LIGHT]).objects
    assert one(TOWER, 'Animation')['m_Animation']['m_PathID'] == obj.path_id
    assert not one(TOWER, 'GameObject')['m_IsActive']
    images = {}

    def layer(path, name):
        rect = one(path, 'RectTransform')
        assert rect['m_AnchorMin'] == rect['m_AnchorMax'] == {'x': .5, 'y': .5}
        assert max(map(abs, rect['m_AnchoredPosition'].values())) < .001
        art = one(path, 'MonoBehaviour', 'uilodComp')
        assert not art['m_Material']['m_PathID'] and all(art['m_Color'][k] == 1 for k in 'rgb')
        if name not in images:
            images[name] = emit(art, 'attack-'+name+'.png').m_Name
        assert images[name] == art['uilodComp']['lod3Name']
        return [round(rect['m_SizeDelta'][k]*rect['m_LocalScale'][k], 3) for k in 'xy']

    size = layer(TOWER+'/Image1', 'light')
    for name in ('LastHitBtn', 'AttackOrganBtn'):
        path = GROUP+name+'/lightImage'
        assert not one(path, 'GameObject')['m_IsActive']
        assert layer(path, 'light') == size
        assert one(GROUP+name+'/Present', 'RectTransform')['m_SizeDelta'] == {'x': 66, 'y': 66}
    rate, rows = animation(obj, schemas)
    for name in ('Image', 'Image3'):
        layer(TOWER+'/'+name, 'light')
    spin = layer(TOWER+'/Image2', 'spin')
    return dict(size=size, spin=spin, rate=rate, frames=rows)


def export_hints(apk, check):
    keys = {PREFAB, SCHEMAS, LIGHT, ATLAS, PIXELS}
    records = package_records({'0': keys}, apk)
    data = extract(records, check)
    sources = {k: sha256(records[k]).hexdigest() for k in sorted(keys)}
    text = '// Extracted by tools/attack_hints.py from 12.1.1.10. Prefab units and degrees.\n'
    text += '// Outer alpha, width, height, fixed alpha, angle, spin alpha, inner alpha, width, height.\n'
    for name, value in [('attackHint', data), ('attackHintSources', sources)]:
        text += 'export const '+name+'='+json.dumps(value, separators=(',', ':'))+'\n'
    path = out/'attack-hints.js'
    if check:
        assert path.read_text() == text, f'Stale {path}'
    else:
        path.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_hints(args.apk, args.check)
    print('Verified two auxiliary highlights and the four-layer structure animation')
