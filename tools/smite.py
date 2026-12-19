"""Extract the Chengjie blade and its matching descent and fade curves."""
from effect_mesh import effect_mesh
from export import decode,json,out,source,texture

def export_smite():
    mesh=effect_mesh('smite','57902bb66525f573','fa6cb5c3a85732b7',
                     '36dd17dda4f2433e','ad30c2c0dfebea02')
    # Streamed ETC2 payload matched visually against the blade UV islands.
    texture('smite.png','b309f6c20130ecc1',128,128)
    clip=decode(source('smite/motion','729e13f4e04c278c'),{},ui=True)
    offsets={}
    j=0
    for key,kind in clip['tracks']:
        offsets[key]=j
        j+={'scalar':1,'position':3}[kind]
    height=offsets[0,1]+1
    alpha=offsets[0,0x7daf8b71]
    frames=[[row[height],row[alpha]] for row in clip['rows']]
    plane=effect_mesh('smite/light','6ec601a5fc6f9ebe','3d9b845d4f1b967b',
                      '38423780aa3fd947','b95a49cccbaae829')
    data=dict(mesh=mesh,plane=plane,rate=clip['rate'],frames=frames)
    (out/'smite.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
