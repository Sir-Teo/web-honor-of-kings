"""Audit hero model candidates in the APK catalog and check the exported roster."""
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from struct import unpack_from
from zipfile import ZipFile

from catalog import metadata
from export import UnityPy, decode, heroes, out, prefabs, rig, root


def audit_scenes(apk):
    """Check Unity objects stored directly in the APK outside the package databases."""
    totals = Counter()
    with ZipFile(apk) as archive:
        for path in archive.namelist():
            if not path.startswith('assets/bin/Data/') or '/Package/' in path:
                continue
            data = archive.read(path)
            if data[8:12] != b'\0\0\0\x16':
                continue
            rows = list(metadata(data))
            totals.update(t for t, *_ in rows)
            names = {int(i): name for t, name, i, *_ in rows if t == 1}
            for kind, _, ident, start, size in rows:
                if kind not in (111, 137):
                    continue
                owner = names[unpack_from('<q', data, start+4)[0]]
                if kind == 111:  # Legacy Animation in 12.1.1.10
                    default = unpack_from('<iq', data, start+16)
                    count = unpack_from('<I', data, start+28)[0]
                    assert size == 45 + 12*count, (path, ident)
                    clips = [unpack_from('<iq', data, start+32+12*i) for i in range(count)]
                    detail = f'default {default}, {sum(map(any,clips))}/{count} clips linked'
                else:  # Scene renderers in this build have one material.
                    file_id, mesh, bones = unpack_from('<iqI', data, start+188)
                    assert size == 248 + 12*bones, (path, ident)
                    detail = f'{bones} bones, mesh {(file_id,mesh)}'
                print(f'{path}  {owner}  {detail}')
    print(f'Outside packages: {totals[43]} meshes, {totals[74]} clips, '
          f'{totals[137]} skinned renderers, {totals[111]} animation components')


def audit_renderers(paths, bipeds, meshes, skinned):
    """Find body references even when no object or bone has a familiar name."""
    links = defaultdict(set)
    prefabs_with_skin = set()
    total = empty = 0
    for path in sorted(paths):
        blob = (root.parent/path).read_bytes()
        for kind, _, ident, start, size in metadata(blob):
            if kind != 137:  # SkinnedMeshRenderer
                continue
            total += 1
            prefabs_with_skin.add(path)
            # Material lists differ by one 12-byte pointer. Four renderers
            # have an extra float after the bones. Empty rigs also count.
            matches = []
            for offset in (192, 204):
                key, count = unpack_from('<qI', blob, start+offset)
                if size-offset-count*12 in (56, 60) and (not key or key in meshes):
                    matches.append(key)
            assert len(matches) == 1, (path, ident, matches)
            key, = matches
            if key:
                links[key].add(path)
            else:
                empty += 1
    print(f'{total} renderers in {len(prefabs_with_skin)} prefabs, {empty} null pointers, '
          f'{len(links)} distinct linked meshes')
    other = sorted((meshes[key], key) for key, refs in links.items() if not refs & bipeds)
    print(f'{len(other)} meshes referenced only outside Bip prefabs')
    for name, key in other:
        print(f'  {name}  {", ".join(sorted(links[key]))}')
    unlinked = sorted((bones, path, meshes[key]) for (path, key), bones in skinned.items()
                      if key not in links)
    print(f'{len(unlinked)} meshes with bind poses but no direct renderer link')
    for bones, path, name in reversed(unlinked):
        print(f'  {name}  {path}  ({bones} bind poses)')


def audit_bipeds(paths, meshes):
    """Look for hero skeletons independently of the body filename convention."""
    playable = {'0/'+prefabs[hero] for hero in heroes}
    assert not playable - paths, playable - paths
    assigned = {'0/'+key for key in prefabs.values()}
    groups = Counter()
    for path in sorted(paths - assigned):
        nodes, skins = rig((root.parent/path).read_bytes())
        roots = [n['name'] for n in nodes.values() if n['parent'] == '0']
        # A reference of zero is common on effect parts and dummy rigs.
        # Only a nonzero renderer pointer can identify an actual body.
        names = [meshes[key] for key in skins if key]
        if not names:
            groups['no mesh'] += 1
            print(f'No linked body {path}  {", ".join(roots)}')
        elif all(n.startswith(('PVPMonster_', 'Mst_', 'JinBi_')) for n in names):
            groups['field units'] += 1
        elif all(n[:3].isdigit() and int(n[:3]) in heroes for n in names):
            groups['known hero variants'] += 1
        else:
            groups['inspect'] += 1
            print(f'Inspect skeleton {path}  {", ".join(roots)}  {", ".join(names)}')
    print(f'{len(paths)} Bip prefabs, {len(paths & assigned)} in rig assignments, ' +
          ', '.join(f'{n} {group}' for group, n in sorted(groups.items())))


def audit():
    files = defaultdict(set)
    clips = set()
    bipeds = set()
    objects = set()
    meshes = {}
    with Path('.work/index').open() as catalog:
        for kind, name, path, ident, *_ in map(json.loads, catalog):
            if kind == 43:
                assert int(ident) not in meshes, (path, ident)
                meshes[int(ident)] = name
                files[path].add(int(ident))
            elif kind == 74:
                clips.add(path)
            elif kind == 1:
                objects.add(path)
                if name.lower().startswith('bip'):
                    bipeds.add(path)

    # A numeric name may belong to an effect or prop. Keep candidates
    # separate from the explicitly matched body meshes in the exporter.
    candidates = defaultdict(list)
    skinned = {}
    for path, expected in files.items():
        found = set()
        for obj in UnityPy.load((root.parent/path).read_bytes()).objects:
            if obj.type.name != 'Mesh':
                continue
            found.add(obj.path_id)
            mesh = obj.read()
            bones = len(mesh.m_BindPose)
            if bones:
                skinned[path, obj.path_id] = bones
            match = re.match(r'^(\d{3})\d{1,2}_', mesh.m_Name)
            if match:
                candidates[int(match[1])].append((path, mesh.m_Name, bones))
        assert found == expected, (path, found ^ expected)

    print(f'{sum(map(len,files.values()))} meshes, {len(skinned)} with bind poses')
    actions = json.loads(Path('tools/clips.json').read_text())
    for hero, (portrait, diffuse, model) in sorted(heroes.items()):
        for key in (portrait, diffuse, prefabs[hero]):
            assert (root/key).is_file(), (hero, key)
        assert any(path == '0/'+model and bones for path, _, bones in candidates[hero]), hero
        nodes, skins = rig((root/prefabs[hero]).read_bytes())
        body = {key:bones for (path,key),bones in skinned.items() if path == '0/'+model}
        for key, bones in body.items():
            assert len(skins[key]) == bones and all(node in nodes for node in skins[key]), hero
        tracks = actions[str(hero)]
        for name in ('Idle', 'Run', 'Atk1', 'Atk2', 'Stun', 'Dead'):
            assert '0/'+tracks[name] in clips, (hero, name)
            decoded = decode((root/tracks[name]).read_bytes(),nodes)
            assert decoded == json.loads((out/f'{hero}-{name.lower()}.json').read_text()), (hero,name)
    print(f'{len(heroes)} hero rigs with matching body meshes and six verified animations each')
    for hero in sorted(candidates.keys() - heroes.keys()):
        for path, name, bones in candidates[hero]:
            print(f'Inspect {path}  {name}  ({bones} bind poses)')
    audit_bipeds(bipeds, meshes)
    audit_renderers(objects, bipeds, meshes, skinned)
    apk = Path('HonorOfKings-12.1.1.10-EN.apk')
    if apk.is_file():
        audit_scenes(apk)
    else:
        print(f'Skipping built-in scenes, missing {apk}')


if __name__ == '__main__':
    audit()
