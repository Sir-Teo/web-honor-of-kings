"""Roaming equipment's single-bone coin and both clips from 12.1.1.10."""
from struct import pack
from UnityPy.export.Texture2DConverter import astc
from effect_mesh import effect_mesh
from export import Image,UnityPy,decode,json,out,source,sources

def export_lane_gold():
    prefab='098d0f703b0927cb'
    texture='490e8e75bb2cef1f'
    model,born=effect_mesh('lane-coin',prefab,'83eb9df5315d877f','8feedd843d18076a',texture,
        animation_root='jinbi_Lod Variant',clip_key='17b8d26ba5a681f7')
    motion=source('lane-coin/Idle','c55b38e4371e4bec')
    clip=next(o for o in UnityPy.load(motion).objects if o.type.name=='AnimationClip')
    assert pack('<q',clip.path_id) in source('lane-coin/prefab',prefab)
    idle=decode(motion,model['nodes'])
    part,=model['parts']
    bone,=part['bones']
    assert born['tracks']==[[bone,k] for k in ('quaternion','position','scale')]
    assert idle['tracks']==[[bone,k] for k in ('quaternion','scale')]
    assert born['rows'][-1][4:7]==[0,0,0]
    assert len(part['position'])==44*3
    model.update(born=born,idle=idle)
    (out/'lane-coin.json').write_text(json.dumps(model,separators=(',',':'),allow_nan=False)+'\n')

    # Both coin textures have identical 128-square ASTC payloads. Match the
    # circular embossed face above the rectangular rim to the mesh UVs.
    tex=next(o.read() for o in UnityPy.load(source('lane-coin/Texture2D',texture)).objects if o.type.name=='Texture2D')
    data=source('lane-coin.png','90095491c2a5fbfb')
    assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat)==(128,128,51)
    assert len(data)==tex.m_CompleteImageSize
    astc(data,128,128,(8,8)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'lane-coin.png')
    sources['lane-coin.png']['match']='visual'
