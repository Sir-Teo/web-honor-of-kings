"""Flash origin and arrival transforms and the ShanXian particle clip."""
from zlib import crc32
from export import decode,rig,json,source,out,Image,texture2ddecoder

def export_flash():
    def nodes(name,key):
        objects,_=rig(source('flash/'+name,key))
        return {obj['name']:obj for obj in objects.values()}
    origin=nodes('origin','a542e67bd7c8ae92')
    arrival=nodes('arrival','59ed44d96b1f5a7f')
    clip=decode(source('flash/clip','1d4fa317afa93340'),{},ui=True)
    offsets={}
    j=0
    for key,kind in clip['tracks']:
        offsets[key]=j
        j+={'scalar':1,'euler':3}[kind]
    # Local Z angle of lizi and the clip's material _TintColor alpha.
    rotation=offsets[crc32(b'lizi'),4]+2
    alpha=offsets[1113220787,0x7100f6c6]
    frames=[[row[rotation],row[alpha]] for row in clip['rows']]
    data=dict(rate=clip['rate'],frames=frames)
    for name,parts,parent,child in [('origin',origin,'shanxian','star'),
                                    ('arrival',arrival,'ShanXian_02_gt','lizi')]:
        transform=parts[parent]
        scale=transform['scale'][1]
        height=transform['position'][1]+parts[child]['position'][1]*scale
        data[name]=dict(height=round(height,4),scale=round(scale*parts[child]['scale'][1],4))
    (out/'flash.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    # Visually selected star and warm glow masks from the APK's ETC2 streams.
    for name,key in [('flash-star.png','074d6809758d6a3d'),('flash-glow.png','4f8120b43d738ead')]:
        pixels=texture2ddecoder.decode_etc2a8(source(name,key),128,128)
        image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
