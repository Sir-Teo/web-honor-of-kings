"""Read the paired win_Simple / lose_Simple battle result prefabs."""
from struct import pack, unpack_from
from export import Image, MeshHandler, UnityPy, json, out, source, sources, texture2ddecoder


def objects(blob, kind):
    return [o for o in UnityPy.load(blob).objects if o.type.name == kind]


def fade():
    clip, = objects(source('ending/fade', '56e258e9c4aa3221'), 'AnimationClip')
    raw = clip.get_raw_data()
    assert raw[4:27] == b'UX_win_Simple_Fadein_01'
    # This legacy clip has only scalar material properties. Six packed
    # _TintColor.a curves are followed by constant RGB channels.
    _, count, channels, rate, start, _, words = unpack_from('<IIIffII', raw, 108)
    assert (count, channels, rate, start, words) == (17, 6, 60, 0, 68)
    assert unpack_from('<I', raw, 272)[0] == channels
    groups = [unpack_from('<ffI', raw, 276+12*i) for i in range(channels)]
    assert unpack_from('<I', raw, 468)[0] == channels
    p = 472
    curves = {}
    for _, _, tag in groups:
        size, = unpack_from('<I', raw, p)
        name = raw[p+4:p+4+size].decode()
        p += 4+(size+3)//4*4
        assert tag & 255 == 3
        curves[name] = []
    assert unpack_from('<I', raw, p)[0] == 48
    for i in range(channels):
        assert unpack_from('<ii', raw, p+4+8*i) == (i, -1)
        assert raw[736+48*i:757+48*i] == b'material._TintColor.a'
    for frame in range(count):
        bits, = unpack_from('<Q', raw, 136+8*frame)
        for values, (lo, step, tag) in zip(curves.values(), groups):
            width = tag >> 8
            values.append(round(lo+step*(bits & ((1 << width)-1)), 5))
            bits >>= width
    return clip.path_id, rate, curves


def export_end_banner():
    clip_id, rate, curves = fade()
    mesh, = objects(source('ending/plane', '3acee947681fde2e'), 'Mesh')
    h = MeshHandler(mesh.read(), version=(2022,3,5,1))
    h.process()
    # The plane's U runs from right to left. Mirroring in the prefab
    # restores the lettering and turns the left ornament into the right.
    for (x,y,z),(u,v) in zip(h.m_Vertices,h.m_UV0):
        assert abs(u-(.5-x/5))<.001 and abs(v-(.5+y/5))<.001 and abs(z)<.001
    records = {
        'victory':('4da00b3abfa39206', {
            'wing':('b3d1f2f201144e8c','6f18029cddb9b6a8','51b54e6863557b23'),
            'title':('7e22969cec054dca','0d9cc1a47fe67af9','5fd685802d922754')}),
        'defeat':('cb4cb097b9f7b3ee', {
            'wing':('a377072f919ff56e','7a69009da88f6f24','0fc7d31f7d87c62c'),
            'title':('de01b9bb8c9b7c38','ca51da0d98b26d9a','1d65903e2f003f09')})
    }
    data = {'rate':rate}
    for result,(key,assets) in records.items():
        prefab = source('ending/'+result, key)
        assert pack('<q', clip_id) in prefab
        ids = {}
        for role,(material,record,stream) in assets.items():
            prefix = 'ending/'+result+'-'+role
            mat = source(prefix+'/material', material)
            ids[role], = [o.path_id for o in objects(mat,'Material')]
            tex, = objects(source(prefix+'/texture',record),'Texture2D')
            assert pack('<q',tex.path_id) in mat
            t = tex.read()
            w = 512 if role=='wing' else 256
            assert (t.m_Width,t.m_Height,t.m_TextureFormat)==(w,w,47)
            raw = source(prefix+'/pixels',stream)
            sources[prefix+'/pixels']['match'] = 'visual'
            assert len(raw)==t.m_CompleteImageSize
            rgba = texture2ddecoder.decode_etc2a8(raw,w,w)
            image = Image.frombytes('RGBA',(w,w),rgba,'raw','BGRA')
            image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/f'ending-{result}-{role}.png')
        names = {o.path_id:o.read().m_Name for o in objects(prefab,'GameObject')}
        transforms = {t.m_GameObject.path_id:t for t in (o.read() for o in objects(prefab,'Transform'))}
        renderers = {unpack_from('<q',o.get_raw_data(),4)[0]:o.get_raw_data() for o in objects(prefab,'MeshRenderer')}
        group, = [tr for owner,tr in transforms.items() if owner not in renderers]
        parts = data[result] = []
        for o in objects(prefab,'MeshFilter'):
            f = o.read()
            assert f.m_Mesh.path_id == mesh.path_id
            owner = f.m_GameObject.path_id
            tr = transforms[owner]
            name = names[owner]
            role = 'title' if name.startswith('zi') else 'wing'
            assert pack('<q',ids[role]) in renderers[owner]
            assert abs(tr.m_LocalRotation.y) in (0,1)
            pos, scale = tr.m_LocalPosition, tr.m_LocalScale
            parts.append(dict(role=role,x=pos.x*group.m_LocalScale.x,y=-pos.y*group.m_LocalScale.y,
                              width=5*scale.x*group.m_LocalScale.x,height=5*scale.y*group.m_LocalScale.y,
                              mirror=tr.m_LocalRotation.y==0,alpha=curves[name]))
        assert len(parts)==3
        parts.sort(key=lambda p:(p['role']=='title',p['x']))
    (out/'ending.js').write_text('export const endingArt='+json.dumps(data, separators=(',',':'))+'\n')
