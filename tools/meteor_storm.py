"""Xiao Qiao Spell03 and its separate on-hit prefab from 12.1.1.10."""
from struct import pack, unpack_from
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture2ddecoder
from level_up import particle_layer


def read_trail(raw, expected_keys=(5,4)):
    # The 12.1.1.10 mobile TrailRenderer has a custom renderer header, then
    # an unweighted width curve and independent RGB and alpha key clocks.
    life, scale, count = unpack_from('<2fI', raw, 180)
    assert count in (1,2) and len(raw)==411+count*28
    gradient=192+count*28+12
    width=[]
    for i in range(count):
        time,value,left,right,weighted=unpack_from('<4fI', raw, 192+i*28)
        assert not weighted
        width.append([time,value*scale,left*scale,right*scale])
    times=unpack_from('<16H',raw,gradient+128)
    colors,alphas=unpack_from('<2B',raw,gradient+162)
    assert (colors,alphas)==expected_keys
    rgba=[unpack_from('<4f',raw,gradient+16*i) for i in range(max(colors,alphas))]
    return dict(life=round(life,5),width=width,
                color=[[times[i]/65535,*rgba[i][:3]] for i in range(colors)],
                opacity=[[times[8+i]/65535,rgba[i][3]] for i in range(alphas)])


def export_storm():
    def record(label,key,kind):
        data=source('meteor-storm/'+label,key)
        obj=next(o for o in UnityPy.load(data).objects if o.type.name==kind)
        return obj,data

    # Material and Texture2D references are present. The detached ETC and
    # ASTC streams are visual matches for their dimensions and mask type.
    masks={}
    for label,mat,tex,stream,width,fmt in [
        ('trail','d9bd02fb6b735db9','25ee1e48d7d3dc0a','63af211a51253d11',64,45),
        ('impact','639e719651d02fd9','c41c377716d6ed78','1b83ad71e9f45c95',64,47),
        ('cast','99dedb456b66742a','e01729d732a51f15','ce91a4d6dc12ce4f',128,50)
    ]:
        material,data=record(label+'/material',mat,'Material')
        texture,_=record(label+'/texture',tex,'Texture2D')
        masks[label]=material.path_id
        assert pack('<q',texture.path_id) in data
        t=texture.read()
        assert (t.m_Width,t.m_Height,t.m_TextureFormat)==(width,width,fmt)
        file='meteor-'+label+'.png'
        raw=source(file,stream)
        assert len(raw)==t.m_CompleteImageSize
        if fmt==50:pixels=texture2ddecoder.decode_astc(raw,width,width,6,6)
        elif fmt==47:pixels=texture2ddecoder.decode_etc2a8(raw,width,width)
        else:pixels=texture2ddecoder.decode_etc2(raw,width,width)
        image=Image.frombytes('RGBA',(width,width),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'

    masks['flower']=next(iter(UnityPy.load(source('storm-flower/Material','1fc3e240eda8481b')).objects)).path_id
    layers={}
    for hit in [True,False]:
        prefab=source('meteor-storm/hit','b735d1f185363744') if hit else source('storm-flower/prefab','632b076851eca419')
        objects=list(UnityPy.load(prefab).objects)
        nodes,_=rig(prefab)
        def components(kind):
            return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        positions=components('Transform')
        renderers=components('ParticleSystemRenderer')
        for owner,obj in components('ParticleSystem').items():
            p=obj.read()
            pos=positions[owner].read().m_LocalPosition
            name=names[owner]
            if name=='dishang_guang':label='bloom' if p.startDelay.scalar else 'opening'
            else:label={'liuxing_guang':'cast','dimian_baozhaguang_dimian01':'floor',
                        'dimian_baozhaguang_dimian02':'impact'}[name]
            mask=label if label in masks else 'flower'
            assert pack('<q',masks[mask]) in renderers[owner].get_raw_data()
            burst,=p.EmissionModule.m_Bursts
            assert burst.time==0 and p.simulationSpeed==1 and not p.looping
            layers[label]=dict(**particle_layer(p),height=round(pos.y,5),forward=pos.z,
                delay=round(p.startDelay.scalar,5),duration=round(p.lengthInSec,5),
                count=int(burst.countCurve.scalar),rate=p.EmissionModule.rateOverTime.scalar,
                spin=p.RotationModule.curve.scalar if p.RotationModule.enabled else 0)
        if not hit:continue
        trail,=components('TrailRenderer').values()
        raw=trail.get_raw_data()
        assert pack('<q',masks['trail']) in raw
        layers['trail']=read_trail(raw)
        owner,anim=next(iter(components('Animation').items()))
        assert names[owner]=='luoxia_zidan'
        bone=str(positions[owner].path_id)
        clip,data=record('fall','95104499a7929217','AnimationClip')
        assert pack('<q',clip.path_id) in anim.get_raw_data()
        motion=decode(data,{bone:dict(nodes[bone],parent='0')})
        assert motion['tracks']==[[bone,'position']]
        child=next(n for n in nodes.values() if n['name']=='tuowei_piaodai (1)')
        assert child['parent']==bone
        layers['fall']=dict(rate=motion['rate'],frames=motion['rows'],offset=child['position'][1])
    assert set(layers)=={'cast','bloom','opening','floor','impact','fall','trail'}
    (out/'meteor-storm.json').write_text(json.dumps(layers,indent=2,allow_nan=False)+'\n')
