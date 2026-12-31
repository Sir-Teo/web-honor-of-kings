"""Read the battle skill press clips, upgrade buttons and cast cursor from 12.1.1.10."""
from hashlib import sha256
import json
from math import degrees, hypot

from apk_fields import components, fields
from effect_mesh import effect_geometry
from level_up import particle_layer
from attack_buttons import BASE, PREFAB, SCHEMAS
from export import export_args, package_records, Image, UnityPy, decode, out, texture2ddecoder
from unpack import values

SUGGEST, MATERIAL, RING = '4b314b86792b828e', '1bf1f7eb2930be78', 'c2dcb96210bcc087'
# Detached RGB24 stream matched visually to UI_yujiadian_yuanhuan01.
RING_PIXELS = '8360aeec71c2516c'
FULL, MID = '2858f62e3abebbcc', 'd7ef9d6c254c3d9d'
# Detached ETC2 streams matched visually by format, dimensions and profile.
SPARK = ('dd9ebdf42ff10a97', '14849dcbc6bc6d92', '1b60ee4969560663')
SWIRL = ('dc2fd63f8e8bb39c', '61a7b81613761f42', '7900cd978b7d740e')
COUNT, COUNT_MESH = '038aa1bdf1101b97', 'd04608d1c22a53b9'
PANEL = '221753ca70253c78'
FORM = 'Form_Battle_Part_SkillCursor'
CLIPS = ('f4c0c429e60230dc', '9eae42f8ccf41c66', '8c8678c05efd40c0', '84db3ebbd6a09613')
CANCEL_DEMO = '82c1f92bd05a1678'
# The detached ETC2 stream is matched visually to GroupCommon LOD3.
ATLAS, PIXELS = 'c00b04b6922498ec', 'baf0ec2c681f72ff'
PARTS = {'wheel': 'SkillCursor', 'thumb': 'SkillCursor/Cursor', 'cancel': 'CancelSkill',
         'edge': 'DistanceCancelTips/imgTips', 'edge-active': 'DistanceCancelTips/imgTipsRed'}


def lookup(records, key, schemas):
    entries = list(components(UnityPy.load(records[key]).objects, schemas))

    def one(path, kind, field=None):
        data, = (d for p, o, d in entries if p == path and o.type.name == kind and (not field or field in d))
        return data
    return one


def clip(records, key, at_root=False):
    obj, = UnityPy.load(records[key]).objects
    return obj.path_id, decode(bytes(144)+obj.get_raw_data(), {}, ui=True, ui_root=at_root)


def press(records, schemas, emit):
    one = lookup(records, PREFAB, schemas)
    animations = dict(clip(records, key, True) for key in CLIPS)
    holds, sizes, utilities = set(), set(), set()
    atlas_refs = {}
    art = [('SkillFrame', 'skillFrameBg_new', 'frame'), ('cdAniFrame', 'SkillCd_2', 'cooldown'),
           ('cdAniFrame/arrowSkill', 'SkillCd', 'pointer'), ('disableFrame', 'NoAction', 'disabled'),
           ('noblueFrame', 'NoBlue', 'mana')]
    for slot in [*range(1, 12), 15]:
        button = BASE+'SkillBtn'+str(slot)
        events = one(button, 'MonoBehaviour', 'c_holdTimeValue')
        assert [events['m_on'+event+'EventID'] for event in ('Down', 'Up', 'DragStart', 'Hold', 'HoldEnd')] == [
            1105, 1106, 1113, 1133, 1134]
        holds.add(events['c_holdTimeValue'])
        refs = one(button+'/Present', 'Animation')['m_Animations']
        assert [ref['m_PathID'] for ref in refs] == list(animations)
        base = button+'/Present/'
        # Check the actual LOD3 references on every slot, including items.
        for part, sprite, filename in art:
            if filename == 'mana' and slot > 4:
                continue
            layer = one(base+part, 'MonoBehaviour', 'uilodComp')
            lod = layer['uilodComp']
            assert lod['sourceImagePath'].endswith('/Battle_'+sprite+'.png')
            ref = (lod['lod3Path'], lod['lod3Name'])
            assert atlas_refs.setdefault(part, ref) == ref
            if slot == 1:
                emit(layer, 'skill-'+filename+'.png')
            if part == 'cdAniFrame':
                assert [layer[k] for k in ('m_Type', 'm_FillMethod', 'm_FillClockwise', 'm_FillOrigin')] == [3, 4, 1, 2]
                assert one(base+part, 'RectTransform')['m_LocalScale']['x'] == -1
        if slot > 4:
            diameters = []
            for part in ('SkillImg', 'SkillFrame', 'cdAniFrame', 'cdAniFrame/arrowSkill', 'disableFrame'):
                rect = one(base+part, 'RectTransform')
                w, h = [rect['m_SizeDelta'][axis] for axis in 'xy']
                assert w == h and all(abs(n) < .01 for n in rect['m_AnchoredPosition'].values())
                diameters.append(int(w))
            utilities.add(tuple(diameters))
        else:
            # A radial 360 fill, clockwise from the top, on the main skill slots.
            image = one(base+'comboCD', 'MonoBehaviour', 'uilodComp')
            assert image['uilodComp']['sourceImagePath'].endswith('/Battle_ComboCD.png')
            assert [image[key] for key in ('m_Type', 'm_FillMethod', 'm_FillClockwise', 'm_FillOrigin')] == [3, 4, 1, 2]
            if slot == 1:
                emit(image, 'skill-recast.png')
            face, ring = [one(base+n, 'RectTransform')['m_SizeDelta'] for n in ('SkillImg', 'comboCD')]
            assert face['x'] == face['y'] and ring['x'] == ring['y']
            sizes.add((int(face['x']), int(ring['x'])))
    (face, ring), = sizes
    (icon, frame, sweep, arrow, disabled), = utilities
    assert sweep == arrow and frame == disabled
    utility = dict(face=icon, frame=frame, sweep=sweep)
    hold, = holds
    rate, = {c['rate'] for c in animations.values()}
    scales = []
    for c in animations.values():
        assert c['tracks'] == [['', 'scale']] and c['rows'][-1] == c['rows'][-2]
        assert all(x == y and z == 1 for x, y, z in c['rows'])
        scales.append([row[0] for row in c['rows'][:-1]])
    disabled, normal, down, up = scales
    assert set(disabled+normal) == {1} and down == up[::-1] and down[0] == 1
    # Both clips are linear. Retain frame counts so CSS can interpolate at the display rate.
    frames = len(down)-1
    assert all(abs(x-(1+(down[-1]-1)*i/frames)) < .00001 for i, x in enumerate(down))
    return dict(holdMs=round(hold*1000), pressed=down[-1], frames=frames, rate=int(rate)), dict(face=face, diameter=ring), utility


def atlas_sprites(records, check, atlas_key=ATLAS, pixels_key=PIXELS):
    """Resolve GroupCommon LOD3 sprites from each panel's UI image references."""
    objects = list(UnityPy.load(records[atlas_key]).objects)
    tex, = (o for o in objects if o.type.name == 'Texture2D')
    t = tex.read()
    w, h = t.m_Width, t.m_Height
    assert t.m_TextureFormat == 47 and len(records[pixels_key]) == w*h
    pixels = texture2ddecoder.decode_etc2a8(records[pixels_key], w, h)
    atlas = Image.frombytes('RGBA', (w, h), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    sprites = {s.m_Name: s for o in objects if o.type.name == 'Sprite' for s in [o.read()]}

    def emit(image, filename, manifest=None):
        lod = image['uilodComp']
        assert lod['lod3Path'].endswith('/'+t.m_Name+'.asset')
        sprite = sprites[lod['lod3Name']]
        assert sprite.m_RD.texture.path_id == tex.path_id
        r = sprite.m_Rect
        rect = (int(r.x), h-int(r.y+r.height), int(r.x+r.width), h-int(r.y))
        region = atlas.crop(rect)
        if manifest is not None:
            manifest[filename] = dict(atlas=t.m_Name, rect=list(rect))
        file = out/filename
        if check:
            with Image.open(file) as actual:
                assert actual.size == region.size and actual.convert('RGBA').tobytes() == region.tobytes(), file
        else:
            region.save(file)
        return sprite
    return emit


def cursor(records, schemas, emit):
    one = lookup(records, PANEL, schemas)
    height = one(FORM, 'MonoBehaviour', 'm_referenceResolution')['m_referenceResolution']['y']
    assert one(FORM, 'MonoBehaviour', 'm_MatchWidthOrHeight')['m_MatchWidthOrHeight'] == 1
    base = FORM+'/Center/'
    sizes = {}
    for name, subpath in PARTS.items():
        path = base+subpath
        image = one(path, 'MonoBehaviour', 'uilodComp')
        emit(image, 'cast-'+name+'.png')
        rect = one(path, 'RectTransform')
        assert rect['m_Pivot'] == {'x': .5, 'y': .5}
        size = rect['m_SizeDelta']
        sizes[name] = [round(size[axis]) for axis in 'xy']
        if name in ('wheel', 'cancel'):
            assert one(path, 'MonoBehaviour', 'm_MirrorType')['m_MirrorType'] == 2
        if name == 'wheel':
            normal = [round(image['m_Color'][k]*255) for k in 'rgb']
    assert all(x == y for x, y in (sizes[k] for k in ('wheel', 'thumb', 'cancel')))
    assert sizes['edge'] == sizes['edge-active']
    anchors = set()
    for suffix in ('CancelSkill', 'CancelSkill_RectTemp'):
        rect = one(base+suffix, 'RectTransform')
        pos, anchor = rect['m_AnchoredPosition'], rect['m_AnchorMin']
        assert anchor == rect['m_AnchorMax'] and anchor['x'] == 1
        anchors.add((-round(pos['x']), round((1-anchor['y'])*height-pos['y'])))
    (right, top), = anchors
    # The tutorial drives this same Image color from blue to red during a cancel.
    _, demo = clip(records, CANCEL_DEMO)
    assert demo['tracks'][5:8] == [[('Center/SkillCursor', 'm_Color.'+channel), 'scalar'] for channel in 'rgb']
    colors = [[round(c*255) for c in row[7:10]] for row in demo['rows']]
    assert colors[0] == normal
    return dict(height=int(height), size=sizes['wheel'][0], thumb=sizes['thumb'][0],
                cancel=sizes['cancel'][0], right=right, top=top, edge=sizes['edge'], normal=normal, active=max(colors))


def recommendation(records, schemas, check):
    # The low-detail version is a single rotating particle with constant tint.
    entries = list(components(UnityPy.load(records[SUGGEST]).objects, schemas))
    path = 'UI_skill_yujiadian_low/jiantou'
    particle, = (o.read() for p, o, d in entries if p == path and o.type.name == 'ParticleSystem')
    renderer, = (d for p, o, d in entries if p == path and o.type.name == 'ParticleSystemRenderer')
    material, = UnityPy.load(records[MATERIAL]).objects
    tex, = UnityPy.load(records[RING]).objects
    assert renderer['m_Materials'][0]['m_PathID'] == material.path_id
    props = fields(material, schemas)['m_SavedProperties']
    assert dict(props['m_TexEnvs'])['_MainTex']['m_Texture']['m_PathID'] == tex.path_id
    t = tex.read()
    assert (t.m_Name, t.m_Width, t.m_Height, t.m_TextureFormat) == ('UI_yujiadian_yuanhuan01', 128, 128, 3)
    assert t.m_StreamData.size == len(records[RING_PIXELS]) == 128*128*3
    assert particle.looping and particle.EmissionModule.m_BurstCount == 1
    assert particle.InitialModule.startRotation.scalar == 0 and particle.RotationModule.enabled
    assert particle.RotationModule.curve.minMaxState == 0
    layer = particle_layer(particle)
    assert layer['life'] == particle.lengthInSec
    assert all(k[2:] == [0, 0] for k in layer['width']) and len(layer['width']) == 2
    tint, = {tuple(round(255*x) for x in k[1:]) for k in layer['color']}
    pixels = Image.frombytes('RGB', (128, 128), records[RING_PIXELS]).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    ring = Image.new('RGBA', pixels.size, tint)
    ring.putalpha(pixels.convert('L'))
    file = out/'skill-recommend.png'
    if check:
        with Image.open(file) as actual:
            assert actual.size == ring.size and actual.convert('RGBA').tobytes() == ring.tobytes(), file
    else:
        ring.save(file)
    return dict(life=layer['life'], spin=round(degrees(particle.RotationModule.curve.scalar), 4),
                width=[round(k[1], 6) for k in layer['width']],
                opacity=[[round(x, 6) for x in k] for k in layer['opacity']])


def recommendation_layers(records, schemas, check, pulse):
    # Each emitter uses Local scaling. The common 1.5 factor cancels when
    # fitting all three to the last ring key, including the nested swirl.
    def systems(key, path):
        one = lookup(records, key, schemas)
        nodes = components(UnityPy.load(records[key]).objects, schemas)
        result = {}
        for name, obj, data in nodes:
            if obj.type.name != 'ParticleSystem':
                continue
            assert name.startswith(path)
            p = obj.read()
            assert p.looping and not p.prewarm and p.simulationSpeed == 1 and p.startDelay.scalar == 0
            assert p.scalingMode == 1 and set(one(name, 'Transform')['m_LocalScale'].values()) == {1.5}
            renderer = one(name, 'ParticleSystemRenderer')
            assert renderer['m_RenderMode'] == 0
            mat = renderer['m_Materials'][0]['m_PathID']
            layer = particle_layer(p)
            assert layer['life'] == p.lengthInSec == pulse['life']
            burst, = p.EmissionModule.m_Bursts
            assert (burst.time, burst.probability, burst.countCurve.minMaxState) == (0, 1, 0)
            rate = p.EmissionModule.rateOverTime
            assert rate.minMaxState == 0
            for field in ('width', 'color', 'opacity'):
                layer[field] = [[round(x, 6) for x in row] for row in layer[field]]
            layer.update(burst=int(burst.countCurve.scalar), rate=int(rate.scalar))
            if name == path:
                shape = p.ShapeModule
                assert shape.enabled and shape.type == 0 and shape.radiusThickness == 0
                assert not p.RotationModule.enabled and not p.InitialModule.startSpeed.minMaxState
                layer.update(radius=shape.radius.value, speed=p.InitialModule.startSpeed.scalar)
            else:
                assert p.RotationModule.enabled and not p.RotationModule.curve.minMaxState
                assert p.InitialModule.startRotation.minScalar == p.InitialModule.startRotation.scalar == 0
                layer.update(spin=round(degrees(p.RotationModule.curve.scalar), 4),
                             limit=p.InitialModule.maxNumParticles)
            result[name[len(path):]] = (mat, layer)
        return result

    full = systems(FULL, 'UI_skill_yujiadian_RT/tuijian01')
    mid = systems(MID, 'UI_skill_yujiadian_mid_RT/tuijian01')
    assert set(full) == {'', '/jiantou', '/xuanwo'} and set(mid) == {'', '/jiantou'}
    assert all(full[k] == v for k, v in mid.items())
    ring_mat, ring = full['/jiantou']
    assert ring_mat == next(iter(UnityPy.load(records[MATERIAL]).objects)).path_id
    assert [k[1] for k in ring['width']] == pulse['width']
    assert ring['spin'] == pulse['spin'] and ring['opacity'] == pulse['opacity']

    def sprite(part, name, keys, texture_name, fmt):
        mat_id, layer = full[part]
        mat, tex, stream = keys
        material, = UnityPy.load(records[mat]).objects
        texture, = UnityPy.load(records[tex]).objects
        assert material.path_id == mat_id
        props = fields(material, schemas)['m_SavedProperties']
        assert dict(props['m_TexEnvs'])['_MainTex']['m_Texture']['m_PathID'] == texture.path_id
        t = texture.read()
        assert (t.m_Name, t.m_Width, t.m_Height, t.m_TextureFormat) == (texture_name, 64, 64, fmt)
        assert t.m_StreamData.size == len(records[stream])
        decoder = texture2ddecoder.decode_etc2a8 if fmt == 47 else texture2ddecoder.decode_etc2
        raw = decoder(records[stream], 64, 64)
        image = Image.frombytes('RGBA', (64, 64), raw, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if fmt == 45:
            tint, = {tuple(round(255*x) for x in row[1:]) for row in layer.pop('color')}
            mask = image.convert('L')
            image = Image.new('RGBA', image.size, tint)
            image.putalpha(mask)
        file = out/('skill-'+name+'.png')
        if check:
            with Image.open(file) as actual:
                assert actual.size == image.size and actual.convert('RGBA').tobytes() == image.tobytes(), file
        else:
            image.save(file)
        return layer

    return dict(spark=sprite('', 'spark', SPARK, 'UI_yujiadian_glow_lizi01', 47),
                swirl=sprite('/xuanwo', 'swirl', SWIRL, 'UI_yujiadian_xuanwo_01', 45))


def learning(records, schemas, check, emit):
    one = lookup(records, PREFAB, schemas)
    variants = set()
    for slot in range(1, 5):
        button = BASE+'SkillBtn'+str(slot)+'/LearnBtn'
        icon = button+'/AddImg'
        assert one(button, 'MonoBehaviour', 'm_onClickEventID')['m_onClickEventID'] == 1184
        assert one(button, 'MonoBehaviour', 'uilodComp')['m_Color']['a'] == 0
        image = one(icon, 'MonoBehaviour', 'uilodComp')
        assert image['m_Color']['a'] == 1
        sprite = 'Btatlea_dd_cIon' if slot < 3 else 'BtatleB_tn_dAdBtYnellwo'
        assert image['uilodComp']['lod3Name'] == sprite
        if slot in (1, 3):
            emit(image, 'skill-learn.png' if slot == 1 else 'skill-suggest.png')
        effect = one(icon+'/Effect02', 'MonoBehaviour', 'm_resPathNew')
        assert effect['m_resPathNew'] == 'UI_skill_yujiadian' and effect['m_isEndlessPlay']
        hit = one(button, 'RectTransform')['m_SizeDelta']
        rect = one(icon, 'RectTransform')
        face = rect['m_SizeDelta']
        assert hit['x'] == hit['y'] and face['x'] == face['y']
        variants.add((int(hit['x']), int(face['x']), tuple(round(rect['m_AnchoredPosition'][k], 3) for k in 'xy')))
    (size, face, offset), = variants
    count = lookup(records, COUNT, schemas)
    path = 'AutoLearnSkillCounting/AutoLearnSkillEffect'
    mesh, = UnityPy.load(records[COUNT_MESH]).objects
    assert count(path, 'MeshFilter')['m_Mesh']['m_PathID'] == mesh.path_id
    scale = count(path, 'Transform')['m_LocalScale']
    assert scale['x'] == scale['y']
    _, handler = effect_geometry(mesh.read())
    radii = [hypot(x, y)*scale['x'] for x, y, _ in handler.m_Vertices]
    assert len(radii) == 62
    pulse = recommendation(records, schemas, check)
    return dict(size=size, face=face, offset=offset, radii=[round(f(radii), 3) for f in (min, max)],
                pulse=pulse, **recommendation_layers(records, schemas, check, pulse))


def export_skill_controls(check=False, apk=None):
    keys = {PREFAB, PANEL, SCHEMAS, *CLIPS, CANCEL_DEMO, ATLAS, PIXELS,
            SUGGEST, MATERIAL, RING, RING_PIXELS, COUNT, COUNT_MESH, FULL, MID, *SPARK, *SWIRL}
    records = package_records({'0': keys}, apk)
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    sources = {key: sha256(records[key]).hexdigest() for key in sorted(keys)}
    text = '// Extracted by tools/skill_controls.py from 12.1.1.10. Prefab units and milliseconds.\n'
    emit = atlas_sprites(records, check)
    feedback, recast, utility = press(records, schemas, emit)
    for name, data in [('skillPress', feedback), ('skillRecast', recast), ('utilityControl', utility),
                       ('skillCursor', cursor(records, schemas, emit)),
                       ('skillLearn', learning(records, schemas, check, emit)), ('skillControlSources', sources)]:
        text += 'export const '+name+'='+json.dumps(data, separators=(',', ':'))+'\n'
    path = out/'skill-controls.js'
    if check:
        assert path.read_text() == text, f'Stale {path}'
    else:
        path.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_skill_controls(args.check, args.apk)
    print('Verified 12 skill slots, 4 presentation clips, upgrade geometry, three recommendation tiers, cursor, recast ring, utility geometry and 15 sprites')
