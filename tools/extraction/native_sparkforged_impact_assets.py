"""Decode the exact retained impact prefab graph. No import-time work."""


def read_assets():
    from pathlib import Path
    import hashlib
    import json
    import UnityPy
    from inventory_unity_volume import enable_volume_variant, load_packaged_type_trees, attach_packaged_type_trees
    from export_native_heroes import browser_safe
    root = Path(__file__).resolve().parents[2]
    volume = root.parent / 'hok-reference/volume-0'
    proof_path = root / 'public/reference/native-equipment/sparkforged-visual.json'
    raw_proof = proof_path.read_bytes()
    sha = lambda raw: hashlib.sha256(raw).hexdigest()
    assert sha(raw_proof) == '9a954766449f3e8af608c8c64cf4736bf6d721e06cee83aff89dab6d91900f14'
    visual = json.loads(raw_proof)
    enable_volume_variant()
    type_tree_path = volume / '7e9a5d098c1ae3fa.bin'
    trees = load_packaged_type_trees(type_tree_path)
    prefabs = []
    for prefab in visual['assets']['prefabs']:
        if prefab['join']['kind'] != 'impact':
            continue
        key = prefab['join']['fileKey']
        path = volume / (key + '.bin')
        raw = path.read_bytes()
        assert sha(raw) == visual['assets']['sourceFiles'][key]['sha256']
        environment = UnityPy.load(str(path))
        attach_packaged_type_trees(environment, trees)
        asset = next(iter(environment.files.values()))
        objects = []
        for obj in asset.objects.values():
            if obj.type.name in ['ParticleSystem', 'ParticleSystemRenderer', 'GameObject', 'Transform', 'MonoBehaviour', 'Mesh', 'MeshFilter']:
                objects.append(dict(identity=key + ':' + str(obj.path_id), type=obj.type.name,
                                    byteStart=obj.byte_start, byteSize=obj.byte_size,
                                    sha256=sha(obj.get_raw_data()), data=obj.read_typetree()))
        prefabs.append(dict(join=prefab['join'], source=dict(path=str(path), sha256=sha(raw)), objects=objects))
    assert [p['join']['suffix'] for p in prefabs] == ['_LOD3', '_LOD4']
    return browser_safe(dict(proof=dict(path=str(proof_path.relative_to(root)), sha256=sha(raw_proof)), prefabs=prefabs,
                             typeTreeCarrier=dict(path=str(type_tree_path), sha256=sha(type_tree_path.read_bytes())),
                             materials=visual['assets']['materials'], textures=visual['assets']['textures'],
                             sourceFiles=visual['assets']['sourceFiles'], program=visual['assets']['program']))
