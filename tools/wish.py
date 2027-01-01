"""Extract the three Wish of the Living strike variants from both mobile tiers."""
from hashlib import sha256
from struct import pack
from zlib import crc32

from apk_fields import components
from export import Image, UnityPy, decode, export_args, json, out, package_records, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys
from unpack import values


VARIANTS = [
    ('8b4b11bf394b1b1f', 'fdffd27b8ff954bf', '9976c458eb96e277', '79d59e358b1b1156'),
    ('16a2f5c404ae7731', '711bada88313a044', '96df55bec4ee293f', 'b80258e02a47454f'),
    ('ef31333a5dc4af1b', '2877b4ba3a3d55b4', '0b8badec39d11b8b', '0c4041a19ee83d79'),
]
# Detached ETC2A8 streams matched visually by the five vertical lightning
# cells, and by the radial ground fracture in the crack emitter.
IMAGES = {
    'flash': ('ff3436044d7d779f', 'b36c25a181a92378', '68fb14bdfa951015', 512),
    'crack': ('ee1d146bbcbfff18', '23cbf1a3114a2a80', 'e3d4df30d1575f99', 256),
}
SCHEMA = '7e9a5d098c1ae3fa'


def motion(data):
    clip = decode(data, {}, ui=True)
    assert clip['rate'] == 30
    start = 0
    for (path, attr), kind in clip['tracks']:
        if path == crc32(b'weapon') and kind == 'position':
            poses = [row[start:start+3] for row in clip['rows']]
            assert poses[0][1] > 9 and all(abs(p[1]-poses[2][1]) < .002 for p in poses[2:])
        if path == crc32(b'dilie') and attr == crc32(b'm_IsActive'):
            stop = next(i for i, row in enumerate(clip['rows']) if not row[start])
        start += {'quaternion': 4, 'scalar': 1}.get(kind, 3)
    return dict(poses=poses[:3], rate=clip['rate'], groundEnd=stop/clip['rate'])


def export_wish(apk=None, check=False):
    keys = {SCHEMA, *(k for row in VARIANTS for k in row), *(k for row in IMAGES.values() for k in row[:3])}
    raw = package_records({'0': keys}, apk)
    schema = {name: bytes(blob) for name, blob in values(raw[SCHEMA])}

    def obj(key):
        record, = UnityPy.load(raw[key]).objects
        return record

    def variant(key, controller):
        layers = {}
        nodes = {}
        for path, record, fields in components(UnityPy.load(raw[key]).objects, schema):
            name = path.split('/')[-1]
            if record.type.name == 'Animator':
                assert fields['m_Controller']['m_PathID'] == obj(controller).path_id
            if name not in ('flash', 'weapon', 'crack', 'dilie'):
                continue
            if record.type.name == 'Transform':
                nodes[name] = fields
            if record.type.name == 'ParticleSystemRenderer' and name in IMAGES:
                assert fields['m_Materials'][0]['m_PathID'] == obj(IMAGES[name][0]).path_id
            if record.type.name == 'ParticleSystem':
                layers[name] = record.read()
        flash, crack, weapon = (layers[n] for n in ('flash', 'crack', 'weapon'))
        for layer in (flash, crack, weapon):
            assert not layer.looping and layer.simulationSpeed == 1 and not layer.InitialModule.startSpeed.scalar
        uv = flash.UVModule
        assert uv.enabled and (uv.tilesX, uv.tilesY, uv.cycles) == (5, 1, 1)
        assert flash.InitialModule.size3D and not flash.SizeModule.separateAxes
        light = particle_layer(flash)
        light.update(length=size_keys(flash.SizeModule.curve, flash.InitialModule.startSizeY.scalar),
                     frames=size_keys(uv.frameOverTime, uv.tilesX), columns=uv.tilesX,
                     height=round(nodes['flash']['m_LocalPosition']['y'], 4))
        ground = particle_layer(crack, nodes['dilie']['m_LocalScale']['x'])
        ground.update(delay=round(crack.startDelay.scalar, 4))
        blade = weapon.InitialModule
        assert weapon.EmissionModule.rateOverTime.scalar == 25 and blade.maxNumParticles == 1
        pose = dict(size=round(blade.startSize.scalar*nodes['weapon']['m_LocalScale']['x'], 4),
                    angle=blade.startRotation.scalar, life=round(blade.startLifetime.scalar, 4),
                    opacity=gradient_keys(weapon)['opacity'])
        return light, ground, pose

    variants = []
    for high, eco, controller, anim in VARIANTS:
        assert pack('<q', obj(anim).path_id) in obj(controller).get_raw_data()
        flash, crack, weapon = variant(high, controller)
        assert (flash, crack, weapon) == variant(eco, controller)
        if variants:
            assert (flash, crack) == common
        common = flash, crack
        variants.append({**weapon, **motion(raw[anim])})

    for name, (material, tex, pixels, size) in IMAGES.items():
        props = obj(material).read().m_SavedProperties
        texture = obj(tex)
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
        ref = texture.read()
        assert (ref.m_Width, ref.m_Height, ref.m_TextureFormat) == (size, size, 47)
        assert ref.m_CompleteImageSize == len(raw[pixels]) == size*size
        data = texture2ddecoder.decode_etc2a8(raw[pixels], size, size)
        image = Image.frombytes('RGBA', (size, size), data, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        file = out/f'wish-{name}.png'
        if check:
            with Image.open(file) as saved:
                assert image.size == saved.size and image.tobytes() == saved.tobytes(), str(file)
        else:
            image.save(file)
    sources = {k: sha256(raw[k]).hexdigest() for k in sorted(keys)}
    module = out/'wish.js'
    body = '// Extracted by tools/wish.py from 12.1.1.10. Times in seconds.\n'
    for name, value in [('wishArt', dict(flash=flash, crack=crack, variants=variants)), ('wishSources', sources)]:
        body += 'export const '+name+'='+json.dumps(value, separators=(',', ':'), allow_nan=False)+'\n'
    if check:
        assert module.read_text() == body, str(module)
    else:
        module.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_wish(args.apk, args.check)
