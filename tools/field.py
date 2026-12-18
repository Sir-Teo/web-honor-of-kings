from export import root,export_heroes,out,source,texture,sources,UnityPy,MeshHandler,Image,texture2ddecoder,json

def export_field():
    export_heroes()
    for name,model,diffuse in [
        ('tower0','ac30aeadfe9188db','3f6da6aa0d9d9984'),
        ('tower1','aa86e6c37850b3a2','0ec5718d9c096b32'),
        ('base0','1dcdce602fcf3dd9','7b89c14b49d3b59c'),
        ('base1','e4364746764e1af3','0ec5718d9c096b32'),
        ('minion0','edc398b41f3a9f41','06256bd994335989'),
        ('minion1','0ea7e94fdc1c1084','41069363f3a18a3b'),
    ]:
        obj=next(o for o in UnityPy.load(source(name+'.json',model)).objects if o.type.name=='Mesh')
        m=obj.read()
        h=MeshHandler(m,version=(2022,3,5,1))
        h.process()
        def pack(rows):return [round(x,6) for row in rows for x in row]
        data=dict(position=pack(h.m_Vertices),uv=pack(h.m_UV0),index=[i for sub in h.get_triangles() for tri in sub for i in tri])
        (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':')))
        texture(name+'.png',diffuse,256,256)

    b=source('Battle_Atlas','64e7ea83760ecd5e')
    pixels=texture2ddecoder.decode_etc2a8(b,2048,2048)
    atlas=Image.frombytes('RGBA',(2048,2048),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    for name,rect in [('attack',(678,5,880,208)),('stick',(1140,1,1293,152)),('pause',(40,1197,110,1276)),('defeat',(888,121,1112,170))]:
        atlas.crop(rect).save(out/(name+'.png'))
        sources[name+'.png']=dict(atlas='Battle_Atlas',rect=rect)

if __name__=='__main__':
    export_field()
    (out/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')
