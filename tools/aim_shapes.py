"""Project the APK targeting meshes onto their local planes for the HUD."""
from struct import pack
import numpy as np
from UnityPy.export.Texture2DConverter import astc
from PIL import Image
from effect_mesh import effect_geometry
from export import UnityPy, json, out, source, sources
from level_up import gradient_keys
from target_rings import indicator_material


def project(mesh, atlas, size, center, scale, sector, degrees=180, *, clamp=False):
    # Supersample the edges. The cone's +Y faces right in aim.js.
    w, h = size
    positions = np.array(mesh['position']).reshape(-1, 3)
    xy = positions[:, [1, 0]] if sector else positions[:, :2]*[1, -1]
    if degrees != 180:
        # Widen the APK half-disc for Lu Bu while retaining its UV islands,
        # radial falloff and corner artwork. The sector faces positive X.
        r = np.linalg.norm(xy, axis=1)
        angle = np.arctan2(xy[:, 1], xy[:, 0])*degrees/180
        xy = r[:, None]*np.stack([np.cos(angle), np.sin(angle)], axis=1)
    coords = (xy*scale + center)*2
    tw, th = atlas.size
    uv = np.array(mesh['uv']).reshape(-1, 2)*[tw, -th] + [-.5, th-.5]
    alpha = np.array(mesh['rgba'])[3::4] if sector else np.ones(len(coords))
    tex = np.asarray(atlas)/255.
    pixels = np.zeros((h*2, w*2, 4))
    for tri in np.array(mesh['index']).reshape(-1, 3):
        a, b, c = coords[tri]
        left, top = np.maximum(0, np.floor(coords[tri].min(axis=0))).astype(int)
        right, bottom = np.minimum([w*2, h*2], np.ceil(coords[tri].max(axis=0))).astype(int)
        matrix = np.stack([b-a, c-a], axis=1)
        if abs(np.linalg.det(matrix)) < 1e-8:
            continue
        y, x = np.mgrid[top:bottom, left:right]
        # Offset half-pixel ties slightly so shared diagonals are sampled once.
        u, v = np.linalg.inv(matrix) @ np.stack([x.ravel()+.50001-a[0], y.ravel()+.5-a[1]])
        weights = np.stack([1-u-v, u, v])
        inside = np.all(weights >= 0, axis=0)
        if not inside.any():
            continue
        weights = weights[:, inside]
        x, y = x.ravel()[inside], y.ravel()[inside]
        s, t = uv[tri].T @ weights
        i, j = np.floor([s, t]).astype(int)
        ds, dt = (s-i)[:, None], (t-j)[:, None]

        def line(row):
            if clamp:
                r = np.clip(row, 0, th-1)
                return tex[r, np.clip(i, 0, tw-1)]*(1-ds) + tex[r, np.clip(i+1, 0, tw-1)]*ds
            return tex[row%th, i%tw]*(1-ds) + tex[row%th, (i+1)%tw]*ds

        color = line(j)*(1-dt) + line(j+1)*dt
        opacity = color[:, 3:] * ((alpha[tri] @ weights)[:, None])
        color[:, 3] = 1
        pixels[y, x] = color*opacity + pixels[y, x]*(1-opacity)
    pixels = pixels.reshape(h, 2, w, 2, 4).mean(axis=(1, 3))
    pixels[:, :, :3] /= np.maximum(pixels[:, :, 3:], 1e-8)
    return Image.fromarray(np.rint(pixels*255).astype('uint8'))


def export_aim_shapes(out=out, source=source, sources=sources):
    def read(name, key):
        return list(UnityPy.load(source('aim-shapes/'+name, key)).objects)

    def single(objects, kind):
        result, = (o for o in objects if o.type.name == kind)
        return result

    material = single(read('yuan_van_02', '65fa9672173f848b'), 'Material')
    texture = single(read('YH_B2_02', '8ecd24311cb013e1'), 'Texture2D')
    mix = indicator_material(material, texture)
    t = texture.read()
    assert t.m_Name == 'YH_B2_02' and (t.m_Width, t.m_Height, t.m_TextureFormat) == (256, 256, 50)
    assert material.read().m_Name == 'yuan_van_02'
    # Visual match. This sheet aligns the rim, corner, center and pointer
    # islands on all four meshes, including both Circle mobile tiers.
    raw = source('aim-shapes/atlas', 'ccb1491e9eda777b')
    assert len(raw) == t.m_StreamData.size == 29584
    sheet = astc(raw, 256, 256, (6, 6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    sources['aim-shapes/atlas'].update(match='visual', texture=t.m_Name)
    shapes = {}
    for shape, model, mesh_key, prefabs in [
        ('zone', 'YH_B2_01', '2f80a9d71dcef760', [('Circle_01A_LOD3', '2a77426b38c9d274'),
                                                ('Circle_01A_LOD4', '99c250c6abbb5418')]),
        ('sector90', 'JD_B2_90B', '986ed22fcaba768e', [('Sector_90A', '3cf92932ae3603fe')]),
        ('sector120', 'JD_B2_120', 'e153793193a64d32', [('Sector_120A', 'b9f598764b843da5')]),
        ('sector180', 'JD_B2_180', '027765b950bc7921', [('Sector_180', 'ad68d565df6bb775')]),
    ]:
        geometry = single(read(model, mesh_key), 'Mesh')
        sector = shape != 'zone'
        mesh, _ = effect_geometry(geometry.read(), vertex_alpha=sector)
        assert mesh['name'] == model
        for name, key in prefabs:
            objects = read(name, key)
            assert name in [o.read().m_Name for o in objects if o.type.name == 'GameObject']
            renderer = single(objects, 'ParticleSystemRenderer').get_raw_data()
            assert all(pack('<q', o.path_id) in renderer for o in (geometry, material))
            particle = single(objects, 'ParticleSystem').read()
            init = particle.InitialModule
            assert init.maxNumParticles == 1 and init.startLifetime.scalar == 100000
            assert init.startSpeed.scalar == init.startRotation.scalar == particle.startDelay.scalar == 0
            assert not particle.SizeModule.enabled
            assert all(getattr(init.startColor.maxColor, c) == 1 for c in 'rgba')
            if particle.ColorModule.enabled:
                gradient = gradient_keys(particle)
                assert all(min(row[1:]) == max(row[1:]) == 1 for rows in gradient.values() for row in rows)
            assert round(init.startSize.scalar, 3) == (10 if sector else 8.07)
        # The emitter sizes bring each outer edge to ten ground units.
        size, center, density = ((288, 544), (16, 272), 25.6) if sector else ((512, 512), (256, 256), 24.8)
        image = project(mesh, sheet, size, center, density*init.startSize.scalar, sector)
        file = 'aim-'+shape+'.png'
        image.save(out/file, optimize=True)
        sources[file] = dict(atlas='aim-shapes/atlas', mesh=model, prefabs=[n for n, _ in prefabs])
        shapes[shape] = dict(origin=center, radius=round(10*density))
        if shape == 'sector180':
            from skill_actions import lu_bu
            degrees = lu_bu()['slash']['degrees']
            assert degrees == 200
            pivot = (64, 272)
            projection = project(mesh, sheet, (336, 544), pivot, density*init.startSize.scalar, True, degrees)
            projection.save(out/'aim-sector200.png', optimize=True)
            sources['aim-sector200.png'] = dict(sources[file], degrees=degrees)
            shapes['sector200'] = dict(origin=pivot, radius=round(10*density))
    (out/'aim-style.js').write_text('export const aimStyle='+json.dumps(dict(mix=mix, shapes=shapes),
                                                                         separators=(',', ':'))+'\n')


def check_aim_shapes(apk):
    """Rebuild just the targeting sprites and compare decoded pixels and source links."""
    from hashlib import sha256
    from pathlib import Path
    from tempfile import TemporaryDirectory
    from skill_actions import Action, apk_actions

    manifest = json.loads((out/'sources.json').read_text())
    inputs = {k: v for k, v in manifest.items() if k.startswith('aim-shapes/')}
    checked = {}

    def read(name, key):
        data = bytes(Action.archive[key])
        checked[name] = dict(key=key, sha256=sha256(data).hexdigest())
        return data

    previous = Action.archive
    try:
        Action.archive = apk_actions(apk, {v['key'] for v in inputs.values()})
        with TemporaryDirectory() as directory:
            folder = Path(directory)
            export_aim_shapes(folder, read, checked)
            assert inputs.keys() <= checked.keys()
            for key, value in checked.items():
                assert manifest[key] == value, f'Stale source record for {key}'
            for path in folder.iterdir():
                expected = out/path.name
                if path.suffix == '.png':
                    with Image.open(path) as a, Image.open(expected) as b:
                        assert a.size == b.size and a.mode == b.mode and a.tobytes() == b.tobytes(), expected
                else:
                    assert path.read_bytes() == expected.read_bytes(), expected
    finally:
        Action.archive = previous


if __name__ == '__main__':
    from argparse import ArgumentParser
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--apk', required=True)
    parser.add_argument('--check', action='store_true', required=True)
    check_aim_shapes(parser.parse_args().apk)
    print('Verified the targeting circle, four sectors and their projection settings')
