"""Unity RGBCurve tracks and vertex hit response from 12.1.1.10."""
from struct import unpack_from
from export import UnityPy, hero_material, hero_program, json, out, source


def color_curves(label,key,name):
    obj, = UnityPy.load(source(label,key)).objects
    raw = obj.get_raw_data()
    assert obj.type.name=='MonoBehaviour' and raw[16:28].hex()=='010000000fd19dbbdf8236e3'
    n, = unpack_from('<I',raw,28)
    assert raw[32:32+n].decode()=='RGBCurve_'+name
    pos = 32+(n+3)//4*4
    channels = []
    for _ in 'rgba':
        count, = unpack_from('<I',raw,pos)
        pos += 4
        keys = []
        for _ in range(count):
            time,value,left,right,weighted = unpack_from('<4fI',raw,pos)
            assert not weighted and (not keys or time>keys[-1][0])
            keys.append([time,value,left,right])
            pos += 28
        assert keys and unpack_from('<3I',raw,pos)==(2,2,0)
        pos += 12
        channels.append(keys)
    assert len(raw)==pos+12 and unpack_from('<IfI',raw,pos)==(1,1.,1)
    return channels


def export_hurt():
    # Both diffuse and light-mapped materials apply a power to the
    # silhouette, tint it and square RGB before interpolation.
    for hero,material,key in [(105,'fac9fcd968409efd','6da128789fa09866'),
                              (537,'4e5d39705c9b1dcc','81a872d233f8a584'),
                              (110,'8a7bd46cd86c57ec','c80007369abf3adf'),
                              (193,'ebb436aed90e7460','118a5c20e3e1630c')]:
        label = f'hurt/{hero}'
        shader,program = hero_program(label+'/shader',key)
        hero_material(hero,label+'/material',material,shader)
        assert b'_HurtColor.w + 0.00100000005' in program
        assert b' * _HurtColor.xyz;' in program
        square = program.split(b' * _HurtColor.xyz;',1)[1].strip().split(b';',1)[0]
        a,b = square.split(b' = ')[1].split(b' * ')
        assert a==b and square.startswith(b'vs_TEXCOORD6.xyz')
    curves = {kind:color_curves('hurt/'+kind,key,name) for kind,key,name in [
        ('hero','8ec8b0e05cf6e0ef','Hurt_Hero'),
        ('unit','4a26dcea18206923','Hurt'),
        ('structure','2d8686a65f5934e9','Hurt_Organ')]}
    (out/'hurt.js').write_text('export const hurtCurves='+json.dumps(curves,separators=(',',':'))+'\n')
