"""Angela's MeiLin ability prefabs from the EN battle package."""
from effect_mesh import effect_mesh
from flame_tracks import flame_tracks,guard_tracks
from struct import pack,unpack_from
from export import Image,UnityPy,texture2ddecoder,source,sources,out,json

def export_flames():
    parts={}
    for name,prefab,mesh,material,texture in [
        ('ball','04469114d6354981','df4062826df34f1a','48d99e1f9abbb203','e5de7fa797b48e5f'),
        ('vortex','512e1367a38ed2d8','c70f799af5f2a916','33a6f36481790f06','a84836b67a8c3fdd'),
        ('ring','512e1367a38ed2d8','8cdc16a45e6390a1','e7214571557e49f5','4084944c122c0175'),
        ('shield','e9b573079b37053f','73695a724180c906','14273829c6cfe82d','d4b9b7f446390d58'),
        ('shieldRim','a0642e45729b2db4','1e907ffd8c79297d','d3f56e6561635f74','d4b9b7f446390d58'),
        ('core','b25347f4609940b1','31fff194436c009c','dbd6edf1a9cfb0be','5bf9b07e29214abe'),
        ('beam','b25347f4609940b1','19658010aba59617','2ef0697abcd17fc8','e1e49928930f55f1')
    ]:
        parts[name]=effect_mesh('angela/'+name,prefab,mesh,material,texture,vertex_alpha=name=='vortex')
    parts['tracks']=flame_tracks()
    parts['guard']=guard_tracks()
    (out/'flames.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    export_burning()


def export_burning():
    def layer(name,material,texture):
        mat,=UnityPy.load(source(name+'/material',material)).objects
        tex,=UnityPy.load(source(name+'/texture',texture)).objects
        props=mat.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==tex.path_id
        return pack('<q',mat.path_id),tex.read(),dict(props.m_Colors)['_TintColor']

    main,tex,_=layer('angela/burning','b6bb223464b6ba34','3c6bc7846ee19208')
    # The glow uses the same texture as the level-up burst.
    light,_,tint=layer('angela/burning/glow','97b0b7c5e5f585ad','dd92e8c1afa35446')
    frames=[]
    for stack,key in enumerate([
        'fdce864c8f0bd082','79ff48090b62f69d','678ad29bd5eadf3f','055517e8b70513b3',
        '5d30fc1b2ff50b0e','e75e92285527d73e','a0b9af9ab24ffb44','91701e0aa3aef92f',
        'badf94d628606dcc','af64a0ad1dec3fc9'
    ],1):
        objects=list(UnityPy.load(source(f'angela/burning/{stack}',key)).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        assert f'Anqila_buff_{stack:02d}_LOD3' in names.values()
        def components(kind):
            return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o
                    for o in objects if o.type.name==kind}
        renderers=components('ParticleSystemRenderer')
        particles=components('ParticleSystem')
        assert main in renderers['01'].get_raw_data()
        p=particles['01'].read()
        uv=p.UVModule
        assert uv.enabled and uv.startFrame.scalar==0 and uv.frameOverTime.minMaxState==0
        pos=components('Transform')['01'].read().m_LocalPosition
        layout=dict(cols=uv.tilesX,rows=uv.tilesY,x=round(pos.x,4),height=round(pos.y,4),
                    size=p.InitialModule.startSize.scalar)
        if stack==1: art=layout
        assert layout==art
        frames.append(int(uv.frameOverTime.scalar*uv.tilesX*uv.tilesY))
    assert frames==[0,1,2,3,4,5,6,7,8,10]
    assert light in renderers['glow'].get_raw_data()
    glow=particles['glow'].read().InitialModule
    art.update(frames=frames,glow=dict(size=round(glow.startSize.scalar,4),
               opacity=round(glow.startColor.maxColor.a,4),
               rgb=[min(255,round(510*c)) for c in (tint.r,tint.g,tint.b)]))
    assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat)==(256,256,47)
    raw=source('burning.png','6404ec05f6c8399c')
    sources['burning.png']['match']='visual'
    assert len(raw)==tex.m_CompleteImageSize
    pixels=texture2ddecoder.decode_etc2a8(raw,256,256)
    image=Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'burning.png')
    (out/'burning.js').write_text('export const burningArt='+json.dumps(art,separators=(',',':'))+'\n')
