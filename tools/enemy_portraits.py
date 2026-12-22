"""Check the 5v5 portrait buttons and both EnemyHeroAttack render prefabs."""
from hashlib import sha256
import json

from apk_fields import fields
from export import export_args, package_records, Image, UnityPy, out, texture2ddecoder
from map_units import map_sprite
from skill_controls import SCHEMAS, lookup
from unpack import values

PANEL = 'c9794fc67bdc8d91'
LINKER, LINE = 'd3c3a61c213611aa', 'ddba97042f5ea4f7'
# Only the yellow RGBA strip among the detached 96-byte streams has
# matching columns and three transparent rows along one edge.
STRIP = 'f6da4c4ca4378ed6'
FORMS = {3: '29fa469b5bbe89bd', 4: '3472378f2620d15a'}
META, TEXTURE, PIXELS = '83b04b8c7160ae2a', 'ec56f46b7e2ed32b', '2d09853fdf3a5c0d'


def layout(records, schemas):
    one = lookup(records, PANEL, schemas)
    panel = 'Form_Battle_Part_EnemyHeroAtk'
    resolution = one(panel, 'MonoBehaviour', 'm_referenceResolution')['m_referenceResolution']
    assert resolution == dict(x=1136, y=640)
    centers = []
    for i in range(5):
        path = panel+'/Center/EnemyHeroAtk/EnemyHeroBtn_'+str(i)
        rect = one(path, 'RectTransform')
        assert rect['m_AnchorMin'] == rect['m_AnchorMax'] == dict(x=1, y=0)
        assert rect['m_Pivot'] == dict(x=.5, y=.5)
        assert rect['m_SizeDelta'] == dict(x=48, y=48)
        events = one(path, 'MonoBehaviour', 'm_onDownEventID')
        assert [events['m_on'+k+'EventID'] for k in ('Down', 'Up', 'DragEnd')] == [15100, 15101, 15120]
        centers.append([round(rect['m_AnchoredPosition'][k], 3) for k in 'xy'])
    return dict(size=int(rect['m_SizeDelta']['x']), centers=centers)


def linker(records, schemas, check):
    material, = UnityPy.load(records[LINKER]).objects
    data = fields(material, schemas)
    assert data['m_Name'] == 'EnemyHeroAttackLinker'
    props = data['m_SavedProperties']
    tex, = UnityPy.load(records[LINE]).objects
    assert dict(props['m_TexEnvs'])['_MainTex']['m_Texture']['m_PathID'] == tex.path_id
    assert set(dict(props['m_Colors'])['_Color'].values()) == {1}
    t = tex.read()
    assert (t.m_Name, t.m_Width, t.m_Height, t.m_TextureFormat) == ('Battle_YellowLine', 2, 12, 4)
    assert len(records[STRIP]) == t.m_StreamData.size == 96
    pixels = Image.frombytes('RGBA', (2, 12), records[STRIP]).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    assert [pixels.getpixel((x, y)) for y in range(12) for x in range(2)] == [
        (255, 215, 12, 255 if y < 9 else 0) for y in range(12) for _ in range(2)]
    file = out/'portrait-link.png'
    if check:
        with Image.open(file) as actual:
            assert actual.size == pixels.size and actual.convert('RGBA').tobytes() == pixels.tobytes(), file
    else:
        pixels.save(file)
    variants = set()
    for lod, key in FORMS.items():
        one = lookup(records, key, schemas)
        base = 'EnemyHeroAttack_LOD'+str(lod)+'/'
        line = one(base+'linker', 'LineRenderer')
        assert line['m_Materials'][0]['m_PathID'] == material.path_id and len(line['m_Positions']) == 2
        params = line['m_Parameters']
        gradient = params['colorGradient']
        assert gradient['m_NumColorKeys'] == gradient['m_NumAlphaKeys'] == 2
        assert gradient['key0'] == gradient['key1'] == dict(r=1, g=1, b=1, a=1)
        width, = {k['value'] for k in params['widthCurve']['m_Curve']}
        tip = one(base+'selected/direction', 'Transform')['m_LocalPosition']
        assert tip['x'] == tip['z'] == 0
        variants.add((round(width*params['widthMultiplier'], 4), round(tip['y'], 4)))
    (width, direction), = variants
    return dict(width=width, direction=direction)


def rings(records, schemas):
    atlas, = (o for o in UnityPy.load(records[META]).objects if o.type.name == 'MonoBehaviour'
              and o.read(check_read=False).m_Name == 'MiniMap_Atlas')
    names = {}
    for lod, key in FORMS.items():
        one = lookup(records, key, schemas)

        def sprite(slot, path):
            d = one('EnemyHeroAttack_LOD'+str(lod)+'/'+path, 'MonoBehaviour', 'm_spriteName')
            assert d['m_atlas']['m_PathID'] == atlas.path_id
            assert names.setdefault(slot, d['m_spriteName']) == d['m_spriteName']
            return d

        sprite('lock', 'selected')
        for i in range(5):
            path = 'hp_'+str(i)
            sprite('back', path)
            hp = sprite('hp', path+'/hp')
            assert (hp['m_fillType'], hp['m_radialFillOrigin'], hp['m_clockwise']) == (2, 2, 1)
    return names


def export_enemy_portraits(check=False, apk=None, atlas=None):
    keys = {PANEL, SCHEMAS, META, TEXTURE, PIXELS, LINKER, LINE, STRIP, *FORMS.values()}
    records = package_records({'0': keys}, apk)
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    data = layout(records, schemas)
    data['link'] = linker(records, schemas, check)
    tex, = (o.read() for o in UnityPy.load(records[TEXTURE]).objects if o.type.name == 'Texture2D')
    assert (tex.m_Name, tex.m_Width, tex.m_Height, tex.m_TextureFormat) == ('MiniMap_Atlas', 2048, 2048, 47)
    assert len(records[PIXELS]) == tex.m_StreamData.size
    if atlas is None:
        size = tex.m_Width, tex.m_Height
        pixels = texture2ddecoder.decode_etc2a8(records[PIXELS], *size)
        atlas = Image.frombytes('RGBA', size, pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    for slot, name in rings(records, schemas).items():
        image, _ = map_sprite(records[META], atlas, name)
        side = 156 if slot == 'lock' else 118
        assert image.size == (side, side) and image.getbbox()
        file = out/f'portrait-{slot}.png'
        if check:
            with Image.open(file) as actual:
                assert actual.size == image.size and actual.convert('RGBA').tobytes() == image.tobytes(), file
        else:
            image.save(file)
    hashes = {k: sha256(records[k]).hexdigest() for k in sorted(keys)}
    body = '// Extracted by tools/enemy_portraits.py from 12.1.1.10. Bottom-right prefab units.\n'
    body += 'export const portraitAnchors='+json.dumps(data, separators=(',', ':'))+'\n'
    body += 'export const portraitSources='+json.dumps(hashes, indent=2)+'\n'
    file = out/'portrait-anchors.js'
    if check:
        assert file.read_text() == body, f'Stale {file}'
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_enemy_portraits(args.check, args.apk)
    print('Verified 5 enemy portrait positions, inputs, 3 shared LOD3/4 sprites and the target line')
