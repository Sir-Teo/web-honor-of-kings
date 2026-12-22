"""Export the 12.1.1.10 skill-ready cue and check its link to all 12 skill slots."""
from hashlib import sha256
from PIL import ImageChops
from apk_fields import components
from attack_buttons import BASE, PREFAB, SCHEMAS
from bow_impacts import extent, particle_image
from export import export_args, package_records, Image, UnityPy, decode, json, out
from level_up import gradient_keys, particle_layer, size_keys
from unpack import values

END = '984939f20afb2d63'
# The skill panel requests UI_anjian_02 by name. The virtual hero panel
# contains an inline instance, including the materials on all four emitters.
INLINE = 'abeb1e7299ca2edd'
NODE = 'Form_Battle_Part_VirtualHeroChangeSkill/Center/Buttons/Button1/Panel_CD/CD_End/UI_anjian_02'
# Renderer -> material -> main texture. Detached pixels are visual matches.
LAYERS = [
    ('glow', '', '904d53fec2078477', 'f2de855b20898ade', 'c5873afe77006d31'),
    ('rim', '/circle', '207ef417f2de98b2', 'c96316563b73f188', 'b00a7b8f22d42d98'),
    ('ring', '/quan_01', '183a5d77ca8d8bbd', '96dfca7584935db3', '3078df1ca25f28b0'),
    ('sparks', '/lizi01', 'ca0c966158f9d2cb', '926464b6805a694c', '5698910c44abadc4'),
]


def gate(records, schemas):
    clip, = UnityPy.load(records[END]).objects
    data = decode(bytes(144)+clip.get_raw_data(), {}, ui=True)
    assert data['tracks'] == [[('CD_End/effect', 'm_IsActive'), 'scalar']]
    stop = data['rows'].index([0])
    assert all(row == [int(i < stop)] for i, row in enumerate(data['rows']))
    panels, sockets = set(), set()
    for path, obj, d in components(UnityPy.load(records[PREFAB]).objects, schemas):
        if not path.startswith(BASE+'SkillBtn'):
            continue
        slot, _, sub = path[len(BASE):].partition('/')
        if sub == 'Present/Panel_CD' and obj.type.name == 'Animation':
            assert clip.path_id in [a['m_PathID'] for a in d['m_Animations']]
            panels.add(slot)
        if sub == 'Present/Panel_CD/CD_End/effect' and 'm_resFullPath' in d:
            assert d['m_resFullPath'] == 'UGUI/SystemRes/012_Battle/Particle/UI_anjian_02.prefab'
            assert d['m_IsNotLoadOnLowDevice']
            sockets.add(slot)
    assert panels == sockets == {'SkillBtn'+str(i) for i in [*range(1, 12), 15]}
    return dict(rate=int(data['rate']), stop=stop)


def emitter(p, name):
    init = p.InitialModule
    burst, = p.EmissionModule.m_Bursts
    assert (p.simulationSpeed, p.looping, p.EmissionModule.rateOverTime.scalar) == (1, False, 0)
    assert (burst.time, burst.cycleCount, burst.probability, burst.countCurve.minMaxState) == (0, 1, 1, 0)
    count = min(init.maxNumParticles, int(burst.countCurve.scalar))
    base = dict(count=count, delay=p.startDelay.scalar)
    if name == 'sparks':
        uv, shape, clamp = p.UVModule, p.ShapeModule, p.ClampVelocityModule
        assert shape.enabled and shape.type == 0 and not shape.radiusThickness
        assert uv.enabled and uv.tilesX == uv.tilesY == 3
        assert clamp.enabled and not clamp.separateAxis and not clamp.drag.scalar
        gradient = p.ColorModule.gradient
        assert gradient.minMaxState == 3
        return dict(**base, life=extent(init.startLifetime), size=extent(init.startSize),
                    radius=shape.radius.value, speed=extent(init.startSpeed), angle=extent(init.startRotation),
                    limit=clamp.magnitude.scalar, damp=clamp.dampen, spin=extent(p.RotationModule.curve),
                    width=size_keys(p.SizeModule.curve, 1), tiles=uv.tilesX,
                    cell=int((uv.startFrame.scalar+uv.frameOverTime.scalar) % 1 * uv.tilesX * uv.tilesY),
                    gradients=[gradient_keys(p, g) for g in (gradient.minGradient, gradient.maxGradient)])
    assert init.startSpeed.scalar == 0
    if name == 'rim':
        assert not p.SizeModule.enabled
        return dict(**base, life=init.startLifetime.scalar, width=[[0, init.startSize.scalar, 0, 0]],
                    **gradient_keys(p))
    layer = particle_layer(p)
    if name == 'ring':
        layer.update(angle=init.startRotation.scalar, spin=size_keys(p.RotationModule.curve, 1))
    return base | layer


def compact(value):
    if isinstance(value, dict):
        return {k: compact(v) for k, v in value.items()}
    if isinstance(value, list):
        return [compact(v) for v in value]
    return round(value, 6) if isinstance(value, float) else value


def export_ready(check=False, apk=None):
    keys = {PREFAB, END, INLINE, SCHEMAS} | {k for row in LAYERS for k in row[2:]}
    records = package_records({'0': keys}, apk)
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    result = gate(records, schemas)
    nodes = {(path, o.type.name): (o, d) for path, o, d in components(UnityPy.load(records[INLINE]).objects, schemas)
             if path.startswith(NODE)}
    alpha = Image.new('L', (256, 256))
    for i, (name, suffix, material, texture, pixels) in enumerate(LAYERS):
        path = NODE+suffix
        mat, = UnityPy.load(records[material]).objects
        tex, = UnityPy.load(records[texture]).objects
        renderer = nodes[path, 'ParticleSystemRenderer'][1]
        assert renderer['m_Materials'][0]['m_PathID'] == mat.path_id
        assert dict(mat.read().m_SavedProperties.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
        layer = emitter(nodes[path, 'ParticleSystem'][0].read(), name)
        layer['opacityScale'] = dict(mat.read().m_SavedProperties.m_Colors)['_TintColor'].a
        result[name] = layer
        image = particle_image(tex.read(), records[pixels])
        assert image.size == (128, 128)
        mask = ImageChops.multiply(image.convert('L'), image.getchannel('A'))
        alpha.paste(mask, (i % 2 * 128, i // 2 * 128))
    sheet = Image.new('LA', alpha.size, (255, 0))
    sheet.putalpha(alpha)
    result['sources'] = {k: sha256(records[k]).hexdigest() for k in sorted(keys)}
    text = '// Exported by tools/skill_ready.py. Detached textures matched visually.\n'
    text += 'export default '+json.dumps(compact(result), separators=(',', ':'))+'\n'
    js, png = out/'skill-ready.js', out/'skill-ready.png'
    if check:
        assert js.read_text() == text, js
        with Image.open(png) as actual:
            assert actual.size == sheet.size and actual.tobytes() == sheet.tobytes(), png
    else:
        js.write_text(text)
        sheet.save(png, optimize=True)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_ready(args.check, args.apk)
    print('Verified CD_End, 12 skill slots and four UI_anjian_02 emitters')
