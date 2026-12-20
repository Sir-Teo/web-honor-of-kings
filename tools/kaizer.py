"""MoKai Blade Tempest and Invincible Warrior particle prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture,hero_material,hero_program,source,sources,Image,UnityPy,texture2ddecoder

def export_armor():
    shader,program=hero_program('193-suit/shader','118a5c20e3e1630c')
    props,links=hero_material(193,'193-suit/material','ebb436aed90e7460',shader)
    assert links==1
    for fragment in (b'_Time.xx * vec2(_Scroll2X, _Scroll2Y)',b'texture(_DissolveTex,',
                     b'.y * 0.899999976 + 0.0500000007',b'_HeroDissolve * 1.33000004',
                     b'(-_EdgeWidth)',b'(-u_xlat16_4.z) + 1.0',b'* _EdgeColor.xyz',b'{discard;}'):
        assert fragment in program
    tex,=UnityPy.load(source('193-suit/_DissolveTex','5c739f6f0e967700')).objects
    binding=dict(props.m_TexEnvs)['_DissolveTex']
    assert binding.m_Texture.m_PathID==tex.path_id
    info=tex.read()
    assert info.m_Name=='Hero_Dissolve_Mask'
    assert (info.m_Width,info.m_Height,info.m_TextureFormat,info.m_MipCount)==(128,128,47,1)
    sampling=info.m_TextureSettings
    assert (sampling.m_FilterMode,sampling.m_WrapU,sampling.m_WrapV,info.m_ColorSpace)==(1,0,0,1)
    # Detached resS. Use a provisional tiling noise stream with full green range.
    file='193-mask.png'
    data=source(file,'48bda6b01ad6184c')
    assert len(data)==info.m_StreamData.size==16384
    pixels=texture2ddecoder.decode_etc2a8(data,128,128)
    image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    assert image.getchannel('G').getextrema()==(0,255)
    image.convert('RGB').save(out/file)
    sources[file].update(texture=info.m_Name,match='provisional noise substitute')
    floats=dict(props.m_Floats)
    c=dict(props.m_Colors)['_EdgeColor']
    settings=dict(edge=[c.r,c.g,c.b],width=floats['_EdgeWidth'],
                  scroll=[floats['_Scroll2X'],floats['_Scroll2Y']])
    (out/'193-suit.js').write_text('export const suit='+json.dumps(settings,separators=(',',':'))+'\n')

def export_kaizer():
    export_armor()
    parts={}
    for name,prefab,mesh,material,tex in [
        ('cut','0da5cf1e7f4762ec','cd7463b2bf98c29e','ae7d3f627c2fd9a5','aa300547b8076aec'),
        ('armored','c043ac7a92354719','ef2485255d39eb86','670e2d04d5967780','2392b03d914689a1'),
        ('slash','fbd0a55ec97bcd41','6bb0233759a0f5fd','7482683226e9ae14','326f7ae26040f7ba'),
        ('arc','5127ba2aa3e5f652','200f1210b2799001','9148246fe354418c','053d82a9f7db956f'),
        ('coil','69c97f681b541bd0','ee3e99033cb27ea1','33f183db01847dab','c29653a0908f3570'),
        ('wind','69c97f681b541bd0','aea431397c1c7f6e','3462fd76264b0124','3bad7e38897fc3bf'),
        ('rise','69c97f681b541bd0','39f1bd804b2fedc1','d858523a4aaeffb5','50f406cdc28b9885'),
        ('pulse','ffef4bed4d822e9f','0924c840fbb6f0ef','12cff1780091b036','b570644dc7d29b01')
    ]:
        parts[name]=effect_mesh('kaizer/'+name,prefab,mesh,material,tex)
    (out/'kaizer.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('kaizer-arc.png','80fb3a53522eaa03',128,128)
    texture('kaizer-trail.png','ef21178c5dcb40e4',128,128)
    texture('kaizer-burst.png','f698efb6a483f41b',128,128)
