"""Pack the four intact PVP_16 structures and check their baked color shader."""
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


def core_mask(name, positions, triangles):
    # Weld UV seams before picking the floating pieces. Avoid lighting the
    # red tower's two taller prongs or the four fins around the blue base.
    _, groups = np.unique(positions, axis=0, return_inverse=True)
    for a, b, c in triangles:
        for i in (b, c):
            if groups[i] != groups[a]:
                groups[groups == groups[i]] = groups[a]
    mask = np.zeros(len(positions), dtype=bool)
    for group in np.unique(groups):
        part = groups == group
        v = positions[part]
        if name.startswith('tower'):
            core = v[:, 1].min() > 4 and v[:, 1].max() < 4.8
        else:
            core = v[:, 1].min() > 2 and np.abs(v[:, (0, 2)]).max() < 1.1
        if core:
            mask[part] = True
    assert mask.sum() == dict(tower0=731, tower1=485, base0=448, base1=233)[name]
    return mask


def packed_mesh(name, mesh):
    h = MeshHandler(mesh, version=(2022, 3, 5, 1))
    h.process()
    positions = np.asarray(h.m_Vertices)
    faces, = h.get_triangles()
    tri = np.asarray(faces, dtype='<u2')
    count = len(positions)
    assert tri.max() < count and tri.size < 65536
    mask = core_mask(name, positions, tri)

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
    header = pack('<4sHH6f', b'HKS1', count, tri.size, *ranges)
    return b''.join((header, xyz.tobytes(), uv.tobytes(), delta.tobytes(),
                     n.tobytes(), np.column_stack((rgb, mask)).tobytes()))


def export_structures(apk=None, check=False):
    keys = {SHADER}.union(*STRUCTURES.values())
    data = package_records({'0': keys}, apk)
    entries = {}

    def record(label, key):
        raw = data[key]
        entries[label] = dict(key=key, sha256=sha256(raw).hexdigest())
        return raw

    shader, program = shader_program(record('structures/shader', SHADER))
    assert b'in_COLOR0 * vec4(2.0, 2.0, 2.0, 1.0) + vec4(-1.0, -1.0, -1.0, 0.0)' in program
    assert b'u_xlat16_0.xyz + vs_TEXCOORD3.xyz' in program
    for name, (prefab, mesh, material, texture) in STRUCTURES.items():
        path = name + '.bin'
        ref = 'structures/' + name + '/'
        objects = list(UnityPy.load(record(ref+'prefab', prefab)).objects)
        model, = UnityPy.load(record(path, mesh)).objects
        mat, = UnityPy.load(record(ref+'material', material)).objects
        tex, = UnityPy.load(record(ref+'albedo', texture)).objects
        for kind, obj in [('MeshFilter', model), ('MeshRenderer', mat)]:
            component, = [o for o in objects if o.type.name == kind]
            assert pack('<q', obj.path_id) in component.get_raw_data()
        material = mat.read(check_read=False)
        props = material.m_SavedProperties
        assert material.m_Shader.path_id == shader
        assert dict(props.m_TexEnvs)['_AlbedoMap'].m_Texture.path_id == tex.path_id
        assert dict(props.m_Floats)['_Power'] == 1
        color = dict(props.m_Colors)['_Color']
        assert (color.r, color.g, color.b, color.a) == (1, 1, 1, 1)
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
