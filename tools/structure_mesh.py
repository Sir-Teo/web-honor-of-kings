"""Pack the PVP_16 structures and check their intact and destroyed baked lighting."""
from base64 import b64encode
from hashlib import sha256
from struct import pack
import numpy as np

from export import MeshHandler, UnityPy, export_args, json, out, package_records, shader_program, sources

# Renderer prefab, mesh, material, albedo metadata. The four detached
# image streams are still selected by UV fit in field.py.
STRUCTURES = {
    'tower0': ('ae8a0f23fcb80ece', 'ac30aeadfe9188db', '9ad3fa4008731966', 'eb79533ad92c96df'),
    'tower1': ('c7e4622b75d5e60e', 'aa86e6c37850b3a2', 'c8e280ecdaeda3fb', '542e1cb346558194'),
    'base0': ('452c7f8b3726a123', '1dcdce602fcf3dd9', '678778e9d50fe043', '1b52d68fe90a5391'),
    'base1': ('5b55636fe94a4d42', 'e4364746764e1af3', 'a9523551dbfa2667', 'f902b66c0b1bbae1'),
}
SHADER = '5e7ee60c4cc0bc0d'
DEBRIS = {
    'ruin0': ('3eac90406c908690', 'a8c5ca40bad7b7b2', '5b1a014f292371b7', 'f500899607b3d9b7'),
    'ruin1': ('e9393bc39b2e6475', '62bebe7ef0a7fa21', 'bc0d75feae3ff8b7', 'f500899607b3d9b7'),
    'crystal0': ('0d0bcfbabfef9265', '24390278b6b29f61', '07adfefa75ed1c88', '94ea13fa86deeffc'),
    'crystal1': ('781040a0aa872e9e', '7cfa658b6eb152a0', '2c228644fe436773', '28559909bafe6042'),
}


def debris_lighting(path, mesh, skinned, check):
    # Keep the original quantizer and RGB codes in the existing payload.
    # StationDM uses an animated part, while TowerDM is one static mesh.
    asset = json.loads(path.read_text())
    if skinned:
        part, = asset['parts']
        assert part['name'] == mesh.m_Name
    else:
        part = asset
    h = MeshHandler(mesh, version=(2022, 3, 5, 1))
    h.process()
    assert part['position'] == [round(x, 6) for row in h.m_Vertices for x in row]
    assert part['uv'] == [round(x, 6) for row in h.m_UV0 for x in row]
    assert part['index'] == [i for group in h.get_triangles() for tri in group for i in tri]
    colors = np.asarray(h.m_Colors)
    assert colors.shape == (len(h.m_Vertices), 4) and np.allclose(colors[:, 3], 1)
    vector = mesh.m_CompressedMesh.m_FloatColors
    assert vector.m_BitSize == 6
    start, step = vector.m_Start, vector.m_Range / 63
    rgb = colors[:, :3]
    codes = np.rint((rgb - start) / step).astype('u1')
    assert codes.max() <= 63 and np.max(np.abs(start + step * codes - rgb)) < 1e-6
    light = dict(start=start, step=step, rgb=b64encode(codes.tobytes()).decode('ascii'))
    if check:
        assert part['structureLight'] == light, path
    else:
        part['structureLight'] = light
        path.write_text(json.dumps(asset, separators=(',', ':'), allow_nan=False))


def structure_flags(name, positions, triangles):
    # Weld UV seams before picking the floating pieces. Avoid lighting the
    # red tower's two taller prongs or the four fins around the blue base.
    _, groups = np.unique(positions, axis=0, return_inverse=True)
    for a, b, c in triangles:
        for i in (b, c):
            if groups[i] != groups[a]:
                groups[groups == groups[i]] = groups[a]
    flags = np.zeros(len(positions), dtype='u1')
    pieces = np.unique(groups)
    tower = name.startswith('tower')
    if tower:
        assert len(pieces) == {'tower0': 26, 'tower1': 18}[name]
    for i, group in enumerate(pieces):
        part = groups == group
        v = positions[part]
        if tower:
            # Keep rigid islands together across UV seams. Zero is reserved
            # for structures without a fracture track.
            flags[part] = (i + 1) << 1
            core = v[:, 1].min() > 4 and v[:, 1].max() < 4.8
        else:
            core = v[:, 1].min() > 2 and np.abs(v[:, (0, 2)]).max() < 1.1
        if core:
            flags[part] |= 1
    assert (flags & 1).sum() == dict(tower0=731, tower1=485, base0=448, base1=233)[name]
    return flags


def packed_mesh(name, mesh):
    h = MeshHandler(mesh, version=(2022, 3, 5, 1))
    h.process()
    positions = np.asarray(h.m_Vertices)
    faces, = h.get_triangles()
    tri = np.asarray(faces, dtype='<u2')
    count = len(positions)
    assert tri.max() < count and tri.size < 65536
    flags = structure_flags(name, positions, tri)

    # Invert the three original quantizers. Store whole codes, not decimal
    # floats. The GPU needs only a byte per component for the normal.
    ranges = []
    def codes(rows, vector, dtype):
        step = vector.m_Range / ((1 << vector.m_BitSize) - 1)
        ranges.extend((vector.m_Start, step))
        data = np.rint((rows - vector.m_Start) / step).astype(dtype)
        assert np.max(np.abs(vector.m_Start + step * data - rows)) < 1e-6
        return data

    compressed = mesh.m_CompressedMesh
    xyz = codes(positions, compressed.m_Vertices, '<u2')
    uv = codes(np.asarray(h.m_UV0), compressed.m_UV, '<u2')
    colors = np.asarray(h.m_Colors)
    assert np.allclose(colors[:, 3], 1)
    rgb = codes(colors[:, :3], compressed.m_FloatColors, 'u1')
    if h.m_Normals:
        normals = np.asarray(h.m_Normals)
    else:
        # The red Station omits its normals. Match computeVertexNormals
        # with area-weighted face normals, keeping the original UV seams.
        assert name == 'base1'
        a, b, c = positions[tri.T]
        normals = np.zeros_like(positions)
        face = np.cross(b-a, c-a)
        for corner in tri.T:
            np.add.at(normals, corner, face)
        normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-12)
    # Consecutive triangles reuse nearby vertices. Delta indices compress
    # well even with the fast local gzip setting. Normals share long runs
    # along flat faces, so keep each component together on disk.
    delta = np.diff(tri.ravel(), prepend=0).astype('<u2')
    n = np.rint(normals.T * 127).astype('i1')
    version = b'HKS2' if name.startswith('tower') else b'HKS1'
    header = pack('<4sHH6f', version, count, tri.size, *ranges)
    return b''.join((header, xyz.tobytes(), uv.tobytes(), delta.tobytes(),
                     n.tobytes(), np.column_stack((rgb, flags)).tobytes()))


def export_structures(apk=None, check=False):
    models = {**STRUCTURES, **DEBRIS}
    keys = {SHADER}.union(*models.values())
    data = package_records({'0': keys}, apk)
    entries = {}

    def record(label, key):
        raw = data[key]
        entries[label] = dict(key=key, sha256=sha256(raw).hexdigest())
        return raw

    shader, program = shader_program(record('structures/shader', SHADER))
    assert b'in_COLOR0 * vec4(2.0, 2.0, 2.0, 1.0) + vec4(-1.0, -1.0, -1.0, 0.0)' in program
    assert b'u_xlat16_0.xyz + vs_TEXCOORD3.xyz' in program
    for name, (prefab, mesh, material, texture) in models.items():
        path = name + ('.json' if name in DEBRIS else '.bin')
        skinned = name.startswith('crystal')
        ref = 'structures/' + name + '/'
        objects = list(UnityPy.load(record(name+'-rig' if skinned else ref+'prefab', prefab)).objects)
        model, = UnityPy.load(record(path, mesh)).objects
        mat, = UnityPy.load(record(ref+'material', material)).objects
        tex, = UnityPy.load(record(ref+'albedo', texture)).objects
        kinds = ('SkinnedMeshRenderer',) * 2 if skinned else ('MeshFilter', 'MeshRenderer')
        for kind, obj in zip(kinds, (model, mat)):
            component, = [o for o in objects if o.type.name == kind]
            assert pack('<q', obj.path_id) in component.get_raw_data()
        material = mat.read(check_read=False)
        props = material.m_SavedProperties
        assert material.m_Shader.path_id == shader
        assert dict(props.m_TexEnvs)['_AlbedoMap'].m_Texture.path_id == tex.path_id
        assert dict(props.m_Floats)['_Power'] == 1
        color = dict(props.m_Colors)['_Color']
        assert (color.r, color.g, color.b, color.a) == (1, 1, 1, 1)
        if name in DEBRIS:
            debris_lighting(out/path, model.read(), skinned, check)
            continue
        packed = packed_mesh(name, model.read())
        if check:
            assert (out/path).read_bytes() == packed, path
        else:
            (out/path).write_bytes(packed)
    if check:
        manifest = json.loads((out/'sources.json').read_text())
        for label, entry in entries.items():
            assert manifest[label] == entry, label
    else:
        sources.update(entries)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_structures(args.apk, args.check)
    if not args.check:
        manifest = json.loads((out/'sources.json').read_text())
        for name in STRUCTURES:
            manifest.pop(name+'.json', None)
        manifest.update(sources)
        (out/'sources.json').write_text(json.dumps(manifest, indent=2)+'\n')
