"""Read the generic return and fountain arrival effects from the supplied client."""
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc
from export import source,out,json,UnityPy,MeshHandler,Image,texture2ddecoder,rig,decode

def export_recall():
    # The LOD3 prefabs reference two static light meshes through MeshFilter.
    models={}
    for name,key in [('column','078b1139f5572693'),('lift','ea18c429b807f343')]:
        obj=next(o for o in UnityPy.load(source('recall/'+name,key)).objects if o.type.name=='Mesh')
        h=MeshHandler(obj.read(),version=(2022,3,5,1))
        h.process()
        def pack(rows):return [round(x,6) for row in rows for x in row]
        models[name]=dict(position=pack(h.m_Vertices),uv=pack(h.m_UV0),
            index=[i for group in h.get_triangles() for tri in group for i in tri])
    # Compatible vertical fade and light streak masks matched visually in the APK.
    data=source('recall-column.png','4b1c2435b9b8aacd')
    image=Image.frombytes('RGBA',(64,64),texture2ddecoder.decode_etc2a8(data,64,64),'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'recall-column.png')
    image=astc(source('recall-lift.png','d831a0d48af6b403'),128,128,(6,6))
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'recall-lift.png')
    effects={}
    for name,prefab,clip,paths in [
        ('channel','aeb9d5eefc499d9f','a9b3d061db11f424',{'column':'mod/zhuzi2','lift':'sheng4'}),
        ('arrival','01403d7833e5119a','b6ec2fc364b34c17',{'column':'zhuzi2'})]:
        nodes,_=rig(source('recall/'+name,prefab))
        nodes={node['name']:node for node in nodes.values()}
        def transform(n):
            return {key:nodes[n][key] for key in ('position','rotation','scale')}
        root=next(n for n in nodes if n.startswith('TongYong'))
        c=decode(source('recall/'+name+'-motion',clip),{},ui=True)
        offsets={}
        j=0
        for key,kind in c['tracks']:
            offsets[key]=j
            j+={'scalar':1,'scale':3}[kind]
        effect=effects[name]=dict(root=transform(root),rate=c['rate'],parts={})
        for model,path in paths.items():
            key=crc32(path.encode())
            # Material _TintColor.rgba and the lift's vertical UV offset.
            indices=[offsets[key,0x4100f6c6+(i<<28)] for i in range(4)]
            if model=='lift':indices.append(offsets[key,0x3686c589])
            frames=[[round(row[i],4) for i in indices] for row in c['rows']]
            effect['parts'][model]=dict(**transform(path.split('/')[-1]),frames=frames)
    (out/'recall.json').write_text(json.dumps(dict(models=models,effects=effects),separators=(',',':'))+'\n')
