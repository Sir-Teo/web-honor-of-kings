"""Arthur's two Spell03 effects. Keep LOD3 and LOD4 renderer bindings separate."""
from struct import pack,unpack_from
from zlib import crc32
from export import json,out,source,UnityPy,decode
from effect_mesh import effect_mesh
from level_up import gradient_keys,size_keys


def column_motion(objects,owner):
    prefix='arthur/excalibur-low/'
    animator,=[o.read() for o in objects if o.type.name=='Animator']
    transforms={o.path_id:o.read() for o in objects if o.type.name=='Transform'}
    parent=next(t for t in transforms.values() if t.m_GameObject.path_id==animator.m_GameObject.path_id)
    assert owner in [transforms[c.path_id].m_GameObject.path_id for c in parent.m_Children]
    controller=source(prefix+'controller','03a394ad714052aa')
    clip=source(prefix+'motion','55bd40aae7fae992')
    assert animator.m_Enabled and pack('<q',animator.m_Controller.path_id) in controller
    assert pack('<q',6718572146712649288) in controller
    motion=decode(clip,{},ui=True)
    uv=crc32(b'_MainTex_ST')&0xfffffff
    assert motion['tracks']==[[(crc32(b'luoxia01'),uv+(i<<28)),'scalar'] for i in (3,0,1,2)]
    assert all(row[1:]==[1,.42,0] for row in motion['rows'])
    return dict(rate=motion['rate'],repeat=motion['rows'][0][2],frames=[[row[0]] for row in motion['rows']])


def emitters(prefix,prefab,bindings):
    objects=list(UnityPy.load(source(prefix+'/prefab',prefab)).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    renderers={unpack_from('<q',o.get_raw_data(),4)[0]:o.get_raw_data()
               for o in objects if o.type.name=='ParticleSystemRenderer'}
    layers={}
    for o in objects:
        if o.type.name!='ParticleSystem':continue
        p=o.read()
        owner=p.m_GameObject.path_id
        key,mesh,material,tex=bindings[names[owner]]
        part=effect_mesh(prefix+'/'+key,prefab,mesh,material,tex,renderer=renderers[owner],
                         vertex_alpha=key in ('rim','shaft','beam','column'))
        init,size=p.InitialModule,p.SizeModule
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.EmissionModule.rateOverTime.scalar)==(0,1,1,0)
        assert not init.startRotation.scalar and not init.startLifetime.minMaxState
        base=init.startSize.scalar
        layer=dict(mesh=part,delay=round(p.startDelay.scalar,5),life=round(init.startLifetime.scalar,5),
                   width=size_keys(size.curve,base) if size.enabled else [[0,round(base,5)]],**gradient_keys(p))
        if size.enabled and size.separateAxes:
            assert layer['width']==size_keys(size.y,init.startSizeY.scalar if init.size3D else base)
            layer['depth']=size_keys(size.z,init.startSizeZ.scalar if init.size3D else base)
        if p.VelocityModule.enabled:
            v=p.VelocityModule
            assert not v.inWorldSpace and not v.x.scalar
            layer['velocity']=v.y.scalar if key=='shaft' else v.z.scalar
        if key=='column':layer['scroll']=column_motion(objects,owner)
        layers[key]=layer
    assert len(layers)==len(bindings)
    return layers


def export_excalibur():
    for name,main,impact in [
        ('excalibur',('2ada741fb848436a',{
            'dilie':('floor','dce603fe4e0235b6','952dea5627f01637','f3e934aac1c631eb'),
            'cig002':('rim','db62907b2913bcc8','428e6f12504d820d','6e2e06a7bce98e78'),
            'luoxia01':('beam','2dc23a315f6ef3bb','dd726f96ef3736c1','cabf8204d8bedc26')
        }),('af65eb299d12ce93',{
            'luoxia01':('shaft','20160e283252b26f','974e619b65c4fd53','40c740bb12801fc4'),
            'dimiananguang':('burst','3d9b845d4f1b967b','f44e895b26c2b0fb','e12c5293136866b6')
        })),
        ('excalibur-low',('7489884c66fae857',{
            'dilie':('floor','dce603fe4e0235b6','f7d73a774537d29a','7b2d419149d1fe94'),
            'luoxia01':('column','0552d149b787f658','33058f8301f35eac','980b84898a95030e'),
            'circle001':('circle','0ec59cd95c0d7c1d','77429206c5fc181e','1c39e5608e6c0fcb')
        }),('f4c67501e6469be4',{
            'dimiananguang':('burst','92e4789c40847284','9c0cdca10e039488','8d36fcc4ffa8fc81')
        }))
    ]:
        layers=emitters('arthur/'+name,*main)
        layers.update(emitters('arthur/'+name+'/impact',*impact))
        (out/(name+'.json')).write_text(json.dumps(layers,separators=(',',':'),allow_nan=False)+'\n')
