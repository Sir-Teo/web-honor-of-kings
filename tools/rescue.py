"""Extract and verify the two Redemption particle systems in both mobile quality tiers."""
from hashlib import sha256
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, particle_layer

# Detached streams are visual matches with the recorded format and size.
textures = {
    'core': ('33b597c48170644a', 'feab5aff2cd5ce28', 50),
    'pulse': ('f7dd8f15452c8265', 'a340ef7d91661984', 50),
    'halo': ('bb77cae98926cc5e', '2fb580d79d8be965', 47),
    'circle': ('5fbf75536dba5877', '882f0ed75ae26da2', 47),
    'light': ('d0b3725a4248eccf', '49cdbd307b958e32', 45),
    'noise': ('0c96a559de9133f1', '9e0345880c7dd7f2', 47),
    'mask': ('7c968631ae4cc0c1', '1367b3d4e115a351', 45),
}
keys = dict(cast='a2eaed2b70e2c257', castEco='e12a6769137b9d6e', shield='24294686f660e829',
            shieldEco='c679211794a72072', schemas='7e9a5d098c1ae3fa', mesh='915bf37a23c38bdb',
            core='66341f22f4f442ec', pulse='dc5d50b90e37070b', halo='d3062c58e15b1b7d',
            circle='ce360411dc4f3c68', light='6fbc4a94dda37fe3', shell='f452464726539acb')
for name, (header, pixels, _) in textures.items():
    keys[name+'Tex'] = header
    keys[name+'Pixels'] = pixels


def export_rescue(sources, apk=None, check=False):
    from unpack import values
    raw = package_records({'0': set(keys.values())}, apk)
    records = {name: raw[k] for name, k in keys.items()}
    manifest = {'rescue/'+n: dict(key=k, sha256=sha256(raw[k]).hexdigest())
                for n, k in keys.items() if not n.endswith('Pixels')}
    schema = {name: bytes(blob) for name, blob in values(records['schemas'])}
    images = {}

    def linked(name, ref):
        obj, = UnityPy.load(records[name]).objects
        assert obj.path_id == ref
        return obj.read(check_read=False)

    def texture(key, env):
        tex = linked(key+'Tex', env.m_Texture.path_id)
        _, stream, fmt = textures[key]
        blob = records[key+'Pixels']
        assert (tex.m_Width, tex.m_Height, tex.m_TextureFormat, tex.m_CompleteImageSize) == (128, 128, fmt, len(blob))
        if key in images:
            return
        if fmt == 50:
            rgba = texture2ddecoder.decode_astc(blob, 128, 128, 6, 6)
        elif fmt == 47:
            rgba = texture2ddecoder.decode_etc2a8(blob, 128, 128)
        else:
            rgba = texture2ddecoder.decode_etc2(blob, 128, 128)
        images[key] = Image.frombytes('RGBA', (128, 128), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        manifest['rescue-'+key+'.png'] = dict(key=stream, sha256=sha256(blob).hexdigest(), texture=tex.m_Name, match='visual')

    def read(kind, eco=False):
        raw = records[kind+('Eco' if eco else '')]
        cast = kind == 'cast'
        root = 'Jiuyuan_'+('kaiqi' if cast else 'hudun')+'_LOD'+('4' if eco else '3')
        names = {'glow2':'core', 'glow':'pulse', 'glow (1)':'halo'} if cast else {
            'Circle':'circle', 'glow':'light', 'wenli_01 (1)':'shell'}
        nodes = rig(raw)[0]
        parts = {}
        for path, obj, data in components(UnityPy.load(raw).objects, schema):
            if obj.type.name in ('ParticleSystem', 'ParticleSystemRenderer'):
                assert path.startswith(root+'/')
                parts.setdefault(path.split('/')[-1], {})[obj.type.name] = (obj, data)
        result = {}
        for name, part in parts.items():
            key = names[name]
            node = next(n for n in nodes.values() if n['name'] == name)
            pos, _ = effect_pose(nodes, node)
            renderer = part['ParticleSystemRenderer'][1]
            assert renderer['m_Enabled'] and renderer['m_RenderMode'] == (4 if key=='shell' else 0)
            ref, = {m['m_PathID'] for m in renderer['m_Materials'] if m['m_PathID']}
            props = linked(key, ref).m_SavedProperties
            env, floats = dict(props.m_TexEnvs), dict(props.m_Floats)
            tint = dict(props.m_Colors)['_TintColor']
            p = part['ParticleSystem'][0].read()
            init = p.InitialModule
            burst, = p.EmissionModule.m_Bursts
            assert (burst.time, burst.countCurve.scalar, p.looping, init.startSpeed.scalar) == (0, 1, False, 0)
            assert init.maxNumParticles == 1 and p.simulationSpeed == 1
            if p.SizeModule.enabled:
                layer = particle_layer(p)
            else:
                layer = dict(life=init.startLifetime.scalar, width=[[0,init.startSize.scalar,0,0]], **gradient_keys(p))
            rot = init.startRotation
            assert rot.minMaxState in (0, 3)
            layer.update(height=round(float(pos[1]), 5), delay=round(p.startDelay.scalar, 5),
                         angle=[rot.minScalar if rot.minMaxState else rot.scalar, rot.scalar])
            if key == 'shell':
                model = linked('mesh', renderer['m_Mesh']['m_PathID'])
                assert effect_geometry(model)[0] == json.loads((out/'shields.json').read_text())['models']['rescue']['mesh']
                texture('mask', env['_ColorMaskTex'])
                texture('noise', env['_MainTex'])
                gain = floats['_Level']
                layer.update(offset=env['_MainTex'].m_Offset.x)
            else:
                texture(key, env['_MainTex'])
                gain = floats['_TintColorMultiplier']
                layer.update(depthTest=floats['_ZTestMode'] != 8)
            layer.update(tint=[v*gain for v in (tint.r,tint.g,tint.b,tint.a)])
            result[key] = layer
        return result

    data = {**read('cast'), **read('shield')}
    assert read('cast', True) == {k:data[k] for k in ('core', 'pulse')}
    assert read('shield', True) == {'shell':data['shell']}
    assert set(images) == set(textures)
    body = json.dumps(data, separators=(',', ':'), allow_nan=False)
    path = out/'rescue.json'
    if check:
        assert path.read_text() == body
        for name, meta in manifest.items():
            assert sources[name] == meta, name
    else:
        path.write_text(body)
        sources.update(manifest)
    for name, image in images.items():
        file = out/('rescue-'+name+'.png')
        if check:
            assert Image.open(file).tobytes() == image.tobytes(), name
        else:
            image.save(file)


if __name__ == '__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_rescue(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
