"""Read the 5v5 death recap's damage palette and the shared watch panel sprites."""
from struct import pack, unpack_from
from export import Image, UnityPy, json, out, source, sources, texture2ddecoder


def object_name(obj):
    raw = obj.get_raw_data()
    offset = 8 + unpack_from('<I', raw)[0]*12
    size = unpack_from('<I', raw, offset)[0]
    return raw[offset+4:offset+4+size].decode()


def export_death_recap():
    panel = source('recap/prefab', '5eccbb734cbdba6f')
    watch = source('recap/watch', '75f71fd7070a4725')
    nodes = {o.path_id:o for o in UnityPy.load(panel).objects}
    colors = {}
    types = {'ImgDamge_physicalbg':'physical', 'ImgDamge_spellbg':'magic', 'ImgDamge_realbg':'true'}
    for obj in nodes.values():
        if obj.type.name != 'RectTransform':
            continue
        tr = obj.read()
        go = nodes[tr.m_GameObject.m_PathID]
        name = object_name(go)
        if name not in types or tr.m_SizeDelta.x != 186:
            continue
        parent = nodes[tr.m_Father.m_PathID].read()
        assert object_name(nodes[parent.m_GameObject.m_PathID]) == 'CircleImageGroup'
        assert parent.m_SizeDelta.x == parent.m_SizeDelta.y == 240
        data = go.get_raw_data()
        components = [nodes[unpack_from('<q', data, 8+i*12)[0]] for i in range(unpack_from('<I', data)[0])]
        graphic, = [o.get_raw_data() for o in components if o.type.name=='MonoBehaviour' and o.byte_size==512]
        rgb = bytes(round(f*255) for f in unpack_from('<3f', graphic, 44))
        colors[types[name]] = '#'+rgb.hex()
    assert len(colors) == 3
    (out/'recap.js').write_text('export const damageColors='+json.dumps(colors, sort_keys=True, separators=(',',':'))+'\n')

    # The compact watch panel references Circle2 once per damage type.
    # Its 186px ring also fits all three image rects in the full panel.
    for file, sprite, record, stream, width, height, fmt, prefab, count in [
        ('recap-ring', 'Battle_HeroDeadInfo_Circle2', 'f387e66ac1856252', '6975d0ee1b100617', 186,186,4,watch,3),
        ('recap-dial', 'Battle_HeroDeadInfo_CircleBg', 'cf6f7487bdc55008', 'a4f205bb361f2fd3', 240,240,47,panel,1),
        ('recap-meter', 'Battle_HeroDeadInfo_Valbg', 'bc5b4dba2e609613', '0d5b4d253f000dcf', 110,10,4,watch,3),
        ('recap-killer', 'Battle_Bg_DeadInfoBg2', '210a2925539473ea', '07fedc86f5af5d0f', 384,188,47,None,0)
    ]:
        objects = list(UnityPy.load(source(file+'/Texture2D', record)).objects)
        tex = next(o.read() for o in objects if o.type.name=='Texture2D')
        assert (tex.m_Name,tex.m_Width,tex.m_Height,tex.m_TextureFormat)==(sprite,width,height,fmt)
        if prefab:
            ref = next(o.path_id for o in objects if o.type.name=='Sprite')
            assert prefab.count(pack('<q',ref)) == count
        path = file+'.png'
        pixels = source(path,stream)
        assert len(pixels) == tex.m_CompleteImageSize
        if fmt == 47:
            rgba = texture2ddecoder.decode_etc2a8(pixels,width,height)
            img = Image.frombytes('RGBA',(width,height),rgba,'raw','BGRA')
        else:
            img = Image.frombytes('RGBA',(width,height),pixels)
        img.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/path)
        sources[path]['match'] = 'visual'
