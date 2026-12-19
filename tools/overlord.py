"""Animated Overlord reward from the 12.1.1.10 battle effects."""
from effect_mesh import effect_mesh
from export import out,json,source,Image,texture2ddecoder

def export_overlord_buff():
    body,clip=effect_mesh('overlord-buff','8d15f8ddff8c8e94','d755ac7aa5249174',
        '9f1761436d9ffa81','de45e7878c2befef',animation_root='shuanglong_zhuzaiBUFF_mesh_01')
    assert len(clip['tracks'])==74 and len(clip['rows'])==122
    for name,data in [('overlord-buff',body),('overlord-buff-rise',clip)]:
        (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    # Adapt a purple energy stream from this release. The prefab references
    # the texture metadata but a corresponding stream key is unconfirmed.
    name='overlord-buff-body.png'
    pixels=texture2ddecoder.decode_etc2a8(source(name,'dea20fdc4caeef16'),128,128)
    image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
