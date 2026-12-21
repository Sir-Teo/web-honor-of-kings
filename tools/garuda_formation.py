"""Garuda ground formation and shield. Resolve animation bindings relative to
each Animator, including the different starting rotations on mobile LOD4."""
from struct import pack
from zlib import crc32
from apk_fields import components
from effect_mesh import effect_geometry
from export import Image, UnityPy, decode, out, source, sources, texture2ddecoder


def asset(role,key):
    obj,=UnityPy.load(source('garuda/'+role,key)).objects
    return obj


def material(name,key,field,tex,pixels,size,match='visual'):
    mat=asset(name+'/material',key)
    label=name+'/texture'
    obj=asset(label,tex)
    props=mat.read().m_SavedProperties
    assert dict(props.m_TexEnvs)[field].m_Texture.path_id==obj.path_id
    record=obj.read()
    assert (record.m_Width,record.m_Height,record.m_TextureFormat,record.m_MipCount)==(*size,47,1)
    file='garuda-'+name+'.png'
    raw=source(file,pixels)
    assert len(raw)==record.m_StreamData.size
    sources[file].update(match=match,texture='garuda/'+label)
    rgba=texture2ddecoder.decode_etc2a8(raw,*size)
    Image.frombytes('RGBA',size,rgba,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    return mat.path_id


def animation(role,controller,clip,channels):
    control=asset(role+'/controller',controller)
    obj=asset(role+'/clip',clip)
    assert pack('<q',obj.path_id) in control.get_raw_data()
    motion=decode(bytes(144)+obj.get_raw_data(),{},ui=True)
    offsets={}
    i=0
    for (path,attr),kind in motion['tracks']:
        offsets[path,attr]=i
        i+={'position':3,'scale':3,'euler':3,'rotation':4,'scalar':1}[kind]
    assert i==len(motion['rows'][0])
    keep=[offsets[crc32(path.encode()),attr]+axis for path,attr,axis in channels]
    frames=[[round(row[i],5) for i in keep] for row in motion['rows']]
    return control.path_id,dict(rate=motion['rate'],frames=frames)


def read_prefab(name,key,controller,bindings):
    data=source('garuda/'+name,key)
    paths={}
    for path,obj,record in components(UnityPy.load(data).objects):
        paths.setdefault(path.split('/',1)[-1],{})[obj.type.name]=record
    def transform(path):
        tr=paths[path]['Transform']
        return {k:[round(x,6) for x in tr[field].values()] for k,field in
                [('p','m_LocalPosition'),('q','m_LocalRotation'),('s','m_LocalScale')]}
    if controller:
        assert any(item.get('Animator',{}).get('m_Controller',{}).get('m_PathID')==controller for item in paths.values())
    for path,(mesh,mat) in bindings.items():
        part=paths[path]
        if mesh:assert part['MeshFilter']['m_Mesh']['m_PathID']==mesh
        renderer=part['MeshRenderer' if mesh else 'ParticleSystemRenderer']
        assert mat in [v['m_PathID'] for v in renderer['m_Materials']]
    return paths,transform


def export_formation(models):
    meshes={}
    def geometry(name,key):
        obj=asset(name+'/mesh',key)
        part,_=effect_geometry(obj.read())
        if name in models:assert models[name]==part
        else:meshes[name]=part
        return obj.path_id

    # Only these three 256-square feather streams fit the corresponding
    # split UV islands. The smaller masks are APK substitutes.
    plane=geometry('crest','590ff3feeb488029')
    ally=material('crest','e763fbfa55efcdfc','_MainTex1','5ee01eb38cd7cd14','83c395d2f11ba37a',(256,256))
    enemy=material('hostile','bd7ad4284f44c177','_MainTex1','1e685defcc0bfc1d','87a4a57ff5835b29',(256,256))
    ground=(geometry('ground','1870d9d9ca18a4f6'),
            material('ground','16d5403144fd7f1c','_MainTex','fe2df04dec4beeeb','39ba696dcbd9cf53',(64,64),'substitute'))
    end=(geometry('remnant','a8e4c403fa587db2'),
         material('remnant','fb3c6e2fc9e910a3','_MainTex','bb442d07898c78d7','9cd6d302ce65d990',(128,128),'substitute'))
    rim=(geometry('rim','bb73f0bc09ca949a'),
         material('rim','fe593968acd3ac9c','_MainTex','87ac268675c5a49a','cba796b1b9d70a1e',(128,64),'substitute'))
    feather=asset('formation/gold','29bc2e905b76d8ee').path_id
    dart='ms/'+models['dart']['name']
    blades='ms/'+models['blades']['name']
    core={dart:(geometry('dart','866f5b40145d2168'),feather),blades:(geometry('blades','e1b1b6f093b6dbce'),feather)}
    paths={'dart':dart,'blades':blades,'crest':'fazhen/Plane003','ground':'fazhen/andi',
           'remnant':'fazhen/fazhen04','rim':'fazhen/EF_HOK_11000_mod_008'}
    alpha,tint,active=2108656497,1895888582,2086281974
    channels=[(dart,1,1),('ms',3,0),(dart,alpha,0),(blades,alpha,0),(paths['crest'],alpha,0),
              (paths['ground'],tint,0),(paths['rim'],tint,0),(paths['remnant'],tint,0)]
    channels.extend((paths['remnant'],tint-i*268435456,0) for i in (3,2,1))
    channels.extend((p,active,0) for p in ['ms',paths['crest'],paths['ground'],paths['rim'],paths['remnant']])
    result={'meshes':meshes,'poses':{},'clips':{}}
    root='yingzheng_skill02/'
    for side,ctl,clip,high,low in [
            ('ally','4a06a7fc987c3a87','fbbf9737c98b5a24','f8d3a70feadd7158','25935a8057ab4386'),
            ('enemy','256149a9571ad5ad','e8cda082fa465ebf','40d5c885920b9e5f','f3a69e01c1e58bd9')]:
        controller,track=animation('formation/'+side,ctl,clip,channels)
        result['clips'][side]=track
        for lod,key in enumerate((high,low),3):
            bindings={**core,paths['crest']:(plane,enemy if side=='enemy' else ally),paths['remnant']:end}
            if lod==3:
                bindings[paths['ground']]=ground
                if side=='enemy':bindings[paths['rim']]=rim
            label=side+str(lod)
            records,tr=read_prefab('formation/'+label,key,controller,{root+p:v for p,v in bindings.items()})
            pose={k:tr(root+p) for k,p in paths.items() if p in bindings}
            for k in ('dart','blades'):
                component=records[root+paths[k]]['MonoBehaviour']
                assert component['rotationSpeedX']==component['rotationSpeedY']==0
                pose[k]['spin']=component['rotationSpeedZ']
            pose['base']=tr(root[:-1])
            pose['floor']=tr(root+'fazhen')
            result['poses'][label]=pose
    result['blessing']=blessing(geometry)
    return result


def blessing(geometry):
    path='110_CPhgz_CJ_001'
    burst=(geometry('blessing','0ae4f2255819433b'),
           material('blessing','16b18545042bc12c','_MainTex','d24b3f94c00fdbde','c08f61109252fa11',(256,256)))
    glow=material('aura','50ed8b9402dae973','_MainTex','97493e9425d01324','88a1dbe05a159376',(128,128),'substitute')
    controller,track=animation('blessing','9e879c998c21e93c','5b39803f694a111a',
                               [(path,2326943603,0),(path,2086281974,0)])
    tiers=[]
    for lod,key,buff in [(3,'28e15d45faf5299d','a3a7fec9917707c9'),(4,'54129a364697ebd8','e0b876d1f2062fd7')]:
        _,tr=read_prefab('blessing/burst'+str(lod),key,controller,{'Ani/'+path:burst})
        anchor='hundun/anguang'
        records,shield=read_prefab('blessing/shield'+str(lod),buff,None,{anchor:(None,glow)})
        initial=records[anchor]['ParticleSystem']['InitialModule']
        color=initial['startColor']['maxColor']
        root,=[p for p in records if '/' not in p and p.startswith('JiaLouLuo_')]
        tiers.append(dict(burst=tr('Ani/'+path),base=tr('Ani'),size=round(initial['startSize']['scalar'],5),
                          rgb=[round(color[k]*255) for k in 'rgb'],height=shield(root)['p'][1]+shield('hundun')['p'][1]))
    assert tiers[0]==tiers[1]
    return dict(**tiers[0],clip=track)
