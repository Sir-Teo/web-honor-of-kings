"""Base destruction effects from the two 12.1.1.10 jidibaozha_xuli prefabs."""
from struct import pack
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc

from effect_mesh import effect_mesh
from level_up import particle_layer
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture, texture2ddecoder


def particle(prefab, name):
    objects = list(UnityPy.load(prefab).objects)
    obj = next(o for o in objects if o.type.name == 'GameObject' and o.read().m_Name == name)
    return next(o.read() for o in objects if o.type.name == 'ParticleSystem'
                and o.get_raw_data()[4:12] == pack('<q', obj.path_id))


def reference(prefix, path, kind, parent):
    block = source('crystal-break/'+prefix+'/'+kind, path)
    obj = next(o for o in UnityPy.load(block).objects if o.type.name == kind)
    assert pack('<q', obj.path_id) in parent
    return block


def curves(clip):
    # The Animator is on fire_1/1. Paths in the clip start at its children.
    assert clip['rate'] == 60 and len(clip['rows']) == 542
    channels = {}
    offset = 0
    for (path, attr), kind in clip['tracks']:
        length = 1 if kind == 'scalar' else 4 if kind == 'quaternion' else 3
        channels[path, attr] = list(range(offset, offset + length))
        offset += length
    assert offset == len(clip['rows'][0])

    def scale_or_position(prop):
        return channels[crc32(b'raylang_machao_qiang_a5'), prop]

    def material(child, prop, components):
        key = crc32(prop) & 0x0fffffff
        return [channels[crc32(child), key | (n << 28)][0] for n in components]

    debris = b'raylang_machao_qiang_a5'
    indices = (scale_or_position(1) + scale_or_position(3)
               + material(debris, b'_TintColor', range(4, 8)) + material(debris, b'_CutOff', [8])
               + material(b'fuwen', b'_Color', range(4, 8)) + material(b'fuwen', b'_MMultiplier', [8]))
    # The station splinters at 5.0 seconds. Keep the aligned 4.05–6.70s segment.
    frames = [[round(row[i], 5) for i in indices] for row in clip['rows'][243:403]]
    assert frames[57][-1] == 0 and max(row[-1] for row in frames) > 8
    return frames


def gradient(p):
    ramp = p.ColorModule.gradient.maxGradient
    def key(i):
        return getattr(ramp, 'key' + str(i))
    return dict(
        color=[[getattr(ramp, 'ctime'+str(i))/65535, key(i).r, key(i).g, key(i).b]
               for i in range(ramp.m_NumColorKeys)],
        opacity=[[getattr(ramp, 'atime'+str(i))/65535, key(i).a] for i in range(ramp.m_NumAlphaKeys)])


def export_crystal_break():
    data = dict(rate=60, teams=[])
    def mask(name, key, size):
        pixels = texture2ddecoder.decode_etc2a8(source(name, key), size, size)
        im = Image.frombytes('RGBA', (size, size), pixels, 'raw', 'BGRA')
        im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
        sources[name]['match'] = 'visual'

    for team, (prefab, clip, ring, ring_tex, ring_pixels, beam, beam_tex, beam_pixels) in enumerate([
        ('109545444270196a','84f8d5e9169da993','ddb7842e6fa2441c','fa096600a8bd4a99',
         'ccc84f331e002038','54881f6a46f5d39a','1e33aac8cc5d754e','7f0bbc21cd0cfa8a'),
        ('f3284d66c11cc07d','c086595f92422e0a','2f2f2da49d29b5d4','96b2b287c4acb665',
         'e4c7a49ef687866c','c4ed756ed6d0cabf','31b1b7ce4392a6c8','307f2989a27fd66e')
    ]):
        prefix = 'crystal-break/' + str(team)
        raw = source(prefix + '/rig', prefab)
        nodes = {n['name']: n for n in rig(raw)[0].values()}
        def transform(name):
            return {k: nodes[name][k] for k in ('position','rotation','scale')}
        parts = dict(
            ground=effect_mesh(prefix+'/ground', prefab, '7aecbcc668d31f51',
                               '0f9c1bc37de44e48', '9c256e804e01f72a', vertex_alpha=True),
            ring=effect_mesh(prefix+'/ring', prefab, '715630fb034e5f92', ring, ring_tex, vertex_alpha=True),
            beam=effect_mesh(prefix+'/beam', prefab, 'd8db7ff6ca95fab0', beam, beam_tex))
        if not team:
            data.update(parts)
        else:
            assert all(data[k] == v for k,v in parts.items())
        frames = curves(decode(source(prefix + '/animation', clip), {}, ui=True))
        column = particle(raw, 'wide_glow')
        assert column.startDelay.scalar == 0 and not column.InitialModule.size3D
        glow = particle(raw, 'glow')
        material = reference('glow', 'e3034d76d199c099', 'Material', raw)
        reference('glow', '12c3c9e3c0157b22', 'Texture2D', material)
        rune = particle(raw, 'fuwen')
        ring_size = rune.InitialModule.startSize.scalar * rune.SizeModule.curve.scalar
        data['teams'].append(dict(
            rotation=nodes['raylang_machao_qiang_a5']['rotation'], frames=frames,
            ring=dict(**transform('fuwen'), size=ring_size),
            flash=dict(delay=glow.startDelay.scalar, height=nodes['glow']['position'][1], **particle_layer(glow)),
            beam=dict(**transform('wide_glow'), depth=column.InitialModule.startSize.scalar,
                      **particle_layer(column))))
        # The streams are detached. Match the paired orange and blue textures visually.
        mask(f'crystal-ring{team}.png', ring_pixels, 128)
        name = f'crystal-beam{team}.png'
        texture(name, beam_pixels, 64, 64)
        sources[name]['match'] = 'visual'
    mask('crystal-impact.png', 'cd60dab2ff2519da', 256)
    name = 'crystal-glow.png'
    pixels = source(name, '1a83443988a1dc4e')
    assert len(pixels) == 7744
    astc(pixels, 128, 128, (6,6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
    sources[name]['match'] = 'visual'

    key = '5bd1711129a9f5b7'
    raw = source('crystal-break/fragments/prefab', key)
    mat = reference('fragments', '3be18f4b89d3c0d7', 'Material', raw)
    reference('fragments', '3990e4064b90f9a2', 'Texture2D', mat)
    pieces = particle(raw, 'jidibaozha')
    init = pieces.InitialModule
    assert pieces.UVModule.enabled and pieces.UVModule.tilesX == pieces.UVModule.tilesY == 2
    data['fragments'] = dict(
        count=int(pieces.EmissionModule.m_Bursts[0].countCurve.scalar),
        life=init.startLifetime.scalar, width=[[0, 1, 0, 0]], gravity=init.gravityModifier.scalar,
        speed=[init.startSpeed.minScalar,init.startSpeed.scalar], angle=pieces.ShapeModule.angle,
        size=[init.startSize.minScalar,init.startSize.scalar], **gradient(pieces))
    texture('crystal-fragments.png', '2eb85c61fc915038', 64, 64)
    sources['crystal-fragments.png']['match'] = 'visual'
    (out/'crystal-break.json').write_text(json.dumps(data, separators=(',',':'), allow_nan=False)+'\n')
