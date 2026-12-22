"""Check the skill layout editor's events and project its exchange indicators."""
import json

from PIL import ImageChops
from apk_fields import components
from bow_impacts import extent, particle_image
from export import export_args, package_records, Image, UnityPy, out
from level_up import particle_layer
from skill_ready import compact
from joystick import COMMON, ENGLISH, LANGUAGE, SCHEMAS, SETTINGS, SETTING_PIXELS, TEXTURE
from skill_controls import atlas_sprites, lookup
from unpack import values

FORM = '510487f86361368d'
PANEL = 'Form_SkillButtonCustom/Center/'
ART = {
    'select': ('select', 'SkillButtomCustom_Bg_XuanZhong', 'layout-select.png'),
    'canSwitch/Img': ('available', 'SkillButtomCustom_Bg_Kexuan', 'layout-available.png'),
    'canSwitch/changeIcon': ('icon', 'Common_Btn_ExchangeBtn', 'layout-exchange.png'),
}


# The detached texture streams are visual matches to the material-linked
# texture headers. Pack at native resolution, using luminance for additive RGB.
BURST = [
    ('904d53fec2078477', 'f2de855b20898ade', 'c5873afe77006d31', (0, 0)),
    ('f1699c7f83a6f1d2', '8d36fcc4ffa8fc81', '22b960bc70d6eac9', (128, 0)),
    ('4f5779313dae460a', 'a73e07ce95a7291a', '0ee219749c41944a', (128, 64)),
    ('aea064b83c4eaa7d', 'c828338a1a0b133a', 'd429415006122d2c', (0, 128)),
]


def spark_tracks(p):
    start, limit, shape = p.InitialModule, p.ClampVelocityModule, p.ShapeModule
    assert shape.enabled and shape.type == 4 and limit.enabled and not limit.separateAxis
    color, gradient = start.startColor, p.ColorModule.gradient
    size = p.SizeModule.curve
    assert (size.minMaxState, color.minMaxState, gradient.minMaxState) == (2, 2, 1)
    assert size.minScalar == size.scalar == 1
    grad = gradient.maxGradient
    assert all(getattr(grad, 'key'+str(i)).a == 1 for i in range(grad.m_NumAlphaKeys))

    def rgb(c):
        return [c.r, c.g, c.b]

    def keys(curve):
        return [[f.time, f.value, f.inSlope, f.outSlope] for f in curve.m_Curve]

    return dict(life=extent(start.startLifetime), speed=extent(start.startSpeed),
                size=extent(start.startSize), spin=extent(p.RotationModule.curve),
                radius=shape.radius.value, cone=shape.angle, damp=limit.dampen, limit=limit.magnitude.scalar,
                tint=[rgb(color.minColor), rgb(color.maxColor)],
                color=[[getattr(grad, 'ctime'+str(i))/65535, *rgb(getattr(grad, 'key'+str(i)))]
                       for i in range(grad.m_NumColorKeys)],
                width=[keys(size.minCurve), keys(size.maxCurve)])


def swap_effect(records, schemas, check):
    # Two emitters share the name 'glow'. Resolve each renderer by owner.
    nodes, emitters, renderers = {}, {}, {}
    base = PANEL+'panelUISlot/slot1/swapSuc/RawRoot1/UI_tongyong_start_01'
    for path, obj, data in components(UnityPy.load(records[FORM]).objects, schemas):
        if not path.startswith(base):
            continue
        if path == base and obj.type.name == 'Transform':
            nodes['scale'] = data['m_LocalScale']['x']
        if obj.type.name == 'ParticleSystem':
            emitters[data['m_GameObject']['m_PathID']] = obj
        if obj.type.name == 'ParticleSystemRenderer':
            renderers[data['m_Materials'][0]['m_PathID']] = data['m_GameObject']['m_PathID']
    sheet = Image.new('LA', (192, 160), (255, 0))
    layers = nodes['layers'] = []
    for mat, header, pixels, corner in BURST:
        material, = UnityPy.load(records[mat]).objects
        texture, = UnityPy.load(records[header]).objects
        props = material.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
        tint = dict(props.m_Colors)['_TintColor']
        assert tint.r == tint.g == tint.b and dict(props.m_Floats)['_TintColorMultiplier'] == 2
        p = emitters[renderers[material.path_id]].read()
        burst, = p.EmissionModule.m_Bursts
        assert not p.looping and not p.startDelay.scalar and not p.EmissionModule.rateOverTime.scalar
        assert (burst.time, burst.cycleCount, p.simulationSpeed) == (0, 1, 1)
        count = min(p.InitialModule.maxNumParticles, int(burst.countCurve.scalar))
        if count == 1:
            track = particle_layer(p)
            track['spin'] = p.RotationModule.curve.scalar if p.RotationModule.enabled else 0
        else:
            assert count == 11 and burst.countCurve.scalar == 15
            track = spark_tracks(p)
        image = particle_image(texture.read(), records[pixels])
        assert image.width == image.height
        mask = ImageChops.multiply(image.convert('L'), image.getchannel('A'))
        sheet.paste(Image.merge('LA', (Image.new('L', mask.size, 255), mask)), corner)
        layers.append(dict(**track, count=count, gain=2*tint.r*tint.a, crop=[*corner, image.width]))
    pic = out/'layout-burst.png'
    if check:
        with Image.open(pic) as saved:
            assert saved.size == sheet.size and saved.tobytes() == sheet.tobytes(), pic
    else:
        sheet.save(pic, optimize=True)
    return compact(nodes)


def export_layout_controls(check=False, apk=None):
    packages = {'0': {FORM, SCHEMAS, SETTINGS, SETTING_PIXELS, COMMON, TEXTURE}, LANGUAGE: {ENGLISH}}
    for mat, header, pixels, _ in BURST:
        packages['0'].update((mat, header, pixels))
    records = package_records(packages, apk)
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    one = lookup(records, FORM, schemas)
    settings = atlas_sprites(records, check, SETTINGS, SETTING_PIXELS)
    common = atlas_sprites(records, check, COMMON, TEXTURE)
    english = records[ENGLISH].replace(b'<color=orange>', b'').replace(b'</color>', b'')
    for message in [
        b'Select a skill button, then tap another skill button to swap their positions.',
        b'Apply the button layout for this hero to all heroes?',
        b'This feature is not available for 4-skill heroes. Please configure manually.',
        b'Would you like to restore the buttons for the current hero to default?',
    ]:
        assert message+b'\0' in english

    def event(path):
        return one(PANEL+path, 'MonoBehaviour', 'm_onClickEventID')['m_onClickEventID']

    assert event('panelBtn/btnApplyAll') == 16104
    assert event('panelBtn/btnRevertDefault') == 16103
    assert event('panelUISlot/slot0') == 0  # Attack is not a swappable skill.
    refs, controls = {}, {}
    for i in range(1, 11):
        slot = 'panelUISlot/slot'+str(i)
        assert event(slot) == 16105
        path = PANEL+slot
        size = one(path, 'RectTransform')['m_SizeDelta']
        assert size['x'] == size['y'] == 106
        dims = {'size': size['x']}
        for part, (key, source, file) in ART.items():
            # The last slot has a blank Image instead of the exchange arrow.
            if i == 10 and key == 'icon':
                image = one(path+'/canSwitch/Image', 'MonoBehaviour', 'uilodComp')
                assert not image['uilodComp']['sourceImagePath']
                continue
            child = path+'/'+part
            layer = one(child, 'MonoBehaviour', 'uilodComp')
            lod = layer['uilodComp']
            assert lod['sourceImagePath'].endswith('/'+source+'.png')
            ref = lod['lod3Path'], lod['lod3Name']
            assert refs.setdefault(part, ref) == ref
            if i == 1:
                emit = common if source.startswith('Common_') else settings
                emit(layer, file)
            rect = one(child, 'RectTransform')
            width = rect['m_SizeDelta']['x']
            assert width == rect['m_SizeDelta']['y']
            dims[key] = width
            if key == 'icon':
                dims['rise'] = round(rect['m_AnchoredPosition']['y'], 2)
        group = 'utility' if i > 4 else 'upper' if i > 2 else 'lower'
        template = controls.setdefault(group, dims)
        assert all(template[key] == value for key, value in dims.items())
    text = 'export const layoutArt='+json.dumps(controls, separators=(',', ':'))+'\n'
    effect = swap_effect(records, schemas, check)
    text += 'export const swapBurst='+json.dumps(effect, separators=(',', ':'), allow_nan=False)+'\n'
    config = out/'layout-art.js'
    if check:
        assert config.read_text() == text
    else:
        config.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_layout_controls(args.check, args.apk)
    print('Verified layout editor, ten exchange slots, reset, apply to all, three sprites and four swap emitters')
