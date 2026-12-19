"""Read the two descending spirals and pillar of the APK spawn effect."""
from struct import unpack_from
from zlib import crc32
from effect_mesh import effect_mesh
from export import source, out, sources, rig, decode, json, Image, texture2ddecoder


def export_spawn():
    prefab = 'cc4f42df9e155072'
    material = 'cf5581e8fd665d0b'
    spiral = effect_mesh('spawn/spiral', prefab, 'd0016e1ac2ae9e9f', material,
                         'c3f95206b12a98ec', vertex_alpha=True)
    pillar = effect_mesh('spawn/pillar', prefab, '3a1eb96b284a736c', '79e90d660b334dc0',
                         '832aecb8f123517e', vertex_alpha=True)
    nodes, _ = rig(source('spawn/rig', prefab))
    def transform(name):
        node = next(n for n in nodes.values() if n['name'] == name)
        return {k:node[k] for k in ('position', 'rotation', 'scale')}
    mat = source('spawn/tint', material)
    color = unpack_from('<4f', mat, (mat.index(b'_Color')+9)&~3)
    # Match the clip by its two animated child paths and _MainTex1_ST.z.
    clip = decode(source('spawn/motion','bcf7831a6e158fc7'), {}, ui=True)
    offsets = {key:i for i,(key,kind) in enumerate(clip['tracks']) if kind == 'scalar'}
    names = ['luoxuan','luoxuan02']
    scroll = (crc32(b'_MainTex1_ST') & 0x0fffffff) | 0x20000000
    indices = [offsets[crc32(n.encode()),scroll] for n in names]
    frames = [[row[i] for i in indices] for row in clip['rows']]
    data = dict(spiral=spiral,pillar=pillar,tint=color,layers=[transform(n) for n in names],
                column=transform('01'),clip=dict(rate=clip['rate'],frames=frames))
    (out/'spawn.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    # Visually matched detached ETC2 mask with fading edges on the scroll axis.
    name = 'spawn-trail.png'
    pixels = texture2ddecoder.decode_etc2a8(source(name,'4e21b4725c078c15'),256,256)
    Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
    sources[name]['match']='visual'
