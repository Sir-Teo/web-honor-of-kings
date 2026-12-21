"""Oak Bolt charge, release and smoke on both mobile tiers, 12.1.1.10."""
from struct import pack
from apk_fields import components
from bow_impacts import extent, impact_material
from export import UnityPy, source, sources
from level_up import particle_layer, size_keys
from yu_vault import materials as vault_materials

# The material and _MainTex links are serialized. Pixel files are visual
# matches for those records, not identifiers stored by the prefab.
images = {
    'oak-core': ('a8b186f4ba28dced','92755794c002ac91','43a120b431a3d028'),
    'oak-ring': ('010d801c7374d7fa','0c4724a71ef72f14','9c93733bcec374c1'),
    'oak-star': ('318625c9435edf1d','3c22c032ae4042c6','3de6c0b6cf9b7f4d'),
    'oak-flash': ('ef96dc705ddc3278','2c9895e87e19c3e6','cfc6d2f13d52b500'),
    'contact-punch': ('9888ddce0aedb35f','9487994306278cef','074d6809758d6a3d'),
}


def track(p):
    b, = p.EmissionModule.m_Bursts
    rate = p.EmissionModule.rateOverTime
    init = p.InitialModule
    assert b.cycleCount==b.probability==p.simulationSpeed==1
    assert b.time==rate.minMaxState==init.startSpeed.scalar==p.startDelay.scalar==0
    assert not init.size3D and not p.SizeModule.separateAxes
    result = particle_layer(p)
    if init.startSize.minMaxState:
        result['initial'] = size_keys(init.startSize,1)
        result['width'] = size_keys(p.SizeModule.curve,1)
    result.update(angles=extent(init.startRotation),
                  spin=extent(p.RotationModule.curve) if p.RotationModule.enabled else [0,0],
                  period=round(p.lengthInSec,5),burst=int(b.countCurve.scalar),
                  rate=rate.scalar,cap=init.maxNumParticles)
    return result


def export_draw():
    mats = {}
    for name,refs in images.items():
        label = 'yu-oak/'+name
        file = name+'.png'
        ident,props = impact_material(label,name,*refs,file=file)
        if name.startswith('oak-'):
            sources[file].update(texture=label+'/texture',match='substitute')
        mats[ident] = props
    # Smoke uses exactly the same material as the Vaulting Shot landing.
    smoke, = UnityPy.load(source('yu-oak/smoke/material',vault_materials['smoke'][0])).objects
    props = smoke.read().m_SavedProperties
    tint = dict(props.m_Colors)['_TintColor']
    mats[smoke.path_id] = dict(map='yu-smoke',tint=[getattr(tint,c) for c in 'rgba'],
                              gain=dict(props.m_Floats)['_TintColorMultiplier'])
    result = {}
    for tier,release,charge,wake in [
        ('standard','271cbc011554f3fa','c6fce13854d89dd3','b5803928c7f04127'),
        ('eco','b69e2e93a46a588b','f9b36bb98b38aa1a','d13957c3236afe4c')
    ]:
        layers = result[tier] = {}
        for phase,key in [('charge',charge),('release',release),('wake',wake)]:
            data = source('yu-oak/'+tier+'/'+phase,key)
            nodes = {}
            for path,obj,fields in components(UnityPy.load(data).objects):
                nodes.setdefault(path.split('/')[-1],{})[obj.type.name] = obj,fields
            for name,node in nodes.items():
                if 'ParticleSystem' not in node:continue
                render,fields = node['ParticleSystemRenderer']
                material, = [m for i,m in mats.items() if pack('<q',i) in render.get_raw_data()]
                mesh = name!='STAR02'
                assert fields['m_RenderMode']==(4 if mesh else 0)
                layer = dict(track(node['ParticleSystem'][0].read()),**material)
                if mesh:
                    assert fields['m_RenderAlignment']==2
                    q = node['Transform'][1]['m_LocalRotation']
                    layer['rotation'] = [q[c] for c in 'xyzw']
                    if phase=='release':
                        q = nodes['Particle System']['Transform'][1]['m_LocalRotation']
                        layer['parent'] = [q[c] for c in 'xyzw']
                    if phase=='wake':
                        scroll = node['MonoBehaviour'][1]
                        assert scroll['m_fScrollSpeedX']==scroll['m_fScrollSpeedY']==0
                        layer['tile'] = [scroll['m_fTiling'+c] for c in 'XY']
                layers[phase if mesh else 'ring' if phase=='charge' else 'star'] = layer
    assert result['standard']['wake']==result['eco']['wake']
    return result
