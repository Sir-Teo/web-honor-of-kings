"""Resolve both forms of Disrupt and their particle layers in 12.1.1.10."""
from struct import pack, unpack_from
from export import source, UnityPy, rig, out, json
from level_up import gradient_keys, particle_layer


def export_disrupt():
    def obj(kind, key, parent):
        raw = source('disrupt/'+kind+'/'+key, key)
        item, = [o for o in UnityPy.load(raw).objects if o.type.name == kind]
        assert pack('<q', item.path_id) in parent
        return item

    protect = source('disrupt/fortify', '916ac9c523f199be')
    silence = source('disrupt/disable', '61d437d5930e259e')
    assert b'ui_fx/fangyutahudun_01' in protect
    assert all(b'ui_fx/ganrao_tongyong_0'+n+b'.prefab' in silence for n in [b'1', b'2'])
    data = source('disrupt/prefab', 'f0eb505362781328')
    objects = list(UnityPy.load(data).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    assert 'fangyutahudun_01' in names.values()
    nodes = {n['name']:n for n in rig(data)[0].values()}
    controller = obj('AnimatorController', 'e595aad897099212', data)
    obj('AnimationClip', '05e8b64db796b724', controller.get_raw_data())

    def parts(kind):
        return {names[unpack_from('<q', o.get_raw_data(), 4)[0]]:o for o in objects if o.type.name==kind}

    particles = parts('ParticleSystem')
    renderers = parts('ParticleSystemRenderer')
    layers = {}
    for name, mesh, material, texture in [
        ('lizi_zhezhao', '14757d5186bfe830', '9b724b0ae9572749', '34b7970e66eeab29'),
        ('lizi_baohu01', 'b4b398186685e9e8', '0f2a5d893da17885', 'c09566bcd24042d9'),
        ('lizi_baohu02', 'b4b398186685e9e8', '696eee9c1b0f0369', '6c1d2143fe9dcbea'),
        ('lizi_bao', None, 'b26fca0da036feff', '7a7d4e89e807a495'),
        ('lizi_guanq_02', None, 'b26fca0da036feff', '7a7d4e89e807a495'),
        ('lizi_01', None, 'e4bddbe8367cb563', '1cf48ebe0e1374ef'),
        ('lizi_02', None, 'e4bddbe8367cb563', '1cf48ebe0e1374ef'),
    ]:
        raw = renderers[name].get_raw_data()
        if mesh:
            obj('Mesh', mesh, raw)
        mat = obj('Material', material, raw)
        obj('Texture2D', texture, mat.get_raw_data())
        p = particles[name].read()
        initial = p.InitialModule
        assert not p.looping and p.simulationSpeed==1
        burst, = p.EmissionModule.m_Bursts
        layer = dict(delay=round(p.startDelay.scalar+burst.time, 5), position=nodes[name]['position'])
        if p.ShapeModule.enabled:
            assert p.ShapeModule.type==4 and p.SizeModule.curve.minMaxState==2

            def limits(curve):
                assert curve.minMaxState==3
                return [curve.minScalar, curve.scalar]

            def track(curve):
                return [[f.time,f.value,f.inSlope,f.outSlope] for f in curve.m_Curve]

            size = p.SizeModule.curve
            assert size.scalar==size.minScalar==1
            layer.update(gradient_keys(p), life=limits(initial.startLifetime), size=limits(initial.startSize),
                         speed=limits(initial.startSpeed), spin=limits(p.RotationModule.curve),
                         radius=p.ShapeModule.radius.value, angle=p.ShapeModule.angle,
                         limit=p.ClampVelocityModule.magnitude.scalar, damp=p.ClampVelocityModule.dampen,
                         count=int(burst.countCurve.scalar), rate=p.EmissionModule.rateOverTime.scalar,
                         duration=p.lengthInSec, widths=[track(size.minCurve),track(size.maxCurve)])
        else:
            assert burst.countCurve.scalar==1 and initial.startSpeed.scalar==0
            layer.update(particle_layer(p) if p.SizeModule.enabled else dict(
                life=initial.startLifetime.scalar, width=[[0,initial.startSize.scalar,0,0]], **gradient_keys(p)))
            layer['spin'] = p.RotationModule.curve.scalar if p.RotationModule.enabled else 0
            if mesh:
                layer.update(scale=nodes[name]['scale'], rotation=nodes[name]['rotation'])
        layers[name] = layer
    (out/'disrupt.json').write_text(json.dumps(layers,separators=(',',':'),allow_nan=False)+'\n')
