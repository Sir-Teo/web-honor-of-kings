"""Extract the launch buttons from BtnCon and the LOD2 lobby atlas."""
import json
from struct import pack
from export import Image, MeshHandler, UnityPy, decode, out, source, sources, texture2ddecoder


def export_lobby():
    panel = source('lobby/panel', 'b3636f818171855a')
    atlas = source('lobby/atlas', 'f148cb6003c5d841')
    objects = list(UnityPy.load(atlas).objects)
    record, = [o for o in objects if o.type.name == 'Texture2D']
    texture = record.read()
    assert texture.m_Name == '003_Lobby_GroupCommon_Atlas_LOD2'
    assert (texture.m_Width, texture.m_Height, texture.m_TextureFormat) == (2048, 1024, 47)
    raw = source('lobby/pixels', '4e88ea595cf56b5d')
    sources['lobby/pixels']['match'] = 'visual'
    assert len(raw) == texture.m_CompleteImageSize
    rgba = texture2ddecoder.decode_etc2a8(raw, 2048, 1024)
    image = Image.frombytes('RGBA', (2048, 1024), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    sprites = {s.m_Name:s for s in (o.read() for o in objects if o.type.name == 'Sprite')}
    # Confirm both the original filename and the corresponding packed name
    # against this prefab. The texture stream is separate from its atlas.
    for file, name, alias, size in [
        ('title', 'Lobby_Btn_StartTextNew', 'Lboby_tBn_SatrtTxetNew', (158, 44)),
        ('line', 'Lobby_Img_LadderBtnNormal1', 'Lboby_mIg_LdadertBnNomral1', (102, 48)),
        ('feature', 'Img_Feature_BtnNorBg', 'Igm_FetaureB_tnNroBg', (162, 90)),
        ('caption', 'Lobby_Btn_PvpTextBg', 'Lboby_tBn_PpvTexBtg', (160, 88)),
    ]:
        assert (name+'.png').encode() in panel and alias.encode() in panel
        sprite = sprites[alias]
        assert sprite.m_RD.texture.path_id == record.path_id
        rect = sprite.m_Rect
        x, y, w, h = map(int, (rect.x, rect.y, rect.width, rect.height))
        assert (w, h) == size
        bounds = (x, image.height-y-h, x+w, image.height-y)
        filename = 'lobby-'+file+'.png'
        image.crop(bounds).save(out/filename)
        sources[filename] = dict(atlas='lobby/pixels', rect=bounds, sprite=name)

    # The gold backing is already exported with the other standalone sprites.
    bg = source('lobby/start', 'be6833016c080eb7')
    sprite, = [o for o in UnityPy.load(bg).objects if o.type.name == 'Sprite']
    assert pack('<q', sprite.path_id) in panel and sprite.read().m_Name == 'Lobby_Btn_StartBg'
    export_motion(panel)


def tracks(owner, key, name):
    """Read named curves only if the owning prefab references the animation."""
    raw = source('lobby/'+name, key)
    obj, = [o for o in UnityPy.load(raw).objects if o.type.name == 'AnimationClip']
    assert pack('<q', obj.path_id) in owner
    data = obj.get_raw_data()
    assert data[4:4+data[0]].decode() == name
    clip = decode(raw[obj.byte_start-144:], {}, ui=True)
    assert clip['rate'] == 60
    channels = {}
    column = 0
    for path, kind in clip['tracks']:
        if kind == 'scalar':
            channels[path] = [row[column] for row in clip['rows']]
        column += dict(scalar=1, quaternion=4).get(kind, 3)
    assert column == len(clip['rows'][0])
    return channels


def export_motion(panel):
    lobby = source('lobby/form', 'dbd0b22829b146c7')
    fade = tracks(lobby, '0989f997fb7aa0af', 'FadeIn')
    start = tracks(panel, 'c1f5e635f3f0df1d', 'UX_Form_Lobby_BtnCon_5v5Btn_Fadein_01')
    side = tracks(panel, '3d78dfafcffc4956', 'BtnCon_Ani')
    assert b'/Particle/UX_Form_Lobby_BtnCon_StartBtn_01.prefab' in panel
    prefab = source('lobby/start-fx', '53ba961e216dfb97')
    glow = tracks(prefab, '81e99716731c4a17', 'UX_Form_Lobby_BtnCon_StartBtn_01')
    # The final sample pads the end of the clip. The sweep loops at 4 seconds.
    assert len(glow['sg','material._MainTex1_ST.z']) == 242
    objects = list(UnityPy.load(prefab).objects)
    node, = [o.path_id for o in objects if o.type.name == 'GameObject' and o.read().m_Name == 'sg']
    rect, = [o.read() for o in objects if o.type.name == 'RectTransform' and o.read().m_GameObject.path_id == node]
    mesh, = [o.read() for o in objects if o.type.name == 'MeshFilter']
    assert mesh.m_GameObject.path_id == node and rect.m_LocalRotation.w == 1
    plane = source('lobby/plane', '0160705ef3ff8494')
    quad, = [o for o in UnityPy.load(plane).objects if o.type.name == 'Mesh']
    assert quad.path_id == mesh.m_Mesh.path_id
    geometry = MeshHandler(quad.read(), version=(2022,3,5,1))
    geometry.process()
    for (x,y,z),(u,v) in zip(geometry.m_Vertices, geometry.m_UV0):
        assert abs(x+.5-u)<.001 and abs(y+.5-v)<.001 and abs(z)<.001
    mat = source('lobby/line-material', '5ac32aad08e64e46')
    material, = [o for o in UnityPy.load(mat).objects if o.type.name == 'Material']
    renderer, = [o.get_raw_data() for o in objects if o.type.name == 'MeshRenderer']
    assert pack('<q', node) in renderer and pack('<q', material.path_id) in renderer
    texture = source('lobby/line-texture', 'b2e90bb0602a8741')
    tex, = [o for o in UnityPy.load(texture).objects if o.type.name == 'Texture2D']
    assert dict(material.read().m_SavedProperties.m_TexEnvs)['_MainTex1'].m_Texture.path_id == tex.path_id
    t = tex.read()
    assert (t.m_Width, t.m_Height, t.m_TextureFormat, t.m_TextureSettings.m_WrapU) == (128,128,47,1)
    # Detached ETC stream selected by the shape and colour of the streak.
    file = 'lobby-sweep.png'
    raw = source(file, '44bc673b96c1ed31')
    assert len(raw) == t.m_CompleteImageSize
    sources[file]['match'] = 'visual'
    pixels = texture2ddecoder.decode_etc2a8(raw, 128, 128)
    Image.frombytes('RGBA', (128,128), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    pos, scale = rect.m_AnchoredPosition, rect.m_LocalScale
    def fixed(axis):
        values = glow['sg','material._MainTex1_ST.'+axis]
        assert len(set(values)) == 1
        return values[0]
    data = dict(rate=60, profile=fade['Center/PlayerHead','m_AnchoredPosition.y'],
                nav=fade['Center/LobbyBottom','m_AnchoredPosition.y'],
                alpha=fade['Center/PlayerHead','m_Alpha'], panel=fade['Center/BtnCon','m_Alpha'],
                start=start['Button/UI_Lobby_BT_01','m_Color.a'],
                feature=side['PvpBtn/Button/root/content/cdnImage','m_Color.a'],
                sweep=glow['sg','material._MainTex1_ST.z'][:-1],
                glow=glow['di_glow','material._Color.a'][:-1],
                quad=[round(n,4) for n in (pos.x, pos.y, scale.x, scale.y)],
                uv=[fixed(axis) for axis in 'xyw'])
    assert data['alpha'] == fade['Center/LobbyBottom','m_Alpha']
    assert data['start'] == start['Button/Img_Glow/Text','m_Alpha']
    assert data['feature'] == side['PvpBtn/Button/root/title','m_Color.a']
    (out/'lobby-motion.js').write_text('export const lobbyMotion='+json.dumps(data,separators=(',',':'))+'\n')
