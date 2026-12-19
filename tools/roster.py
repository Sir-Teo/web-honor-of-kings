"""Audit hero model candidates in the APK catalog and check the exported roster."""
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from export import UnityPy, decode, heroes, out, prefabs, rig, root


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
    meshes = {}
    with Path('.work/index').open() as catalog:
        for kind, name, path, ident, *_ in map(json.loads, catalog):
            if kind == 43:
                assert int(ident) not in meshes, (path, ident)
                meshes[int(ident)] = name
                files[path].add(int(ident))
            elif kind == 74:
                clips.add(path)
            elif kind == 1 and name.lower().startswith('bip'):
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


if __name__ == '__main__':
    audit()
