"""Wuyan's dash, slam and Hurricane Hammer prefabs from 12.1.1.10."""
from struct import pack, unpack_from
from zlib import crc32
from effect_mesh import effect_mesh
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys


def dash_layer(prefab, mesh, material):
    blob=source('wuyan/dash/prefab',prefab)
    objects=list(UnityPy.load(blob).objects)
    owner,=[o.path_id for o in objects if o.type.name=='GameObject' and o.read().m_Name=='tuowei']
    node=next(n for n in rig(blob)[0].values() if n['name']=='tuowei')
    system,=[o for o in objects if o.type.name=='ParticleSystem']
    renderer,=[o for o in objects if o.type.name=='ParticleSystemRenderer']
    for o in (system,renderer):
        assert unpack_from('<q',o.get_raw_data(),4)[0]==owner
    def attached(role,key):
        record,=UnityPy.load(source('wuyan/dash/'+role,key)).objects
        assert pack('<q',record.path_id) in renderer.get_raw_data()
        return record
    attached('Mesh',mesh)
    props=attached('Material',material).read().m_SavedProperties
    tint=dict(props.m_Colors)['_TintColor']
    p=system.read()
    burst,=p.EmissionModule.m_Bursts
    init=p.InitialModule
    assert (burst.time,burst.countCurve.scalar,p.startDelay.scalar,p.simulationSpeed)==(0,1,0,1)
    assert not (p.looping or init.startSize.minMaxState or init.startSpeed.scalar or init.size3D
                or init.startLifetime.minMaxState or p.SizeModule.enabled or p.RotationModule.enabled)
    return dict(life=round(init.startLifetime.scalar,4),width=[[0,init.startSize.scalar]],
                rotation=node['rotation'],tint=[tint.r,tint.g,tint.b,tint.a],
                gain=dict(props.m_Floats)['_TintColorMultiplier'],**gradient_keys(p))


def hammer_center():
    # The low model lacks a socket on the head. Find the two broad end caps
    # of the hammer in Prop1 space, excluding the long handle and the grip.
    hero=json.loads((out/'117.json').read_text())
    body,=hero['parts']
    prop=next(i for i,k in enumerate(body['bones']) if hero['nodes'][k]['name']=='Bip001 Prop1')
    bind=body['bind'][prop]
    caps=[]
    for i,bone in enumerate(body['joints'][::4]):
        if bone!=prop:continue
        xyz=body['position'][3*i:3*i+3]+[1]
        point=[sum(a*b for a,b in zip(bind[j:j+4],xyz)) for j in (0,4,8)]
        if abs(point[0])>.5:caps.append(point)
    center=[round((min(axis)+max(axis))/2,6) for axis in zip(*caps)]
    assert len(center)==3 and 1.17<center[2]<1.2
    return center


def hammer_layers():
    prefix='wuyan/charge/'
    prefab=source(prefix+'prefab','c6e15e6b54a934f4')
    nodes={n['name']:n for n in rig(prefab)[0].values()}
    objects=list(UnityPy.load(prefab).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    def components(kind):
        return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==kind}
    renderers=components('ParticleSystemRenderer')
    def asset(name,key):
        obj,=UnityPy.load(source(prefix+name,key)).objects
        return obj
    mesh=asset('Mesh','b5edaf0f47275ce2')
    assert pack('<q',mesh.path_id) in renderers['chuizi'].get_raw_data()
    layers={}
    for name,obj in components('ParticleSystem').items():
        p=obj.read()
        init=p.InitialModule
        assert not p.looping and p.simulationSpeed==1 and init.startSpeed.scalar==0
        if name=='chuizi':
            material=asset('Material','07a9960535b66938')
            layer=dict(life=init.startLifetime.scalar,width=size_keys(p.SizeModule.curve,init.startSize.scalar))
            c=init.startColor.maxColor
            assert not (p.ColorModule.enabled or init.startColor.minMaxState or init.size3D)
            layer.update(color=[[0,c.r,c.g,c.b]],opacity=[[0,c.a]])
        else:
            assert name=='glow_1'
            material=asset('glow-material','de2d17d1cc188adc')
            texture=asset('glow-texture','dd92e8c1afa35446')
            assert pack('<q',texture.path_id) in material.get_raw_data()
            layer=particle_layer(p)
            assert init.size3D and not p.SizeModule.separateAxes
            layer['length']=size_keys(p.SizeModule.curve,init.startSizeY.scalar)
        assert pack('<q',material.path_id) in renderers[name].get_raw_data()
        props=material.read().m_SavedProperties
        color,gain=('_Color','_MMultiplier') if name=='chuizi' else ('_TintColor','_TintColorMultiplier')
        tint=dict(props.m_Colors)[color]
        layer['gain']=dict(props.m_Floats)[gain]
        layer['tint']=[tint.r,tint.g,tint.b,tint.a]
        layer['delay']=round(p.startDelay.scalar,4)
        layers[name]={**layer,**{k:nodes[name][k] for k in ('position','rotation','scale')}}
    return dict(center=hammer_center(),**layers)


def export_warnings():
    data={}
    for side,form,control,clip,mat,tex,pixels,fill in [
        ('ally','ce80373a1ca25cb0','d3c859af218efdbc','17fe50aae5e2c33d','5368de5d21c1ec91',
         'ccac973d9ebde5bb','f966ae7f0bd4a70d','f8a9465aeaaf12f7'),
        ('enemy','3e0157e66ccf0efd','7fe084b2cd837929','e2f6810bb071fdab','0e0967b79cb09299',
         '5d766e0f6fbd8432','a66777eaf4451704','db8c5d80a9371ce6')
    ]:
        prefix='wuyan/warning-'+side+'/'
        def obj(label,key):
            record,=UnityPy.load(source(prefix+label,key)).objects
            return record
        prefab=source(prefix+'prefab',form)
        nodes={n['name']:n for n in rig(prefab)[0].values()}
        objects=list(UnityPy.load(prefab).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        renderers={names[unpack_from('<q',o.get_raw_data(),4)[0]]:o.get_raw_data()
                   for o in objects if o.type.name=='MeshRenderer'}
        animator,=[o for o in objects if o.type.name=='Animator']
        controller=obj('controller',control)
        assert controller.path_id==unpack_from('<q',animator.get_raw_data(),32)[0]
        motion=source(prefix+'clip',clip)
        track,=UnityPy.load(motion).objects
        assert pack('<q',track.path_id) in controller.get_raw_data()
        anim=decode(motion,{},ui=True)
        assert anim['rate']==60 and len(anim['rows'])==52
        assert all(kind=='scalar' for _,kind in anim['tracks'])
        cols={key:i for i,(key,_) in enumerate(anim['tracks'])}
        layers={}
        for label,name,key in [('rim','yujing',mat),('fill','yujing_wenli',fill)]:
            material=obj(label,key)
            assert pack('<q',material.path_id) in renderers[name]
            props=material.read().m_SavedProperties
            if label=='rim':
                texture=obj('texture',tex)
                assert dict(props.m_TexEnvs)['_MainTex1'].m_Texture.path_id==texture.path_id
            path=crc32(name.encode())
            # Unity packs the material color channels into the top nibble.
            channels=[cols[path,(crc32(b'_Color')&0xfffffff)|(c<<28)] for c in range(4,8)]
            rgb=[anim['rows'][0][c] for c in channels[:3]]
            assert all([row[c] for c in channels[:3]]==rgb for row in anim['rows'])
            gain=dict(props.m_Floats)['_MMultiplier']
            layers[label]=dict(scale=round(nodes[name]['scale'][0],5),
                               tint=[round(n*gain,5) for n in rgb],
                               opacity=[row[channels[3]] for row in anim['rows']])

        # The rim mesh mirrors the upper-left quadrant four times. These
        # detached streams share the same two arcs in gold and red.
        record=texture.read()
        assert (record.m_Width,record.m_Height,record.m_TextureFormat)==(256,256,47)
        file='wuyan-'+side+'.png'
        raw=source(file,pixels)
        assert len(raw)==record.m_StreamData.size
        sources[file]['match']='visual'
        decoded=texture2ddecoder.decode_etc2a8(raw,256,256)
        image=Image.frombytes('RGBA',(256,256),decoded,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        assert image.getchannel('A').getbbox()==(0,0,241,241)
        image.save(out/file)
        data[side]=dict(rate=anim['rate'],file=file,**layers)
    (out/'wuyan-warning.js').write_text('export const warningClips='+json.dumps(data,separators=(',',':'))+'\n')

def export_wuyan():
    spin='fea1051e2c53941f'
    warning='ce80373a1ca25cb0'
    parts={}
    for name,prefab,mesh,material,texture in [
        ('dash','bf1a5e448d3ca651','af6573911d1f57bc','428e6f12504d820d','6e2e06a7bce98e78'),
        ('rim',warning,'64b92812f666825c','5368de5d21c1ec91','ccac973d9ebde5bb'),
        ('warning',warning,'07879bedf541a89c','f8a9465aeaaf12f7','ac31f42e3e03a1a8'),
        ('shock','b4162bdd262bd2bb','46dd083854cc92e8','a4f9b229b601b2ee','e035834e32f1371e'),
        ('ground',spin,'8915454e7b183918','a305bf44917d9b59','066ff524940619f1'),
        ('sweep',spin,'94b84b0206684f41','8110d9bdb34777d8','92bf3b37c076050d'),
        ('head',spin,'acf562537e578082','0ed9e89a5cb278c7','e180ea71131a958e'),
        ('charge','c6e15e6b54a934f4','b5edaf0f47275ce2','07a9960535b66938','df7e0cd2adf5808c')
    ]:
        parts[name]=effect_mesh('wuyan/'+name,prefab,mesh,material,texture,vertex_alpha=name=='dash')
        if name=='dash':
            parts[name]['layer']=dash_layer(prefab,mesh,material)
    parts['charge'].update(hammer_layers())
    (out/'wuyan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    export_warnings()
