"""Extract the two mobile boar projectile prefabs, their mesh and scale."""
from struct import unpack_from
from effect_mesh import effect_geometry
from export import UnityPy, json, out, source
from skill_actions import Action, ATTACH


def export_quills():
    def asset(label, key, kind):
        data = source('boar-quill/'+label, key)
        return next(o for o in UnityPy.load(data).objects if o.type.name == kind)

    mesh = asset('mesh', 'fda7432b8ff491ed', 'Mesh')
    part, _ = effect_geometry(mesh.read())
    part['tip'] = max(part['position'][2::3])
    texture = asset('texture', '05b73de3b7a76aaf', 'Texture2D')
    assert texture.read().m_Name == 'Hero_CPmj_WF_dxl_037'

    def profile(name, projectile, material, tiers):
        action = Action(projectile)
        (_, _, attach), = action.events(ATTACH)
        factor = unpack_from('<fff', attach[20])
        mat = asset(name+'/material', material, 'Material')
        props = mat.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
        tint = dict(props.m_Colors)['_Tex_Color']
        scales = []
        for lod, key in enumerate(tiers, 3):
            data = source(f'boar-quill/{name}/LOD{lod}', key)
            objects = list(UnityPy.load(data).objects)
            root = 'PVPMonster_VFX_Boar_'+name+'_Actack_01'
            assert attach[8][4:].decode().endswith('/'+root)
            assert root+'_LOD'+str(lod) in [o.read().m_Name for o in objects if o.type.name == 'GameObject']
            renderer, = [o.get_raw_data() for o in objects if o.type.name == 'ParticleSystemRenderer']
            assert unpack_from('<q', renderer, 124)[0] == mat.path_id
            assert unpack_from('<q', renderer, 380)[0] == mesh.path_id
            particle, = [o.read() for o in objects if o.type.name == 'ParticleSystem']
            nodes = [o.read() for o in objects if o.type.name == 'Transform']
            child, = [n for n in nodes if n.m_Father.path_id]
            rot = child.m_LocalRotation
            assert rot.x == rot.y == 0 and abs(rot.z-2**-.5) < 1e-6 and rot.z == rot.w
            initial = particle.InitialModule
            assert initial.size3D and not particle.SizeModule.enabled
            size = (initial.startSize, initial.startSizeY, initial.startSizeZ)
            scales.append([round(getattr(child.m_LocalScale, axis)*curve.scalar*k, 5)
                           for axis, curve, k in zip('xyz', size, factor)])
        assert scales[0] == scales[1]
        return dict(scale=scales[0], tint=[round(getattr(tint, c), 6) for c in 'rgb'])

    part['boar'] = profile('Big', '03c57f2731c7a0da', 'b20c7e476087ed6e',
                           ('b547d4ccc7604d41', 'b517f6d9c7716319'))
    part['piglet'] = profile('Small', 'fbecbb08c96058fc', '1a8ba9634888722d',
                             ('235dc3211130019d', '4b322f71b9482510'))
    # The detached effect pixels are unresolved. Both meshes have UVs on
    # the same quill patch of the adult's body atlas. Verify the shared edge.
    body = asset('body', 'cc6fbb3d5e2fdab8', 'Mesh')
    base, _ = effect_geometry(body.read())
    def pairs(data):
        return list(zip(data['uv'][::2], data['uv'][1::2]))
    assert sum(any((u-x)**2+(v-y)**2 < .0006**2 for x, y in pairs(base))
               for u, v in pairs(part)) >= 4
    (out/'boar-quill.js').write_text('// Extracted by tools/boar_quills.py\nexport const boarQuill='+
        json.dumps(part, separators=(',', ':'), allow_nan=False)+'\n')
