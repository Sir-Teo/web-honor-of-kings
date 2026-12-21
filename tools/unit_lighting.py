"""Link the lane and jungle body renderers to their APK lighting settings."""
import json
from struct import pack

from apk_fields import fields
from export import UnityPy, hero_program, out, root, source, sources, texture2ddecoder
from rig import prefabs


# Only the body material using 6da128789fa09866 belongs here. Other
# renderers in the same prefab can be effects with a different shader.
materials = {
    'cheetah': '6cd021d7fe1f5339', 'cub': '3b56df5c09fde1b9',
    'lizard': '101a841142e544ed', 'hatchling': 'b7cdba50854f41bb',
    'boar': '7ed6167a2ccfb4ba', 'piglet': '23fc833f919ba673',
    'bear': '85a63fea77c45230', 'firebeak': '0f5e2f04bdac18ec',
    'spiketail': '4d989d44bfcc61f0', 'storm': '8a1bb9c1d82563d2',
    'overlord': '754b11f207d11434',
    'archer0': '7b19300849ac9be8', 'archer1': '14d752ae860cefc9',
    'ballista0': '4dde3bebff6bd274', 'ballista1': '8d2e95703f07ffc1',
    'cannon0': 'd55d4829a7671162', 'cannon1': '59e938a06b9bb402',
    'super0': 'acfc57f63e554f81', 'super1': '74fc0ad9265deda1',
}


# These c80007369abf3adf materials have full gloss and metalness,
# no glow or Fresnel tint, and a white light map.
reflective = {
    'warrior0': '17c37d2fe518a8af', 'warrior1': '3e9ae9276c340e98',
    'wizard0': 'dd09d6072f8e879c', 'wizard1': '89528905bb4118bf',
    'siege0': 'c2ef80e210cdcb0f', 'siege1': '154e6575a7f87709',
    'falcon': '172c3cf425133a29', 'tyrant': '9ff365c52d4ca321',
    'tyrant/feet': '6e34b394bcb6fbb6', 'tyrant/head': '750c102b0707199c',
    'tyrant/elbows': '5cc4acd04eb0bbfc',
}


def linked_mesh(actor, material_id):
    rig = UnityPy.load((root / prefabs[actor]).read_bytes())
    renderers = [fields(o) for o in rig.objects if o.type.name == 'SkinnedMeshRenderer']
    mesh_id, = (r['m_Mesh']['m_PathID'] for r in renderers
                if any(m['m_PathID'] == material_id for m in r['m_Materials']))
    data = UnityPy.load((root / sources[actor+'.json']['key']).read_bytes())
    mesh, = (o for o in data.objects if o.type.name == 'Mesh' and o.path_id == mesh_id)
    return mesh.read().m_Name


def export_unit_lighting():
    shader, program = hero_program('hero-outline/shader', '6da128789fa09866')
    assert b'_LightTex' not in program and b'_ConstCloudShadowColor' in program
    mapped, code = hero_program('hero-light/wing-shader', 'c80007369abf3adf')
    assert b'textureLod(_HeroMatCup,' in code and b'u_xlat16_36 * 6.0;' in code
    # Null light references use the shader's serialized white default.
    block = (root/'c80007369abf3adf').read_bytes()
    start = block.index(b'LightTex (RGB)')
    assert pack('<I',5)+b'white' in block[start:start+128]
    # The remaining units point to Light_01. Its detached stream is
    # inferred from the dimensions and a constant white ASTC payload.
    ref, = UnityPy.load(source('unit-mask/texture','3e0b826aacd376a6')).objects
    tex = ref.read()
    assert tex.m_Name == 'Light_01'
    assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_MipCount)==(32,32,50,1)
    white = source('unit-mask/stream','9702566065c5dbe3')
    assert len(white) == tex.m_StreamData.size == 576
    assert texture2ddecoder.decode_astc(white,32,32,6,6) == bytes([255])*4096
    sources['unit-mask/stream'].update(texture=tex.m_Name,match='size and constant white mask')
    # With mask.r and gloss both 1 the shader always reads level six.
    # Keep just its sixteen ARGB bytes for the mobile units.
    cap = (out/'hero-matcap.bin').read_bytes()
    assert len(cap) == 87380
    mip = list(cap[-20:-4])
    settings = {}
    for actor, key in {**materials, **reflective}.items():
        label = 'unit-light/' + actor
        obj, = UnityPy.load(source(label, key)).objects
        mat = obj.read(check_read=False)
        assert mat.m_Shader.path_id == (mapped if actor in reflective else shader)
        mesh = linked_mesh(actor.split('/')[0], obj.path_id)
        sources[label].update(mesh=mesh, material=mat.m_Name)
        props = mat.m_SavedProperties
        colors, floats = dict(props.m_Colors), dict(props.m_Floats)
        rim = colors['_RimColor']
        assert rim.r == rim.g == rim.b == 0
        assert floats['_MulColor'] == floats['_EffectTexScale'] == floats['_OutlineSize'] == 1
        ink = colors['_OutlineColor']
        assert [round(c, 5) for c in (ink.r,ink.g,ink.b,ink.a)] == [.12,.1,.1,.5]
        offset = colors['_HightOffset']
        profile = settings[mesh] = dict(offset=[offset.r,offset.g,offset.a])
        if actor in reflective:
            mask = dict(props.m_TexEnvs)['_LightTex'].m_Texture.path_id
            assert mask == (0 if actor.startswith(('wizard','warrior')) else ref.path_id)
            assert floats['_Glossiness'] == floats['_Metalness'] == 1
            assert floats['_GlowIntension'] == 0
            fresnel = colors['_FresnelColor']
            assert fresnel.r == fresnel.g == fresnel.b == 0
            profile['reflective'] = True
        else:
            cloud = colors['_ConstCloudShadowColor']
            profile['cloud'] = [cloud.r,cloud.g,cloud.b]
    # High uses the same battle rig with a separately exported detail mesh.
    settings['PVPMonster_BigLizard_02_Low'] = settings['PVPMonster_BigLizard_02_LowLow']
    settings['PVPMonster_BlueBird_02_Low'] = settings['PVPMonster_BlueBird_Low']
    assert len(settings) == len(materials)+len(reflective)+2
    (out/'unit-light.js').write_text('export const unitLight='+json.dumps(settings,indent=2)+'\n'
        +'export const unitReflection='+json.dumps(mip)+'\n')


if __name__ == '__main__':
    manifest = out/'sources.json'
    sources.update(json.loads(manifest.read_text()))
    export_unit_lighting()
    manifest.write_text(json.dumps(sources,indent=2)+'\n')
