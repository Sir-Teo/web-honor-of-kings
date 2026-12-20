"""Export the three fenluzhiying lane guides from the battle resources."""
from struct import pack
from export import Image,UnityPy,json,out,source,sources,texture2ddecoder
from effect_mesh import effect_geometry
from level_up import gradient_keys,particle_layer


def linked(prefix,key,parent,kind):
    raw=source(prefix,key)
    obj,=[o for o in UnityPy.load(raw).objects if o.type.name==kind and pack('<q',o.path_id) in parent]
    return obj,raw


def texture(renderer,name,mat,tex,pixels):
    _,raw=linked(name+'/material',mat,renderer,'Material')
    obj,_=linked(name+'/texture',tex,raw,'Texture2D')
    record=obj.read()
    size=record.m_Width
    assert size==record.m_Height
    file=name+'.png'
    data=source(file,pixels)
    assert len(data)==record.m_StreamData.size
    if record.m_TextureFormat==3:
        im=Image.frombytes('RGB',(size,size),data)
    else:
        assert record.m_TextureFormat==47
        im=Image.frombytes('RGBA',(size,size),texture2ddecoder.decode_etc2a8(data,size,size),'raw','BGRA')
    im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(match='visual',texture=record.m_Name)


def lane_guide(role,key,emblem):
    prefix='lane-'+role
    objs={o.path_id:o for o in UnityPy.load(source(prefix+'/prefab',key)).objects}
    layers={}
    for obj in objs.values():
        if obj.type.name!='GameObject':continue
        node=obj.read()
        parts=[objs[c.component.path_id] for c in node.m_Component]
        components={p.type.name:p for p in parts}
        if 'ParticleSystem' not in components:continue
        transform=components['Transform'].read()
        name=node.m_Name
        if name=='Particle System' and abs(transform.m_LocalRotation.x)>.7:kind='emblem'
        elif name=='Particle System (2)':kind='glow'
        elif name=='Particle System (3)':kind='arrow'
        elif name=='Particle System (5)':kind='ring'
        else:continue
        renderer=components['ParticleSystemRenderer'].get_raw_data()
        p=components['ParticleSystem'].read()
        init=p.InitialModule
        assert not p.looping and p.simulationSpeed==1 and p.startDelay.scalar==0
        assert not p.ShapeModule.enabled and init.startSpeed.scalar==0
        assert not init.startSize.minMaxState and not init.startLifetime.minMaxState
        burst,=p.EmissionModule.m_Bursts
        assert burst.time==0
        layer=layers[kind]=dict(life=init.startLifetime.scalar,width=[[0,round(init.startSize.scalar,4)]],
                               **gradient_keys(p))
        if kind=='emblem':
            texture(renderer,prefix,*emblem)
        elif kind=='glow':
            # The meteor impact exporter already supplies this Glow_h_0000 mask.
            _,raw=linked('lane-glow/material','821015fbd097f4d2',renderer,'Material')
            linked('lane-glow/texture','c41c377716d6ed78',raw,'Texture2D')
            layers[kind]=particle_layer(p)
        elif kind=='ring':
            texture(renderer,'lane-ring','568cf4fec4779a5e','276b7f7f15225800','a0ac1b7bb2aa1ac6')
            assert p.RotationModule.enabled and p.RotationModule.curve.minMaxState==0
            assert burst.countCurve.scalar==2
            layer.update(spin=p.RotationModule.curve.scalar,height=round(transform.m_LocalPosition.z,4))
        else:
            clash=role=='clash'
            if clash:
                _,raw=linked(prefix+'/arrow/material','edf5d9591f1b35a9',renderer,'Material')
                linked(prefix+'/arrow/texture','ed1e307f1fd0edb5',raw,'Texture2D')
            else:
                texture(renderer,'lane-arrow','9c97595fce35ebaa','2ff1c3651dcbe190','3ccdeb6a2ebad114')
            obj,_=linked(prefix+'/arrow/mesh','e943cd701b94a9a3' if clash else '3d9b845d4f1b967b',renderer,'Mesh')
            mesh,h=effect_geometry(obj.read())
            if clash:
                # The local rotation maps +Y across the guide and -Z down the lane.
                q=transform.m_LocalRotation
                assert [round(v,3) for v in (q.x,q.y,q.z,q.w)]==[-.5,-.5,-.5,.5]
                mesh['position']=[round(v,6) for x,y,z in h.m_Vertices for v in (y,-z,0)]
                # The detached noise mask is unresolved. Keep the authored silhouette.
                del mesh['uv']
            velocity=p.VelocityModule.z if clash else p.VelocityModule.y
            assert p.VelocityModule.enabled and not velocity.minMaxState
            assert burst.countCurve.scalar==1 and not p.EmissionModule.rateOverTime.minMaxState
            layer.update(mesh=mesh,rate=p.EmissionModule.rateOverTime.scalar,
                         speed=-velocity.scalar,offset=round(-transform.m_LocalPosition.y,4))
    assert set(layers)=={'ring','emblem','glow','arrow'}
    return layers


def export_lane_guides():
    guides={
        'clash':lane_guide('clash','8a4618725865611a',('cf4d1008bd7e1d60','8d680610ffbef4d1','4ccb93639e383d9f')),
        'mid':lane_guide('mid','3ba9500d0917a509',('6bbbe5ca5927e00c','25226aa1d7573d25','c4d9d5fd16b91608')),
        'farm':lane_guide('farm','0ef0d8e01c10bd31',('3b39b73b097bf0c1','bde6d9b0cf277d84','7034e6bd6213a445'))
    }
    (out/'lane-guides.js').write_text('export const laneGuides='+json.dumps(guides,allow_nan=False,separators=(',',':'))+'\n')
