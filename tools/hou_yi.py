"""Hou Yi's two arrow meshes and the skinned Burning Sun Arrow phoenix."""
from UnityPy.export.Texture2DConverter import astc
from effect_mesh import effect_mesh
from export import out,json,source,texture,Image,UnityPy,sources,texture2ddecoder
from struct import unpack_from
from level_up import gradient_keys,particle_layer,size_keys


def afterglow(arrows):
    # The warning and flash share a prefab but have independent renderers.
    # Check each renderer instead of searching the full prefab for both IDs.
    bindings={
        'zone':('Particle System002','dce603fe4e0235b6','d63ad170c4a2b434','8f0e9bbc7d4824f6'),
        'ring':('cig','d13c01c3e3a2edac','db8fe611a9ad0b2a','723a5a2920c0d369'),
        'beam':('jiguang_van_02','4d7b22c23fa92221','5317a005a1a8317b','2b6541f49923dd8a')
    }
    def read(key,prefix,parts):
        objects=list(UnityPy.load(source('bow/afterglow/'+prefix,key)).objects)
        names={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
        def components(kind):
            return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==kind}
        emitters=components('ParticleSystem')
        layers={}
        for part in parts:
            name,mesh,mat,tex=bindings[part]
            if name not in emitters:name+=' (1)'
            renderer=components('ParticleSystemRenderer')[name].get_raw_data()
            arrows[part]=effect_mesh('bow/'+part,key,mesh,mat,tex,renderer=renderer)
            p=emitters[name].read(check_read=False)
            burst,=p.EmissionModule.m_Bursts
            assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.InitialModule.startSpeed.scalar)==(0,1,1,0)
            if p.SizeModule.enabled:
                layer=particle_layer(p)
                if p.SizeModule.separateAxes:
                    init=p.InitialModule
                    layer['length']=size_keys(p.SizeModule.y,(init.startSizeY if init.size3D else init.startSize).scalar)
                    layer['depth']=size_keys(p.SizeModule.z,(init.startSizeZ if init.size3D else init.startSize).scalar)
            else:
                layer=dict(life=round(p.InitialModule.startLifetime.scalar,4),
                           width=[[0,p.InitialModule.startSize.scalar]],**gradient_keys(p))
            props=next(iter(UnityPy.load(source('bow/'+part+'/Material',mat)).objects)).read().m_SavedProperties
            tint=dict(props.m_Colors)['_TintColor']
            layer.update(delay=round(p.startDelay.scalar,4),tint=[getattr(tint,c) for c in 'rgba'],
                         gain=dict(props.m_Floats)['_TintColorMultiplier'])
            layers[part]=layer
        return layers

    for lod,ally,enemy,impact in [(4,'5cb40cab0e0090ce','f3b6c6b6c144a38f','186c73cbca80d827'),
                                  (3,'82c7f3e490519bd1','5dd152f12fe4d23c','f97966620b5ef0ce')]:
        layers={side:read(key,f'{side}/LOD{lod}',('zone','ring')) for side,key in [('enemy',enemy),('ally',ally)]}
        layers.update(read(impact,f'impact/LOD{lod}',('beam',)))
        arrows['afterglow'+str(lod)]=layers

    # Detached mobile streams. The floor mirrors a quarter circle, the
    # cylinder wraps a horizontal white band with a separate alpha channel.
    # Store luminance once as alpha. Menu shaders would otherwise multiply
    # the same gray values twice against the transparent preview surface.
    raw=source('bow-zone.png','eeb8853f3c8ee565')
    assert len(raw)==8192
    pixels=texture2ddecoder.decode_etc2(raw,128,128)
    mask=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').getchannel('G')
    zone=Image.new('RGBA',mask.size,'white')
    zone.putalpha(mask.transpose(Image.Transpose.FLIP_TOP_BOTTOM))
    zone.save(out/'bow-zone.png')
    raw=source('bow-ring.png','5c5bdb550efe67de')
    assert len(raw)==16384
    pixels=texture2ddecoder.decode_etc2a8(raw,128,128)
    Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'bow-ring.png')
    for file in ('bow-zone.png','bow-ring.png','bow-light.png'):sources[file]['match']='visual'

def export_bow():
    arrows={}
    for kind,prefab,mesh,material,tex in [
        ('arrow','fa0f1ca4e8ba0e15','5de2a7ffafbf2719','ce69f6045cc171d4','959caef7e7fda82b'),
        ('flare','0df771dfff8ab85a','25c7ec73d7a5dcf7','349569f4668d1c18','149cd1e346f9acda')
    ]:
        arrows[kind]=effect_mesh('bow/'+kind,prefab,mesh,material,tex)
    texture('bow-light.png','a9106469db4cda9c',128,128)
    afterglow(arrows)
    (out/'bow.json').write_text(json.dumps(arrows,separators=(',',':'),allow_nan=False)+'\n')
    body,flight=effect_mesh('bow/phoenix','598b44902becc84d','4b6bf175b9e9a404',
        '2d1394c6df9c8fe8','13ec4d7b21f1d16d',animation_root='fenghuang_van_01')
    assert len(body['parts'][0]['bones'])==11 and len(flight['tracks'])==33
    for name,data in [('phoenix',body),('phoenix-fly',flight)]:
        (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    # The APK's raw streams are separate. Use a visually matched arrow gradient
    # and streak, and adapt its gold fire texture for the animated wings.
    image=astc(source('bow-arrow.png','53728ef521b75f21'),64,64,(6,6))
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'bow-arrow.png')
    texture('bow-flare.png','3e575511ecf14d27',128,128)
    texture('phoenix-body.png','cd80e2ccffa852b4',128,128)
