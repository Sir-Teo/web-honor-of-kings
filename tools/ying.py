"""YunYing battle particle meshes from the EN package."""
from struct import pack, unpack_from
from zlib import crc32
from effect_mesh import effect_mesh
from export import source, UnityPy, rig, decode, out, json, hip_travel, Image, sources, texture2ddecoder
from level_up import particle_layer, size_keys


def export_will():
    def read(name,key):
        obj,=UnityPy.load(source('ying/will/'+name,key)).objects
        return obj
    mat=read('material','82761f88105c249b')
    tex=read('atlas','fc1a403a2efadf01')
    flash=read('flash','c01d3adf12f06c3f')
    assert dict(mat.read().m_SavedProperties.m_TexEnvs)['_MainTex1'].m_Texture.m_PathID==tex.path_id
    atlas=tex.read()
    assert (atlas.m_Name,atlas.m_TextureFormat,atlas.m_Width,atlas.m_Height)==('tubiao_van_01b',47,256,256)
    icons=[]
    for stack,keys in enumerate([('87616e15b52382e9','dac1c926c8c9676b'),
                                 ('12d0208600d8a29a','943ecea5c6829bea'),
                                 ('cb3bc731795cb350','b56f8170c7306ccc')],1):
        for lod,key in enumerate(keys,3):
            prefab=source('ying/will/%d-lod%d'%(stack,lod),key)
            objects=list(UnityPy.load(prefab).objects)
            names={o.read().m_Name:o.path_id for o in objects if o.type.name=='GameObject'}
            assert 'YunYing_beidong_buff%02d_LOD%d'%(stack,lod) in names
            def particle(name,material):
                owner=names[name]
                parts={o.type.name:o for o in objects if o.type.name.startswith('ParticleSystem') and
                       unpack_from('<q',o.get_raw_data(),4)[0]==owner}
                assert pack('<q',material.path_id) in parts['ParticleSystemRenderer'].get_raw_data()
                return parts['ParticleSystem'].read()
            p=particle('Particle System',mat)
            uv=p.UVModule
            assert (uv.enabled,uv.tilesX,uv.tilesY,uv.frameOverTime.minMaxState)==(True,2,2,0)
            assert p.looping and p.InitialModule.maxNumParticles==1 and p.InitialModule.startLifetime.scalar==5
            assert p.SizeModule.enabled and not p.SizeModule.separateAxes
            frame=uv.frameOverTime.scalar*4
            assert frame==stack-1
            width=size_keys(p.SizeModule.curve,p.InitialModule.startSize.scalar)
            icon=dict(frame=int(frame),delay=round(p.startDelay.scalar,4))
            if not icons:
                curve=width
            assert width==curve
            if lod==3:
                glow=particle('Particle System (2)',flash)
                assert not glow.looping and glow.startDelay.scalar==0
                icons.append(dict(**icon,glow=particle_layer(glow)))
            else:
                assert 'Particle System (2)' not in names
                assert all(icons[-1][k]==v for k,v in icon.items())
    file='spear-will.png'
    stream=source(file,'851c0bc0b763b96b')
    assert len(stream)==atlas.m_StreamData.size
    sources[file].update(match='visual',texture=atlas.m_Name)
    pixels=texture2ddecoder.decode_etc2a8(stream,256,256)
    Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    data=dict(icons=icons,curve=curve,life=p.InitialModule.startLifetime.scalar)
    (out/'spear-will.js').write_text('export const willArt='+json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')


def starburn():
    # FE_01 activates four child animators. Three carry a knife. The fourth
    # carries the delayed flash, with another flash directly under FE_01.
    prefix='ying/starburn/'
    prefab=source(prefix+'prefab','4cd1839d1e3e5c2f')
    nodes=rig(prefab)[0]
    objects=list(UnityPy.load(prefab).objects)
    owners={o.read().m_GameObject.m_PathID:str(o.path_id) for o in objects if o.type.name=='Transform'}
    def components(kind):
        return {owners[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==kind}
    def read(label,key):
        o,=UnityPy.load(source(prefix+label,key)).objects
        return o
    def uses(o,reference):
        assert pack('<q',reference.path_id) in o.get_raw_data()
    def animation(label,controller,key,parents):
        ctrl=read(label+'/controller',controller)
        clip=read(label+'/clip',key)
        uses(ctrl,clip)
        for parent in parents:uses(animators[parent],ctrl)
        return decode(bytes(144)+clip.get_raw_data(),{},ui=True)
    def transform(node):
        return {k:node[k] for k in ('position','rotation','scale')}
    animators=components('Animator')
    root,=[k for k in animators if nodes[k]['name']=='FE_01']
    parents=[k for k in animators if nodes[k]['parent']==root]
    assert len(parents)==4
    group=animation('group','984a198b4af3ebf2','1fac7a8bed9edf04',[root])
    clip=animation('blade','7d4a8a2e8f4079c9','7ed4c0d12c2c87fe',parents)
    assert (group['rate'],len(group['rows']),clip['rate'],len(clip['rows']))==(60,36,30,20)
    switches={path:i for i,((path,prop),_) in enumerate(group['tracks']) if prop==crc32(b'm_IsActive')}
    def activation(parent):
        col=switches[crc32(nodes[parent]['name'].encode())]
        on=[i for i,row in enumerate(group['rows']) if row[col]]
        assert on==list(range(on[0],len(group['rows'])))
        return on[0]
    # Convert Unity's packed vector channels to a compact, sampled track.
    prop={}
    offset=0
    for (path,attr),kind in clip['tracks']:
        if path==crc32(b'Knife_CPxs_kx_006x'):
            assert kind=='scalar'
            prop[attr]=offset
        if path==0 and kind=='scale':scale=offset
        offset+=3 if kind=='scale' else 1
    def vector(name,start):
        return [prop[(crc32(name)&0xfffffff)|(n<<28)] for n in range(start,start+4)]
    tint=vector(b'_TintColor',4)
    uv=vector(b'_MainTex_ST',0)
    assert all(r[scale]==r[scale+1]==r[scale+2] and r[uv[0]]==1 and r[uv[2]]==0 for r in clip['rows'])
    frames=[[r[i] for i in (scale,*tint,uv[1],uv[3])] for r in clip['rows']]
    material=read('blade/material','243bc3b7f68317a7')
    gain=dict(material.read().m_SavedProperties.m_Floats)['_TintColorMultiplier']
    meshes={name:read('blade/'+name,key) for name,key in [('cut','32ed4632a0064fad'),('spin','f280d566a082250a')]}
    blades=[]
    for key,mesh in components('MeshFilter').items():
        node=nodes[key]
        parent=node['parent']
        assert node['name']=='Knife_CPxs_kx_006x' and parent in parents
        uses(components('MeshRenderer')[key],material)
        style,=[name for name,obj in meshes.items() if pack('<q',obj.path_id) in mesh.get_raw_data()]
        blades.append(dict(parent=transform(nodes[parent]),child=transform(node),frame=activation(parent),style=style))
    blades.sort(key=lambda b:b['frame'])
    assert [b['frame'] for b in blades]==[2,5,10]

    flash=effect_mesh(prefix+'flare','4cd1839d1e3e5c2f','03447f54f1a8c37e','f1ce27b8035eae3a','7eef346f6c86e99e',vertex_alpha=True)
    flare=read('flare/Mesh','03447f54f1a8c37e')
    mat=read('flare/Material','f1ce27b8035eae3a')
    pulses=[]
    for key,emitter in components('ParticleSystem').items():
        renderer=components('ParticleSystemRenderer')[key]
        uses(renderer,flare)
        uses(renderer,mat)
        node=nodes[key]
        parent=node['parent']
        assert node['name']=='jinxian'
        p=emitter.read()
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.InitialModule.startSpeed.scalar)==(0,1,1,0)
        assert not (p.looping or p.RotationModule.enabled)
        pulses.append(dict(child=transform(node),parent=None if parent==root else transform(nodes[parent]),
                           frame=0 if parent==root else activation(parent),delay=round(p.startDelay.scalar,4),
                           **particle_layer(p)))
    pulses.sort(key=lambda b:b['frame'])
    assert [p['frame'] for p in pulses]==[0,20]
    return dict(root=transform(nodes[root]),rate=group['rate'],bladeRate=clip['rate'],frames=frames,
                gain=gain,blades=blades,flash=flash,pulses=pulses)



def charge_trail_asset(read_source=source, schemas=None, hold=None):
    from apk_fields import components, fields
    from skill_actions import Action, ATTACH, text

    key = 'd9705e402b1462bb'
    if hold is None:
        hold = Action('a431d97bf674a7e4')
    (at, duration, attachment), = hold.events(ATTACH)
    assert at == 0 and duration == hold.duration and text(attachment[8]).endswith('YunYing_attack_spell02_buff02.prefab')
    prefix = 'ying/charge/'
    def read(name, key, kind):
        return next(o for o in UnityPy.load(read_source(prefix+name, key)).objects if o.type.name == kind)

    # The 30 Hz controller animates only a separate mesh material. The two
    # trail sockets are fixed to the caster's coordinate system.
    prefab = read_source(prefix+'prefab', key)
    base = 'YunYing_attack_spell02_buff02_LOD3/ani'
    parts = {(path, obj.type.name): data for path, obj, data in components(UnityPy.load(prefab).objects, schemas)}
    ctrl = read('controller', '6761bc7cd53d7f90', 'AnimatorController')
    anim = read('clip', '40021e9e52542ac8', 'AnimationClip')
    assert parts[base, 'Animator']['m_Controller']['m_PathID'] == ctrl.path_id
    assert [p.path_id for p in ctrl.read(check_read=False).m_AnimationClips if p.path_id] == [anim.path_id]
    tracks = fields(anim, schemas)['m_ClipBindingConstant']['genericBindings']
    assert len(tracks) == 4 and all(p['path'] == crc32(b'wzt_tuowei02_RM') and p['typeID'] == 23 for p in tracks)
    for path in (base, base+'/1'):
        tr = parts[path, 'Transform']
        assert all(x == 0 for x in tr['m_LocalPosition'].values())
        assert all(x == 1 for x in tr['m_LocalScale'].values()) and tr['m_LocalRotation']['w'] == 1

    layers = []
    for name, material, texture in [('tuowei', 'caf81b87587fa4f5', '3bad7e38897fc3bf'),
                                    ('trail_03', '33755e8781a963b2', 'b2fc175ce0101b8c')]:
        path = base+'/1/'+name
        pos = parts[path, 'Transform']['m_LocalPosition']
        renderer = parts[path, 'TrailRenderer']
        mat = read(name+'/material', material, 'Material')
        tex = read(name+'/texture', texture, 'Texture2D')
        assert renderer['m_Materials'][0]['m_PathID'] == mat.path_id
        props = mat.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
        tint = dict(props.m_Colors)['_TintColor']
        p = renderer['m_Parameters']
        grad = p['colorGradient']
        assert p['textureMode'] == p['alignment'] == grad['m_Mode'] == 0
        width = []
        for row in p['widthCurve']['m_Curve']:
            assert not row['weightedMode']
            width.append([row['time'], *[row[k]*p['widthMultiplier'] for k in ('value','inSlope','outSlope')]])
        rgb = [[grad[f'ctime{i}']/65535, *[grad[f'key{i}'][k] for k in 'rgb']] for i in range(grad['m_NumColorKeys'])]
        alpha = [[grad[f'atime{i}']/65535, grad[f'key{i}']['a']] for i in range(grad['m_NumAlphaKeys'])]
        layers.append(dict(name=name, offset=[round(pos[k], 5) for k in 'xyz'],
                           step=round(renderer['m_MinVertexDistance'], 5), texture=tex.read().m_Name,
                           tint=[round(getattr(tint, k), 6) for k in 'rgba'],
                           trail=dict(life=round(renderer['m_Time'], 5), width=width, color=rgb, opacity=alpha)))
    return 'export const chargeTrails='+json.dumps(layers, separators=(',', ':'), allow_nan=False)+'\n'


def export_spears():
    export_will()
    (out/'charge-trails.js').write_text(charge_trail_asset())
    # Spell2_2 reaches the forward hip extreme at 5. The spear follows at 6.
    path=hip_travel(538,'Spell2_2',6)
    assert path[:2]==[0,0] and path[4]<path[5]==path[6]==1
    (out/'cloudchaser.js').write_text('export const cloudchaser='+json.dumps(path,separators=(',',':'))+'\n')
    parts={}
    for name,prefab,mesh,material,texture in [
        ('spin','4cd1839d1e3e5c2f','f280d566a082250a','243bc3b7f68317a7','042edc7996f8c35e'),
        ('cut','537d14b62138d169','32ed4632a0064fad','243bc3b7f68317a7','042edc7996f8c35e'),
        ('rush','24941175f654cf0b','0329051671be0e2c','ea8c8e12b87af783','25093b66d7da353b'),
        ('burn','33fe30a101beb77e','0b68d5f479e48458','124f51fc403fe46f','a951e293dbfc7964')
    ]:
        parts[name]=effect_mesh('ying/'+name,prefab,mesh,material,texture)
    (out/'spears.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    (out/'starburn.json').write_text(json.dumps(starburn(),separators=(',',':'),allow_nan=False)+'\n')
