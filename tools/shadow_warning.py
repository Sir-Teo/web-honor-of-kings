"""Gao Changgong's three-layer proximity indicator in the supplied APK."""
from struct import pack, unpack_from
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc
from export import Image, MeshHandler, UnityPy, json, out, source, sources


def visibility(blob, names):
    # A streamed clip with three stepped GameObject activation curves.
    clip, = UnityPy.load(blob).objects
    raw = clip.get_raw_data()
    assert raw[4:26] == b'LanLingWang_YuJing_007'
    assert unpack_from('<I', raw, 2604)[0] == len(names)
    for i, name in enumerate(names):
        assert unpack_from('<7I', raw, 2608+i*28) == (
            crc32(name.encode()), crc32(b'm_IsActive'), 0, 0, 0, 1, 0)
    words, = unpack_from('<I', raw, 1456)
    pos = 1460
    end = pos + 4*words
    frames = []
    while pos < end:
        time, count = unpack_from('<fI', raw, pos)
        pos += 8
        for _ in range(count):
            index, a, b, c, value = unpack_from('<I4f', raw, pos)
            assert a == b == c == 0 and value in (0, 1)
            if time >= 0:
                frames.append((index, round(time, 5), value))
            pos += 20
    assert pos == end and frames[:3] == [(i, 0, 1) for i in range(3)]
    assert len(frames) == 5 and all(i == 2 and value == 0 for i, _, value in frames[3:])
    return frames[3][1]


def export_shadow_warning():
    prefix = 'shadow-warning/'
    data = source(prefix+'prefab', '49c3a00bfb3629f2')
    objects = list(UnityPy.load(data).objects)
    owners = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    assert 'LanLingWang_buff01_Up07_LOD3' in owners.values()
    mesh, = UnityPy.load(source(prefix+'quad','86cbea1d1430ef54')).objects
    h = MeshHandler(mesh.read(), version=(2022,3,5,1))
    h.process()
    assert len(h.m_Vertices)==4
    # The parent rotates 180 degrees, cancelling the plane's reversed U.
    for (x,y,z),(u,v) in zip(h.m_Vertices,h.m_UV0):
        assert abs(u-(.5-x))<.001 and abs(v-(.5+y))<.001
    renderers = {}
    for o in objects:
        if o.type.name=='MeshFilter':
            assert o.read().m_Mesh.path_id == mesh.path_id
        if o.type.name=='MeshRenderer':
            raw = o.get_raw_data()
            renderers[owners[unpack_from('<q', raw, 4)[0]]] = raw
    layers = [
        ('andi', 'base', '157e2d12a7897d07', 'f7d3c24a45d02f2e', 'b6832e3f64905193'),
        ('liuguang', 'fill', '521246f4c057cea0', 'f7ef0000452bbe38', '35544fcfc7ae6f7e'),
        ('miaobian', 'outline', 'f269ec8e60aa1c42', '4c591a56dea04f3a', '00a4948152dd1bb7'),
    ]
    config = dict(flash=visibility(source(prefix+'clip','6ab824beb81e0b50'),[s[0] for s in layers]))
    for name, key, material, texture, pixels in layers:
        label = prefix+key
        mat, = UnityPy.load(source(label+'/material',material)).objects
        assert pack('<q', mat.path_id) in renderers[name]
        props = mat.read().m_SavedProperties
        tex, = UnityPy.load(source(label+'/texture',texture)).objects
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
        t = tex.read()
        assert (t.m_Width,t.m_Height,t.m_TextureFormat)==(64,64,50)
        file = 'shadow-warning-'+key+'.png'
        raw = source(file,pixels)
        assert len(raw)==t.m_CompleteImageSize==1936
        sources[file]['match']='visual'
        image = astc(raw,64,64,(6,6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        image.save(out/file)
        color = dict(props.m_Colors)['_TintColor']
        config[key] = [round(v*255) for v in (color.r,color.g,color.b,color.a)]
    (out/'shadow-warning.js').write_text('export const warningArt='+json.dumps(config)+'\n')
