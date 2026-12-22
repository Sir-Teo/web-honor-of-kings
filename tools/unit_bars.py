"""Read lane and structure health layouts and unpack their mirrored frames."""
from hashlib import sha256
import json

from battle_atlas import BARS, decode_atlas
from export import export_args, package_records, Image, out
from skill_controls import lookup, SCHEMAS
from unpack import values

FORMS = {
    'soldier': ('0201572d90b19315', 'Soldier'),
    'super': ('e37bfefdd1343358', 'SuperSoldier'),
    'vanguard': ('8d4e46ef7fcae43a', 'AnYingXianFeng'),
    'tower': ('148f6071c6877200', 'Organ'),
    'base': ('9fa92c7fedd6fe20', 'Base'),
}


def size(image):
    assert image['m_sizeType'] == 1
    return [image['m_customizedPixel'+axis] for axis in ('Width', 'Height')]


def stretch(sprite, width, height, data):
    # Both ends share one half-sprite. Preserve the corners and stretch
    # only the two-pixel center strips. Small targets can compress caps.
    assert data['m_mirrorType'] == 1 and data['m_renderType'] == 1
    half = (width+1)//2

    def stops(span, dest, start, end):
        assert start+end < span
        if start+end > dest:
            start_out = round(dest*start/(start+end))
            end_out = dest-start_out
        else:
            start_out, end_out = start, end
        return [0, start, span-end, span], [0, start_out, dest-end_out, dest]

    xs, dx = stops(sprite.width, half, data['m_slicedLeft'], data['m_slicedRight'])
    ys, dy = stops(sprite.height, height, data['m_slicedTop'], data['m_slicedBottom'])
    full = Image.new('RGBA', (width, height))
    for i in range(3):
        for j in range(3):
            dims = dx[i+1]-dx[i], dy[j+1]-dy[j]
            if min(dims) <= 0:
                continue
            tile = sprite.crop((xs[i], ys[j], xs[i+1], ys[j+1]))
            full.paste(tile.resize(dims, Image.Resampling.BILINEAR), (dx[i], dy[j]))
    full.paste(full.crop((0, 0, half, height)).transpose(Image.Transpose.FLIP_LEFT_RIGHT), (width-half, 0))
    return full


def export_units(check, apk):
    texture, meta, pixels, offset = BARS
    keys = {texture, meta, SCHEMAS, *(k for k, _ in FORMS.values())}
    records = package_records({'0': keys}, apk)
    schemas = {key: bytes(data) for key, data in values(records[SCHEMAS])}
    rotated = {}
    atlas, rects = decode_atlas(records[texture], records[meta], pixels, offset, rotated=rotated)

    def sprite(name):
        x, y, w, h = (rotated if name in rotated else rects)[name]
        image = atlas.crop((x, y, x+w, y+h))
        return image.transpose(Image.Transpose.ROTATE_90) if name in rotated else image

    # Only the missing fill and pre-sliced artwork need a second texture.
    images = {'bl_soldier_enemy': sprite('bl_soldier_enemy')}
    assert images['bl_soldier_enemy'].size == sprite('bl_soldier_self').size == (2, 6)
    layouts = {}
    for kind, (key, name) in FORMS.items():
        one = lookup(records, key, schemas)
        form = 'BloodHud_'+name+'/'

        def image(part):
            d = one(form+part, 'MonoBehaviour', 'm_spriteName')
            assert d['m_atlas']['m_PathID'] == 1911018396880646819
            return d

        frame, fill = image('BloodHud'), image('Fore')
        width, height = size(fill)
        fw, fh = size(frame)
        prefix = fill['m_spriteName'].removesuffix('self')
        assert all(prefix+side in rects or prefix+side in rotated for side in ('self', 'enemy'))
        style = dict(width=width, height=height, fill=prefix, frame=[fw, fh])
        if kind in ('tower', 'base'):
            assert frame['m_alignVertical'] == fill['m_alignVertical'] == 2
            for side in ('self', 'enemy'):
                label = frame['m_spriteName'].replace('self', side)
                assert label == prefix+side+'_empty'
                images[label] = stretch(sprite(label), fw, fh, frame)
            icon = image('Icon')
            unit = sprite(icon['m_spriteName']).width/icon['m_customizedWorldWidth']
            dy = one(form+'Fore', 'Transform')['m_LocalPosition']['y']
            style['top'] = round(fh-height-dy*unit)
            pose = one(form+'Icon', 'Transform')
            assert icon['m_spriteName'] == 'bl_icon_organ_self'
            pos = pose['m_LocalPosition']
            style['guard'] = [round(pos['x']*unit), round(fh-style['top']-pos['y']*unit),
                              round(sprite(icon['m_spriteName']).width*pose['m_LocalScale']['x'])]
        else:
            assert frame['m_spriteName'] == 'bl_soldier_empty'
            assert frame['m_alignVertical'] == fill['m_alignVertical'] == 1
            style['top'] = (fh-height)/2
            if kind != 'vanguard':
                white = image('KillLine/WhiteBar')
                assert size(white) == size(fill) and white['m_spriteName'] == 'Battle_whiteHp2'
        for mode, part in [('select', 'SelectBloodFrame'), ('lock', 'LockSelectBloodFrame')]:
            highlight = image(part)
            images[kind+'-'+mode] = stretch(sprite(highlight['m_spriteName']), *size(highlight), highlight)
        layouts[kind] = style

    # One clear texel on every edge avoids bleeding between strips at low zoom.
    sheet = Image.new('RGBA', (max(im.width for im in images.values())+2, sum(im.height+2 for im in images.values())))
    y, parts = 1, {}
    for name, img in images.items():
        sheet.paste(img, (1, y))
        parts[name] = [1, y, img.width, img.height]
        y += img.height+2
    sources = {k: sha256(records[k]).hexdigest() for k in sorted(keys)}
    output = '// Extracted by tools/unit_bars.py from 12.1.1.10. Dimensions in prefab pixels.\n'
    for name, values_out in [('unitBars', layouts), ('unitParts', parts), ('barSources', sources)]:
        output += 'export const '+name+'='+json.dumps(values_out, separators=(',', ':'))+'\n'
    js, png = out/'unit-bars.js', out/'unit-bars.png'
    if check:
        assert js.read_text() == output, 'Stale bar layouts'
        with Image.open(png) as saved:
            assert saved.size == sheet.size and saved.tobytes() == sheet.tobytes(), 'Stale bar art'
    else:
        js.write_text(output)
        sheet.save(png)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_units(args.check, args.apk)
    print('Verified lane units, vanguard, tower and crystal bars')
