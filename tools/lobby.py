"""Extract the launch buttons from BtnCon and the LOD2 lobby atlas."""
from struct import pack
from export import Image, UnityPy, out, source, sources, texture2ddecoder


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
