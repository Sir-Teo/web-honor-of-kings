"""Audit hero model candidates in the APK catalog and check the exported roster."""
import json
import re
from collections import defaultdict
from pathlib import Path

from export import UnityPy, decode, heroes, out, prefabs, rig, root


def audit():
    files = defaultdict(set)
    clips = set()
    with Path('.work/index').open() as catalog:
        for kind, _, path, ident, *_ in map(json.loads, catalog):
            if kind == 43:
                files[path].add(int(ident))
            elif kind == 74:
                clips.add(path)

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


if __name__ == '__main__':
    audit()
