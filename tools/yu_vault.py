"""Consort Yu's two mobile Vaulting Shot prefabs per phase, APK 12.1.1.10."""
from apk_fields import components
from export import UnityPy, source, sources, decode
from struct import pack
from zlib import crc32
from bow_impacts import impact_material
from level_up import particle_layer, size_keys


# The renderer and texture references are serialized. The detached pixel
# streams are selected by size, appearance and compatibility with mesh UVs.
materials={
    'wind':('1c94fda64e016d01','bb58c8048987961b','e9cbbc341b160626'),
    'column':('10d39a3bc24d6042','06fb6588147723eb','df606707ad23a4e1'),
    'glow':('2650feb0b4190f71','4ef414641ce483cb','c3945f18b13ef1d5'),
    'smoke':('ff39fd024d4d9d1d','b29a7f58a0b94d5d','161ae35a848c28b9'),
    'ground':('fe1d196e6c9748b0','e12c5293136866b6','4a53456258c63231'),
    'arrow':('13d873ffa1852d73','fed427e62c36db91','daf4ef59489df53c'),
    'trail':('70b5b189e284ea5a','e9e21fdf9b0361a9','8489b9bb566d4922'),
    'ray':('670e2d04d5967780','2392b03d914689a1','cad0809158358513'),
    'flash':('f17a66aa830ce18d','2636b43274abdde6','6af64cb2389e0ca1'),
    'flare':('724cd8b72091e76c','f3848775c16c4de5','e67db77cb4f1d2f6')
}
prefix='consort-yu/vault/'


def material(name):
    file={'flash':'contact-bolt','flare':'bow-hit-flare'}.get(name,'yu-'+name)
    ident,params=impact_material(prefix+name,file,*materials[name],file=file+'.png')
    if file.startswith('yu-'):
        sources[file+'.png'].update(texture=prefix+name+'/texture',match='visual' if name in ('arrow','trail') else 'substitute')
    return ident,params


def trail(record):
    params=record['m_Parameters']
    curve,=params['widthCurve']['m_Curve']
    gradient=params['colorGradient']
    def keys(channel,count,channels):
        return [[gradient[channel+'time'+str(i)]/65535,
                 *(gradient['key'+str(i)][c] for c in channels)] for i in range(count)]
    return dict(life=round(record['m_Time'],5),width=[[0,curve['value']*params['widthMultiplier'],0,0]],
                color=keys('c',gradient['m_NumColorKeys'],'rgb'),opacity=keys('a',gradient['m_NumAlphaKeys'],'a'))


def emitter(name,ps):
    m,i=ps.SizeModule,ps.InitialModule
    spin=ps.RotationModule
    assert ps.simulationSpeed==1
    layer=dict(delay=round(ps.startDelay.scalar,5),
               angle=round(i.startRotation.scalar,6) if not i.startRotation.minMaxState else 0,
               spin=round(spin.curve.scalar,6) if spin.enabled else 0)
    if name=='arrow':
        assert ps.looping and i.size3D
        layer['scale']=[round(c.scalar,5) for c in (i.startSize,i.startSizeY,i.startSizeZ)]
        return layer
    layer['bursts']=[round(b.time,5) for b in ps.EmissionModule.m_Bursts]
    assert all(b.countCurve.scalar==1 for b in ps.EmissionModule.m_Bursts)
    if name=='wind':
        assert m.separateAxes and i.size3D and not ps.ColorModule.enabled
        layer.update(life=i.startLifetime.scalar,pitch=i.startRotationX.scalar,
            width=size_keys(m.curve,i.startSize.scalar),length=size_keys(m.y,i.startSizeY.scalar),
            depth=size_keys(m.z,i.startSizeZ.scalar))
    else:
        layer.update(particle_layer(ps))
    return layer


def export_vault():
    bindings={name:material(name) for name in materials}
    meshes={'wind':'e5f90313170ff7bc','arrow':'292fa6165bb71ea6','smoke':'8c8f4be25ef59a9d','ray':'296e84c45b0491b4'}
    control,=UnityPy.load(source(prefix+'controller','d514d69667fe2519')).objects
    clip,=UnityPy.load(source(prefix+'clip','4fa533a03da9a21a')).objects
    assert pack('<q',clip.path_id) in control.get_raw_data()
    motion=decode(bytes(144)+clip.get_raw_data(),{},ui=True)
    assert all(h==crc32(b'GLOW/qiliu') and kind=='scalar' for (h,_),kind in motion['tracks'])
    attrs=[k for (_,k),_ in motion['tracks']]
    keep=[attrs.index(k) for k in (646366601,1090582214,1359017670,1627453126,1895888582)]
    result={}
    for phase,high,low in [('jump','18d9c998cac285d0','369dc6eca4b6db5f'),
                           ('contact','4684b64454c48a46','45d267f8377460ff'),
                           ('flight','a0eb83d6f25c7f0a','beb244e32c4e2e79'),
                           ('impact','71f3542103a8a824','e8d5c1fcfabefd22')]:
        for tier,key in enumerate((high,low),3):
            data=source(prefix+phase+str(tier),key)
            parts={}
            for path,obj,record in components(UnityPy.load(data).objects):
                parts.setdefault(path,{})[obj.type.name]=(obj,record)
            if phase=='jump':
                assert any('Animator' in v and v['Animator'][1]['m_Controller']['m_PathID']==control.path_id for v in parts.values())
            for path,items in parts.items():
                entry=items.get('ParticleSystemRenderer') or items.get('TrailRenderer')
                if not entry: continue
                renderer=entry[1]
                ref,=renderer['m_Materials']
                name,=[k for k,(pid,_) in bindings.items() if pid==ref['m_PathID']]
                if name in meshes:
                    mesh,=UnityPy.load(source(prefix+name+'/mesh',meshes[name])).objects
                    assert renderer['m_Mesh']['m_PathID']==mesh.path_id
                layer=trail(renderer) if name=='trail' else emitter(name,items['ParticleSystem'][0].read())
                if name=='column':layer['stretch']=renderer['m_LengthScale']
                layer.update(bindings[name][1],name=path.split('/')[-1])
                # Local offsets include both animator and prefab roots.
                xyz=[0,0,0]
                while path:
                    tr=parts[path]['Transform'][1]
                    if any(xyz):assert abs(tr['m_LocalRotation']['w'])>.99999
                    xyz=[a*s+b for a,s,b in zip(xyz,tr['m_LocalScale'].values(),tr['m_LocalPosition'].values())]
                    path=path.rpartition('/')[0]
                layer['position']=[round(v,5) for v in xyz]
                if name in result and result[name]!=layer:
                    assert name=='ground'
                    name='groundLow'
                result[name]=layer
    assert set(result)==set(materials)|{'groundLow'}
    result['wind']['clip']=dict(rate=motion['rate'],frames=[[round(row[i],6) for i in keep] for row in motion['rows']])
    return result
