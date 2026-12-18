"""Export APK textures and compressed meshes into the web client."""
import hashlib
import json
from pathlib import Path

import texture2ddecoder
import UnityPy
from PIL import Image
from UnityPy.files.SerializedFile import SerializedType
from UnityPy.helpers.MeshHelper import MeshHandler

root = Path('.work/raw/0')
out = Path('web/assets')
out.mkdir(exist_ok=True, parents=True)
sources = {}

# Stream keys identified from decoded ETC contact sheets. The large portraits
# were matched against the inline 30xxx00 Texture2D icons in the same release.
heroes = {
    105: ('e82447cbfa0162c9', 'e011c872723eeff0', '939bebfb21d44e94'),
    142: ('c6ec6bcfd4648fdc', '26836541743889ca', '2675c13e340952b1'),
    166: ('f31aaccec1a5fd15', 'aee9a2c07ce312e5', 'bbcd643009eb5664'),
    169: ('d068bc8902747689', '89eff349bb1d34f0', 'ff4899e34d1a18ef'),
    174: ('dd794c16efd796fc', '0fd2168efd212c92', 'de9828ec0c5faa94'),
    538: ('fd87a1598f29c532', '757154d407d19338', 'dd5158d0af731293'),
}

def source(name,key):
    data=(root/key).read_bytes()
    sources[name]=dict(key=key,sha256=hashlib.sha256(data).hexdigest())
    return data

def texture(name,key,w,h):
    data=source(name,key)
    assert len(data)==w*h//2
    pixels=texture2ddecoder.decode_etc2(data,w,h)
    image=Image.frombytes('RGBA',(w,h),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/name)

# This build omits type tree nodes but still writes the dependencies.
original=SerializedType.__init__
def read_type(self,reader,file,ref):
    enabled=file._enable_type_tree
    file._enable_type_tree=False
    try:
        original(self,reader,file,ref)
    finally:
        file._enable_type_tree=enabled
    if enabled:
        reader.read_int_array()
SerializedType.__init__=read_type

def mesh(name,key):
    parts=[]
    for obj in UnityPy.load(source(name,key)).objects:
        if obj.type.name!='Mesh':continue
        m=obj.read()
        h=MeshHandler(m,version=(2022,3,5,1))
        h.process()
        def pack(rows):
            return [round(x,6) for row in rows for x in row]
        indices=[i for group in h.get_triangles() for tri in group for i in tri]
        assert len(h.m_Vertices)==len(h.m_UV0) and max(indices)<len(h.m_Vertices)
        parts.append(dict(name=m.m_Name,position=pack(h.m_Vertices),uv=pack(h.m_UV0),index=indices))
        print(m.m_Name,len(h.m_Vertices),len(indices)//3,[(round(min(v),2),round(max(v),2)) for v in zip(*h.m_Vertices)])
    assert parts
    (out/name).write_text(json.dumps(parts,separators=(',',':')))

for hero,(portrait,diffuse,model) in heroes.items():
    texture(f'{hero}.png',portrait,180,280)
    texture(f'{hero}-body.png',diffuse,256,256)
    mesh(f'{hero}.json',model)
for name,key in [('gorge','bcc995552e304a9f'),('draft','5fdac7de2d8d2590'),('sky','1fece6c9ed60d48c')]:
    texture(name+'.png',key,1024,1024)
(out/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')
