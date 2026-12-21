"""Protecting Winds on both mobile quality levels in 12.1.1.10."""
from struct import pack
from apk_fields import components
from bow_impacts import impact_material
from export import UnityPy, source
from flame_tracks import texture
from level_up import gradient_keys, particle_layer


def export_winds():
    # Both circles scroll Ray_a_0008. Its detached, repeating ETC2 stream
    # is a visual match. Glow_h_0000 is also used by the cooldown flash.
    ray, ray_map = impact_material('yu-winds','yu-winds','9bf9c627a9160de8',
                                   '9b6402d229a96b02','100a70d4c2d72f19')
    tex = texture('barrage-halo.png','f2de855b20898ade','c5873afe77006d31',50)
    mat, = UnityPy.load(source('yu-winds/glow/material','904d53fec2078477')).objects
    props = mat.read().m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==tex
    tint = dict(props.m_Colors)['_TintColor']
    halo = mat.path_id
    halo_map = dict(map='barrage-halo',tint=[getattr(tint,c) for c in 'rgba'],
                    gain=dict(props.m_Floats)['_TintColorMultiplier'])

    def layers(key):
        objects = UnityPy.load(source('yu-winds/'+key,key)).objects
        nodes = {}
        for path,obj,fields in components(objects):
            label = path.split('/')[-1]
            if label in ('glow','WIND00','WIND01'):
                nodes.setdefault(label,{})[obj.type.name] = obj,fields
        tracks = {}
        for label,parts in nodes.items():
            glow = label=='glow'
            render,props = parts['ParticleSystemRenderer']
            assert props['m_RenderMode']==(2 if glow else 4)
            assert pack('<q',halo if glow else ray) in render.get_raw_data()
            p = parts['ParticleSystem'][0].read()
            init,em = p.InitialModule,p.EmissionModule
            burst, = em.m_Bursts
            assert burst.cycleCount==burst.countCurve.scalar==burst.probability==p.simulationSpeed==1
            assert burst.time==p.startDelay.scalar==init.startSpeed.scalar==em.rateOverTime.minMaxState==0
            assert p.lengthInSec>2 and init.startRotation.minMaxState==3
            track = dict(halo_map if glow else ray_map,rate=em.rateOverTime.scalar,
                         angles=[init.startRotation.minScalar,init.startRotation.scalar])
            pos = parts['Transform'][1]['m_LocalPosition']
            if glow:
                assert not p.SizeModule.enabled
                track.update(gradient_keys(p),height=pos['y'],life=init.startLifetime.scalar,
                             width=[[0,init.startSize.scalar,0,0]])
            else:
                assert props['m_RenderAlignment']==2 and p.RotationModule.enabled
                assert not p.RotationModule.curve.minMaxState and not p.RotationModule.separateAxes
                scroll = parts['MonoBehaviour'][1]
                assert scroll['m_bRepeat']
                track.update(particle_layer(p),height=pos['z'],spin=p.RotationModule.curve.scalar,
                             scroll=[scroll['m_fScrollSpeed'+axis] for axis in 'XY'],
                             tile=[scroll['m_fTiling'+axis] for axis in 'XY'])
            tracks[dict(glow='halo',WIND00='winds',WIND01='gust')[label]] = track
        return tracks

    high,low = layers('f7a612864563ef6c'),layers('610fde0993723a0d')
    assert set(low)=={'halo','gust'} and set(high)=={'winds','halo','gust'}
    for name,track in low.items():
        assert high[name]==dict(track,opacity=high[name]['opacity'])
        high[name]['lowOpacity'] = track['opacity']
    return high
