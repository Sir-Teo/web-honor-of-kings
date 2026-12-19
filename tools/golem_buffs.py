"""Crystal meshes and linear yaw tracks from the 12.1.1.10 buff prefabs."""
from struct import pack
from effect_mesh import effect_mesh
from export import Image,UnityPy,decode,json,out,rig,source,sources,texture2ddecoder

def export_golem_buffs():
    data={}
    for key,prefab,mesh,material,texture,stream,animation in [
        ('crimson','c02d25c492dbb96b','dbd1d31d69ae1cb7','43bd2e22b1ece051','a2364f5f70cc41a2','72345494a098a9d6','f8b694986a5cf3ee'),
        ('azure','b4f591b966cade13','bb0db97809ee5bb0','2144136f53e0908a','9098642bc2aae2ec','534710092169afb5','723d53996039f4e3')
    ]:
        prefix=key+'-crystals'
        part=effect_mesh(prefix,prefab,mesh,material,texture)
        raw=source(prefix+'/prefab',prefab)
        nodes=rig(raw)[0]
        gem=next(n for n in nodes.values() if n['name']=='shuijing')
        nodes[nodes[gem['parent']]['parent']]['parent']='0'
        motion=source(prefix+'/AnimationClip',animation)
        obj=next(o for o in UnityPy.load(motion).objects if o.type.name=='AnimationClip')
        assert pack('<q',obj.path_id) in raw
        clip=decode(motion,nodes)
        assert clip['tracks']==[[gem['parent'],'euler']]
        # Both clips make one linear turn in opposite directions.
        rows=clip['rows']
        turn=rows[-1][1]
        assert abs(turn)==360 and len(rows)==1202 and clip['rate']==30
        assert all(x==z==0 and abs(y-turn*min(i/1200,1))<.001 for i,(x,y,z) in enumerate(rows))
        part.update(scale=gem['scale'],rotation=gem['rotation'],degreesPerSecond=turn/40)
        # Reuse the two prefab ground planes. The glow streams are visual
        # substitutes from the same package, selected by color and shape.
        red=key=='crimson'
        mat,tex,glow=('17423603a5204e5f','02c227c310132c5b','2b4e8a6e19a127b2') if red else (
            '8480591c161324fa','e6771c4c341ab44c','ea8d47ef385b104f')
        plane=effect_mesh(key+'-ground',prefab,'0dd89375ffc44218',mat,tex)
        node=next(n for n in nodes.values() if n['name']==('diguang_an' if red else 'fazhen'))
        plane.update(scale=node['scale'],rotation=node['rotation'])
        part['ground']=plane
        data[key]=part
        file=key+'-ground.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,glow),256,256)
        Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='substitute'
        tex=next(o.read() for o in UnityPy.load(source(prefix+'/Texture2D',texture)).objects if o.type.name=='Texture2D')
        file=prefix+'.png'
        pixels=source(file,stream)
        assert len(pixels)==tex.m_CompleteImageSize and tex.m_Width==tex.m_Height==256
        # Detached streams matched by the two crystal silhouettes in each UV map.
        converter={45:texture2ddecoder.decode_etc2,47:texture2ddecoder.decode_etc2a8}[tex.m_TextureFormat]
        image=Image.frombytes('RGBA',(256,256),converter(pixels,256,256),'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'
    (out/'golem-buffs.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
