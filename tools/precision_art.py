"""Project the precision cursors, strips and range arcs from 12.1.1.10."""
from math import hypot
import json

from UnityPy.export.Texture2DConverter import astc
from aim_shapes import project
from effect_mesh import effect_geometry, flatten
from export import export_args, package_records, Image, UnityPy, out, texture2ddecoder
from joystick import AIM, LANE, RETICLE, SCHEMAS, lookup
from unpack import values

RED = '0ff0c92efd183ece'
MASK = 'ee0b99a07cb0a2e5'
SHADER = '3fe33e470d7dea20'
LINE = 'd9f877396b96b806'

# Mesh, material, texture header, detached texture stream. Streams are
# visual matches checked on the projected UVs, including the two end dots.
PARTS = {
    'arc': ('Range/Direction', 'f6c277c5e4fc5899', 'b31ea482016847e7', '3a95e93ee8a5f409', 'd44593fb867c0034'),
    'strip': ('aimBase/Direction', LANE, 'f9d703fa0bcb2818', '92a43ab0408d1c9d', '52a9d72e4032b7cf'),
    'cursor': ('aim/Direction/zhishiqi_jingzhun_zkj_01 (1)', RETICLE, '03e16c29f1e0bbbf', '022708949017e3a2', 'c82bcb3c9ae2d2b3'),
    'normalArc': ('Range/Normal/zhishiqi_jingzhun_zkj_02', 'ff25efe54d210773', 'cc3374495e08abf2', 'f833aeb86a0d0e59', '061c64e514899efc'),
    'normalLine': ('aimBase/Normal', LINE, 'bffb3ac98d93c243', '0fb050dc7d63ad9b', '391ee8bc4b3aa484'),
    'normalCursor': ('aim/Normal/zhishiqi_jingzhun_zkj_01 (1)', RETICLE, '1f0b587b2d068c61', '273eca14156adaef', 'dd64d1286f7f363e'),
    'redArc': ('Range/zhishiqi_jingzhun_zkj_02', 'eea41cc1bc0422cb', '0db351d8bff2a03b', '2f4a08831d729006', '5747f828258508b6'),
    'redLine': ('aimBase/aimBase (1)', LINE, '0b3054167972a12b', 'c4a9535a96eee3f3', '0dfda156bf49c401'),
    'redCursor': ('aim/zhishiqi_jingzhun_zkj_01 (1)', RETICLE, 'a68746c3745fa344', '380c08a16a42fb82', '180ebfa74a4dfe39'),
}


def texture_image(t, data):
    size = t.m_Width
    assert t.m_Height == size and size in (128, 256)
    assert t.m_StreamData.size == len(data)
    if t.m_TextureFormat == 50:
        image = astc(data, size, size, (6, 6))
    else:
        assert t.m_TextureFormat == 47
        pixels = texture2ddecoder.decode_etc2a8(data, size, size)
        image = Image.frombytes('RGBA', (size, size), pixels, 'raw', 'BGRA')
    return image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)


def export_precision(check=False, apk=None):
    keys = {AIM, RED, MASK, SHADER, SCHEMAS}
    for _, *refs in PARTS.values():
        keys.update(refs)
    records = package_records({'0': keys}, apk)
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    blue, red = (lookup(records, k, schemas) for k in (AIM, RED))

    def obj(key, kind):
        result, = [o for o in UnityPy.load(records[key]).objects if o.type.name == kind]
        return result

    shader = obj(SHADER, 'Shader')
    mask = obj(MASK, 'Mesh')
    _, handler = effect_geometry(mask.read())
    radius = max(hypot(x, y) for x, y, _ in handler.m_Vertices)
    atlas = Image.new('RGBA', (1344, 624))
    parts = {}
    for name, (path, model, mat, tex, pixels) in PARTS.items():
        one, base, column = (red, 'aimCenter_new_red/', 2) if name.startswith('red') else (
            blue, 'aimCenter_new/', int(name.startswith('normal')))
        node = base+path
        transform = one(node, 'Transform')
        sx, sy = (transform['m_LocalScale'][k] for k in 'xy')
        mesh, material, header = obj(model, 'Mesh'), obj(mat, 'Material'), obj(tex, 'Texture2D')
        assert one(node, 'MeshFilter')['m_Mesh']['m_PathID'] == mesh.path_id
        assert one(node, 'MeshRenderer')['m_Materials'][0]['m_PathID'] == material.path_id
        m = material.read()
        assert m.m_Shader.path_id == shader.path_id
        props = m.m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == header.path_id
        values_by_name = dict(props.m_Floats)
        assert values_by_name['_FadeFactor'] == 1 and values_by_name['_ZTestMode'] in (4, 8)
        color = dict(props.m_Colors)['_TintColor']
        gain = values_by_name['_TintColorMul']
        assert color.r == color.g == color.b
        art = dict(alpha=round(color.a*gain, 6), gain=round(color.r*gain, 6), blend=round(values_by_name['_Blend'], 4),
                   depth=values_by_name['_ZTestMode'] == 4)
        shape, handler = effect_geometry(mesh.read())
        if handler.m_Colors:
            assert len(handler.m_Colors) == len(handler.m_Vertices)
            shape['rgba'] = flatten(handler.m_Colors)
        else:
            shape['rgba'] = [1.0]*4*len(handler.m_Vertices)
        texture = header.read()
        image = texture_image(texture, records[pixels])
        # project() puts local +Y on the positive X axis. Keep the
        # authored aspect ratios, except for fitting length to cast range.
        if model == RETICLE:
            assert transform['m_LocalRotation']['w'] < 0
            mask_path = node.rsplit('/', 1)[0]+'/mask'
            assert one(mask_path, 'MeshFilter')['m_Mesh']['m_PathID'] == mask.path_id
            art['mask'] = round(radius*one(mask_path, 'Transform')['m_LocalScale']['x'], 5)
            art['radius'] = round(max(shape['position'][::3])*sx, 4)
            box = (column*164+2, 456, 160, 160)
            center, scale = (80, 80), 80*sx/art['radius']
            shape['position'] = [value for x, y, z in handler.m_Vertices for value in (-y, -x, z)]
        elif model in (LANE, LINE):
            assert values_by_name['_StencilComp'] == 3
            advance = transform['m_LocalPosition']['z']
            span = max(shape['position'][1::3])*sy+advance
            xs = shape['position'][::3]
            half = (max(xs)-min(xs))*sx/2
            art['halfWidth'] = round(half, 4)
            box = (496, 456, 416, 160) if model == LANE else (920, 456+32*column, 416, 24)
            center, scale = (416*advance/span, box[3]/2), (416*sy/span, box[3]*sx/(2*half))
        else:
            box = (column*448, 0, 448, 448)
            center, scale = (224, 224), 216*sx/10
            art['radius'] = 216
        art['crop'] = box
        parts[name] = art
        projection = project(shape, image, box[2:], center, scale, True,
                             clamp=texture.m_TextureSettings.m_WrapU == 1)
        atlas.paste(projection, box[:2])
    style = 'export const precisionStyle='+json.dumps(parts, separators=(',', ':'))+'\n'
    pic, config = out/'aim-precision.webp', out/'precision-style.js'
    if check:
        assert config.read_text() == style, config
        with Image.open(pic) as saved:
            assert saved.size == atlas.size and saved.convert('RGBA').tobytes() == atlas.tobytes(), pic
    else:
        atlas.save(pic, lossless=True, exact=True, method=6)
        config.write_text(style)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_precision(args.check, args.apk)
    print('Verified aimCenter_new and aimCenter_new_red, nine projected layers and three cursor masks')
