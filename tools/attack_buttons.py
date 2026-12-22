"""Export the battle prefab's three attack buttons and single-burst click effects."""
from hashlib import sha256
import json

from apk_fields import components, fields
from bow_impacts import particle_image
from export import export_args, package_records, Image, UnityPy, out
from level_up import particle_layer
from unpack import values

PREFAB = '5c550cc28ebb5789'
SCHEMAS = '7e9a5d098c1ae3fa'
BASE = 'Form_Battle_Part_SkillBtn/Center/AtkSkill/'
# ParticleSystemRenderer -> Material -> Texture2D. The detached stream in
# the last column is a visual match by dimensions, format and ring profile.
RINGS = {
    'attack-flash.png': ('3fac676f8dd9322b', '025d19e3d0eaee5c', '99274576ab34c415'),
    'skill-flash.png': ('d8ecaa1d0a010a09', '15bb7954e7a407f7', '360c57a164700220')
}
BUTTONS = {
    'basic': ('AtkBtn', 'commonAttack'),
    'minion': ('LastHitBtn', 'SoldierAttack'),
    'tower': ('AttackOrganBtn', 'AttackOrgan')
}


def emitter(obj, parent, size):
    p = obj.read()
    burst, = p.EmissionModule.m_Bursts
    assert not p.looping and not p.ShapeModule.enabled and not p.SizeModule.separateAxes
    assert (burst.time, burst.countCurve.scalar, p.startDelay.scalar, p.simulationSpeed) == (0, 1, 0, 1)
    assert p.InitialModule.startSpeed.scalar == p.InitialModule.startSize.minMaxState == 0
    track = particle_layer(p)
    a, b = track['width']
    assert (a[0], b[0]) == (0, 1)
    assert all(abs(slope - (b[1]-a[1])) < 1e-5 for slope in (a[3], b[2]))
    scale = parent['m_LocalScale']
    assert scale['x'] == scale['y']
    flash = dict(ms=round(track['life']*1000),
                 rgb=[[round(t, 6), *[round(c*255) for c in rgb]] for t, *rgb in track['color']],
                 alpha=[[round(t, 6), round(x, 6)] for t, x in track['opacity']])
    return flash, [round(frame[1]*scale['x']/size, 6) for frame in (a, b)]


def tint(color):
    assert color['r'] == color['g'] == color['b'] and color['a'] == 1
    return round(color['r']*255)


def extract(records, check):
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    materials = {}
    for name, (mat, tex, stream) in RINGS.items():
        material, = UnityPy.load(records[mat]).objects
        texture, = UnityPy.load(records[tex]).objects
        props = fields(material, schemas)['m_SavedProperties']
        assert dict(props['m_TexEnvs'])['_MainTex']['m_Texture']['m_PathID'] == texture.path_id
        assert set(dict(props['m_Colors'])['_TintColor'].values()) == {.5}
        assert dict(props['m_Floats'])['_TintColorMultiplier'] == 2
        materials[material.path_id] = name
        image = particle_image(texture.read(), records[stream]).convert('RGB')
        path = out/name
        if check or name == 'skill-flash.png':
            with Image.open(path) as actual:
                assert image.size == actual.size and image.tobytes() == actual.tobytes(), f'Stale {path}'
        else:
            image.save(path)

    nodes = list(components(UnityPy.load(records[PREFAB]).objects, schemas))

    def one(path, kind, field=None):
        result, = [(o, d) for n, o, d in nodes if n == BASE+path and o.type.name == kind
                   and (not field or field in d)]
        return result

    def rect(path):
        return one(path, 'RectTransform')[1]

    def point(rectangle):
        return [round(rectangle['m_AnchoredPosition'][k], 3) for k in 'xy']

    def areas(name):
        _, region = one(name+'/ButtonRegion', 'MonoBehaviour', 'OriginAreaData')
        assert region['ForbidButton']['m_PathID'] == one(name, 'RectTransform')[0].path_id
        _, forward = one(name+'/ButtonRegion', 'MonoBehaviour', 'forwardScript')
        assert forward['forwardScript']['m_PathID'] == one(name, 'MonoBehaviour', 'm_onDownEventID')[0].path_id
        origin, active = (region[k+'AreaData'] for k in ('Origin', 'Active'))
        assert origin['AreaType'] == active['AreaType'] == 1 and origin['Weight'] == active['Weight'] == 1
        assert point(rect(name+'/ButtonRegion')) == [0, 0]
        return dict(origin=origin['AreaRaduis'], active=active['AreaRaduis'])

    # These three skill regions overlap the outside of the attack cluster.
    # Use the same SkillPos sockets as the touch layout for their unit scale.
    skill = None
    for i in (1, 2, 3):
        socket = rect(f'SkillPos/Skill3Pos{i}')
        assert point(socket) == point(rect(f'SkillBtn{i}'))
        assert socket['m_SizeDelta']['x'] == socket['m_SizeDelta']['y']
        region = dict(size=socket['m_SizeDelta']['x'], **areas(f'SkillBtn{i}'))
        assert skill is None or skill == region
        skill = region

    buttons, flash = {}, None
    for mode, (name, sprite) in BUTTONS.items():
        name = 'NormalSkillBtnGroup/'+name
        frame, face = rect(name), rect(name+'/Present')
        assert tuple(frame['m_AnchorMin'].values()) == tuple(frame['m_AnchorMax'].values()) == (1, 0)
        assert frame['m_LocalScale']['x'] == frame['m_LocalScale']['y']
        size = face['m_SizeDelta']['x']
        assert size == face['m_SizeDelta']['y']
        image, art = one(name+'/Present', 'MonoBehaviour', 'uilodComp')
        assert art['uilodComp']['sourceImagePath'].endswith('/Battle_'+sprite+'.png')
        _, control = one(name, 'MonoBehaviour', 'm_Colors')
        assert control['m_TargetGraphic']['m_PathID'] == image.path_id
        colors = control['m_Colors']
        assert colors['m_ColorMultiplier'] == 1
        normal, pressed = [tint(colors[k]) for k in ('m_NormalColor', 'm_PressedColor')]
        duration = round(colors['m_FadeDuration']*1000)
        assert control['m_Transition'] == (0 if mode == 'basic' else 1)
        if mode == 'basic':
            _, custom = one(name, 'MonoBehaviour', 'tarGraphic')
            assert custom['tarGraphic']['m_PathID'] == image.path_id
            assert (normal, pressed, duration) == (tint(custom['normalColor']), tint(custom['pressedColor']),
                                                    round(custom['duration']*1000))
        assert point(rect(name+'/clickEffect')) == point(face)
        parent = name+'/clickEffect/UI_Effect_02'
        path = parent+('/AttackBtnSkinEffect' if mode == 'basic' else '')+'/circle'
        effect, _ = one(path, 'ParticleSystem')
        _, renderer = one(path, 'ParticleSystemRenderer')
        mask = materials[renderer['m_Materials'][0]['m_PathID']]
        track, width = emitter(effect, one(parent, 'Transform')[1], size)
        assert flash is None or track == flash
        flash = track
        buttons[mode] = dict(center=point(frame), offset=point(face), size=size,
                             scale=round(frame['m_LocalScale']['x'], 4),
                             **areas(name),
                             normal=normal, pressed=pressed, fade=duration, mask=mask, width=width)
    return buttons, skill, flash


def export_attack_buttons(check=False, apk=None):
    keys = {PREFAB, SCHEMAS, *(key for group in RINGS.values() for key in group)}
    records = package_records({'0': keys}, apk)
    buttons, skill, flash = extract(records, check)
    sources = {key: sha256(records[key]).hexdigest() for key in sorted(keys)}
    body = '// Extracted by tools/attack_buttons.py from 12.1.1.10. Prefab units and milliseconds.\n'
    for name, data in [('attackButtons', buttons), ('skillRegion', skill),
                       ('attackFlash', flash), ('attackSources', sources)]:
        rows = ['  '+json.dumps(k)+':'+json.dumps(v, separators=(',', ':')) for k, v in data.items()]
        body += 'export const '+name+'={\n'+',\n'.join(rows)+'\n}\n'
    path = out/'attack-buttons.js'
    if check:
        assert path.read_text() == body, f'Stale {path}'
    else:
        path.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_attack_buttons(args.check, args.apk)
    print('Verified 3 attack and 3 skill regions, press tints, burst tracks and 2 ring textures')
