"""Read named unit sprites from the APK's UI3D MiniMap atlas."""
import struct
from export import source, sources, out, UnityPy, Image, texture2ddecoder


def export_map_indicators():
    # These three sprites have separate streams outside MiniMap_Atlas.
    # Match the blue/red pair and the quarter-circle by dimensions and alpha.
    for label, meta, key in [
        ('Normal', 'f23804d0600b70df', 'ac79ccc83e7f21c9'),
        ('Red', 'ab8569e599f1c09d', '98a78c264a333d9a'),
        ('Circle', '5fc3ae7e6d5126c7', 'f7a0d3a245bfbe72'),
    ]:
        sprite = 'Map_Skill_Indicator_'+label
        objects = UnityPy.load(source(sprite, meta)).objects
        tex = next(o.read() for o in objects if o.type.name == 'Texture2D')
        assert tex.m_Name == sprite
        size = tex.m_Width, tex.m_Height
        file = 'map-aim-'+label.lower()+'.png'
        data = source(file, key)
        assert len(data) == tex.m_StreamData.size
        if label == 'Circle':
            assert tex.m_TextureFormat == 47 and size == (136, 136)
            pixels = texture2ddecoder.decode_etc2a8(data, *size)
            image = Image.frombytes('RGBA', size, pixels, 'raw', 'BGRA')
        else:
            assert tex.m_TextureFormat == 4 and size == (72, 29)
            image = Image.frombytes('RGBA', size, data)
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file].update(sprite=sprite, match='visual')


def export_map_units(atlas):
    meta = source('MiniMap_Atlas.prefab', '83b04b8c7160ae2a')
    def verify(name, key, *sprites):
        prefab = source(name, key)
        assert name.encode() in prefab
        marks = [o.get_raw_data() for o in UnityPy.load(prefab).objects if o.type.name == 'MonoBehaviour']
        for sprite in sprites:
            ref = struct.pack('<qI', -1060380616689393933, len(sprite))+sprite.encode()
            assert any(ref in data for data in marks), (name, sprite)
    verify('Map_ChuanSongDian', '10b66ea4c2a312e6', 'Icon_ChuanSongDian1')
    verify('Map_ChuanSongKou', 'e0e603c932180b99', 'Icon_ChuanSongKou')
    verify('Map_SupportCoin', '2157cc94d3102ef1', 'Icon_MiniMap_SupportCoin')
    names = {
        'support-coin': 'Icon_MiniMap_SupportCoin',
        'low-hp': 'bl_Hp2',
        'struck': 'img_map_HeroStruck',
        'troop-blue': 'friend', 'troop-red': 'enemy',
        'ring-green': 'Img_Map_GreenLoop', 'ring-yellow': 'Img_Map_YellowLoop',
        'vanguard': 'Icon_ZhuZaiXianFeng000',
        'shadow': 'Icon_AnYingXianFeng000',
        'tempest': 'Icon_FengBaoXianFeng000',
        'portal': 'Icon_ChuanSongKou',
        'exit': 'Icon_ChuanSongDian1',
        'exit-lit': 'Icon_ChuanSongDian2',
        'spirit-blue': 'Icon_shiyeguai',
        'spirit-red': 'Icon_shiyeguai_Enemy',
        'watch-blue': 'Icon_shiyedaoju',
        'watch-red': 'Icon_shiyedaoju_Enemy',
    }
    for name, sprite in {
        'overlord': 'xiaozhuzai', 'overlord-dark': 'Dalong2',
        'tyrant': 'Xiaolong', 'tyrant-dark': 'heianbaojun', 'storm': 'yuangubaojun',
    }.items():
        names[name+'-down'] = 'Icon_'+sprite+'_Dead'
    names['golem'] = 'Icon_XiaoGuai_1'
    names['wild'] = 'Icon_XiaoGuai_2'
    for side, team, tint, warning, dead, tower, base in [
        ('blue', 'Alice', 'Bule', 'bc3aff08ae371e4d', '394f78f8cb97709e', 'e6337f5f743b2f9c', '2cf52865be3646a5'),
        ('red', 'Enemy', 'Red', '7930e4cb8b18ae7a', '981283624ac84f0e', 'd503c4cee750cc54', 'e0c1816cb229ccd0'),
    ]:
        verify('Map_HeroLowHPWarning'+team, warning, names['low-hp'])
        # The static marker uses the older name. The animated prefab links
        # the actual X sprite in this atlas.
        verify('Map_HeroDeadMark'+team, dead, 'Img_Map_'+side.title()+'_Dead')
        names['fallen-'+side] = 'img_map_'+side+'die'
        verify('UI_VFX_XDT_siwang_'+side,'aff2f8291d76429b' if side=='blue' else '00eb828f92142732',
               names['fallen-'+side])
        for part, key in [('Tower', tower), ('Base', base)]:
            prefix = 'NewStyle_JGS_'+part+'_'+tint
            verify('Map_'+('Organ' if part=='Tower' else 'Base')+team, key, prefix, prefix+'_Outline')
            for shield in (['', '_Shield'] if part=='Tower' else ['']):
                label = ('shield' if shield else part.lower())+'-'+side
                for state in ('', '_Outline', '_Dying'):
                    names[state[1:].lower()+'-'+label if state else label] = prefix+shield+state
        names['cannon-'+side] = 'Img_Map_PaoChe_'+side
        names['siege-'+side] = 'Img_Map_PaoChe_Strengthen_'+side
        names['super-'+side] = 'Img_Map_ChaoJiBing_'+side
        names['ring-'+side] = 'Img_Map_'+side.title()+'Loop'
        names['hp-'+side] = 'Img_Map_'+side.title()+'Loop_Hp'
    for key, sprite in names.items():
        file = 'map-'+key+'.png'
        image, sources[file] = map_sprite(meta, atlas, sprite)
        if key.startswith('fallen-'):
            sources[file]['form'] = 'UI_VFX_XDT_siwang_'+key.split('-')[1]
        image.save(out/file)


def map_sprite(meta, atlas, sprite):
    """Decode packed UI3D UVs, including sprites stored on their side."""
    pos = meta.index(struct.pack('<I', len(sprite))+sprite.encode())
    uv = struct.unpack_from('<8f', meta, pos-36)
    x, y = uv[::2], uv[1::2]
    rect = tuple(round(v*atlas.width) for v in (min(x), 1-max(y), max(x), 1-min(y)))
    image = atlas.crop(rect)
    source = dict(atlas='MiniMap_Atlas', sprite=sprite, rect=rect)
    if x[0] > x[2]:
        assert y[0] > y[1] and x[0] == x[1]
        image = image.transpose(Image.Transpose.ROTATE_90)
        source['rotation'] = 90
    return image, source
