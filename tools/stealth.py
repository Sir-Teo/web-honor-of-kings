"""Check both mobile stealth UI prefabs and export the detached eye artwork."""
from hashlib import sha256
from struct import pack

from export import Image, UnityPy, export_args, json, out, package_records, texture2ddecoder
from winter_particles import properties

keys = {
    '01-high': '4b342e32f9e9454f', '01-low': '730ff685416c3eef',
    '02-high': '5893a9374af3b783', '02-low': '08c4df275ac4f5a3',
    '01-material': '1f774f19ed82f7da', '02-material': '2b16e1b019042eaa',
    '01-texture': '7fe334f6cd28e276', '02-texture': '43364621f14aedeb',
    'hidden': 'a13ccec3536c0d40', 'visible': '2f521a1e9d9323ec',
}


def export_stealth(sources, apk=None, check=False):
    records = package_records({'0': set(keys.values())}, apk)
    manifest = {'stealth/'+name: dict(key=k, sha256=sha256(records[k]).hexdigest()) for name, k in keys.items()}

    def objects(name):
        return list(UnityPy.load(records[keys[name]]).objects)

    for number, owner in [('01', '01'), ('02', 'Particle System')]:
        mat, = objects(number+'-material')
        tex, = objects(number+'-texture')
        texture = tex.read()
        assert pack('<q', tex.path_id) in mat.get_raw_data()
        assert texture.m_Name == 'UI_FX_Yinshen_ty'+number
        assert (texture.m_Width, texture.m_Height, texture.m_TextureFormat) == (128, 128, 47)
        for tier in ('high', 'low'):
            nodes = properties(objects(number+'-'+tier))
            renderer = nodes[owner, 'ParticleSystemRenderer']
            assert pack('<q', mat.path_id) in renderer.get_raw_data()
            layer = nodes[owner, 'ParticleSystem'].read()
            assert layer.looping and layer.InitialModule.maxNumParticles == 1
            assert layer.InitialModule.startSpeed.scalar == 0 and not layer.SizeModule.enabled

    # The streams have no retained path to their texture metadata. Select
    # the two eye designs visually and assign their roles in the browser.
    for state in ('hidden', 'visible'):
        raw = records[keys[state]]
        assert len(raw) == 128*128
        pixels = texture2ddecoder.decode_etc2a8(raw, 128, 128)
        image = Image.frombytes('RGBA', (128, 128), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        file = out/('stealth-'+state+'.png')
        meta = manifest.pop('stealth/'+state)
        manifest[file.name] = dict(**meta, match='visual')
        if check:
            assert Image.open(file).convert('RGBA').tobytes() == image.tobytes()
        else:
            image.save(file)
    if check:
        for name, meta in manifest.items():
            assert sources[name] == meta, name
    else:
        sources.update(manifest)


if __name__ == '__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_stealth(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
