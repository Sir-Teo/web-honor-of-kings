"""Exact retained scene healing areas, combine90015 and HealInstant graph.
Configuration/asset evidence only; no native trigger cadence is inferred here.
"""
from pathlib import Path
import ast
import hashlib
import json
import math
import struct
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0, str(ROOT / 'tools/extraction'))
from decode_age_actions import header

sha = lambda b: hashlib.sha256(b).hexdigest()
def binding(path):
    return dict(path=str(path), sha256=sha(path.read_bytes()))
def functions(path, selected, namespace):
    text = path.read_text()
    nodes = [n for n in ast.walk(ast.parse(text)) if isinstance(n, ast.FunctionDef) and n.name in selected]
    assert {n.name for n in nodes} == set(selected)
    for node in nodes:
        exec(ast.get_source_segment(text, node), namespace)

if __name__ == '__main__':
    codec = ROOT / 'tools/extraction/build_native_skill_damage_profile.py'
    decoder = ROOT / 'tools/extraction/build_native_recovery_source.py'
    spatial_decoder = ROOT / 'tools/extraction/summarize_scene_config.py'
    namespace = globals()
    functions(codec, ['key', 'value'], namespace)
    functions(decoder, ['program'], namespace)
    functions(spatial_decoder, ['identity', 'multiply'], namespace)
    scene_path = REF / 'recovered/native-scene-config.json'
    scene_bytes = scene_path.read_bytes()
    scenes = json.loads(scene_bytes)['scenes']
    config_path = ROOT / 'public/reference/native-scene/config.json'
    config = json.loads(config_path.read_bytes())
    expected = {config['source']['sceneFileKey']: config['source']['sceneSha256'],
        config['source']['secondarySceneFileKey']: config['source']['secondarySceneSha256']}
    selected = []
    used_sources = {}
    for scene in scenes:
        scene_key = scene['rootSourceKey']
        raw = (REF / 'volume-0' / (scene_key + '.bin')).read_bytes()
        assert sha(raw) == expected[scene_key] == scene['sourceFiles'][scene_key]['sha256']
        gos = {e['path_id']: e for e in scene['gameObjects']}
        ts = {e['path_id']: e for e in scene['transforms']}
        bygo = {e['data']['m_GameObject']['m_PathID']: e for e in scene['transforms']}
        ms = {e['path_id']: e for e in scene['monoBehaviours']}
        cache = {}
        functions(spatial_decoder, ['world', 'spatial'], namespace)
        areas = []
        for entry in scene['monoBehaviours']:
            d = entry['data']
            actions = d.get('TriggerActions', [])
            if entry['scriptName'] != 'AreaEventTrigger' or not any(a['TriggerType'] == 2 and a['UpdateUniqueId'] == 90015 for a in actions):
                continue
            assert len(actions) == 1
            assert [d[k] for k in ['m_Enabled', 'Radius', 'Capacity', 'UpdateInterval', 'bSimpleUpdate', 'IgnoreDeathActor']] == [1, 6000, 10, 250, 1, 1]
            assert d['TargetActorTypes'] == [0, 1] and d['TargetActorCamps'] in [[1], [2]]
            a = actions[0]
            assert [a[k] for k in ['EnterUniqueId', 'LeaveUniqueId', 'bEnable', 'bStopWhenLeaving', 'bSrc', 'bAtker', 'bTakeOnSrc', 'bTakeOnAtker', 'bTakeOnOthers']] == [0, 0, 1, 0, 1, 0, 1, 0, 0]
            position = spatial(d['m_GameObject']['m_PathID'])
            ancestry = []
            transform_id = position['transformPathID']
            while transform_id != '0':
                transform = ts[transform_id]
                ancestry.append(transform)
                transform_id = transform['data']['m_Father']['m_PathID']
            source_id = d['sourceActor']['m_PathID']
            source_go = source_id if source_id in gos else ts[source_id]['data']['m_GameObject']['m_PathID'] if source_id in ts else ms[source_id]['data']['m_GameObject']['m_PathID']
            matches = [m for m in scene['monoBehaviours'] if m['scriptName'] == 'ActorConfig' and m['data']['m_GameObject']['m_PathID'] == source_go]
            assert len(matches) == 1
            source_actor = matches[0]
            used = [entry, gos[d['m_GameObject']['m_PathID']], source_actor, *ancestry]
            for record in used:
                source_key = record['file_key']
                source = REF / 'volume-0' / (source_key + '.bin')
                if source_key not in used_sources:
                    assert sha(source.read_bytes()) == scene['sourceFiles'][source_key]['sha256']
                    used_sources[source_key] = dict(key=source_key, sha256=scene['sourceFiles'][source_key]['sha256'])
            areas.append(dict(component=entry, spatial=position, transformAncestry=ancestry, sourceActor=source_actor))
        assert len(areas) == 2 and sorted(a['component']['data']['TargetActorCamps'][0] for a in areas) == [1, 2]
        selected.append(dict(sceneKey=scene_key, areas=areas))
    rows_path = REF / 'recovered/boot-effect-rows.json'
    table = json.loads(rows_path.read_bytes())['ResSkillCombineCfgInfo']
    raw_table = (REF / 'volume-0' / (table['sourceKey'] + '.bin')).read_bytes()
    assert sha(raw_table) == table['sourceSha256']
    index, row = next((i, r) for i, r in enumerate(table['rows']) if r['iCfgID'] == 90015)
    raw_row = raw_table[152 + index * 1048:152 + (index + 1) * 1048]
    schema_paths = [REF / 'android-runtime/age-native-schemas/schemas.json', REF / 'android-runtime/age-damage-schemas/schemas.json']
    schemas = {}
    for path in schema_paths:
        schemas.update({c['eventTypeHash']: c for c in json.loads(path.read_bytes())['classes']})
    names_path = REF / 'recovered/native-class-name-index/names.json'
    names = {c['hash']: c['name'] for c in json.loads(names_path.read_bytes())['classes']}
    programs = {}
    used_schemas = {}
    program_key = program(row['strIdPrefab']['text'])
    action = programs[program_key]
    assert program_key == 'f987a2b8cb8fdccf' and action['declaredMs'] == 5000
    assert [(action['tracks'][i]['eventClass'], action['tracks'][i]['events'][0]['properties'][0]['value']) for i in [0, 2, 19]] == [('AGE::SkillFuncInstant', 3), ('AGE::SkillFuncInstant', 58), ('AGE::SkillFuncInstant', 77)]
    actor_path = '/RawAssets/Shared/Prefab_Characters/Prefab_Organ/Spring/Spring_Actorinfo.actorinfo'
    actor_key = key(actor_path)
    actor_bytes = (REF / 'volume-0' / (actor_key + '.bin')).read_bytes()
    actor = ET.fromstring(actor_bytes)
    assert actor_key == '75f8e0d707e9fded' and actor.findtext('ActorName') == '泉水'
    proof = dict(schemaVersion=1, authority='Retained original scene/type-tree ledger, exact source file identities and resource path hash joins; configuration only.',
        generator=binding(Path(__file__)), decoderInputs=[binding(p) for p in [codec, decoder, spatial_decoder]],
        inputLedgers=[binding(p) for p in [scene_path, rows_path, names_path, *schema_paths]],
        dependencies=[dict(path=str(config_path.relative_to(ROOT)), sha256=sha(config_path.read_bytes()))],
        sceneSources=list(used_sources.values()), scenes=selected,
        combine=dict(tableKey=table['sourceKey'], tableSha256=sha(raw_table), rowIndex=index, rowSha256=sha(raw_row), rowHex=raw_row.hex(), row=row),
        program=action, actorInfo=dict(logicalPath=actor_path, key=actor_key, sha256=sha(actor_bytes), xml=actor_bytes.decode('utf-8-sig')),
        findings=['Both scene variants configure two enabled living Hero/Monster camp-specific healing areas: radius6000, capacity10, UpdateInterval250, simpleUpdate1.',
            'Their sole enabled type2 update action names combine90015; enter/leave IDs are0. SourceActor and transform ancestry are retained separately.',
            '90015 resolves to exact HealInstant5000, with one-shot type3/58 events at0. Later conditional skin/config tracks and type77 are retained, not promoted to selected ordinary consumers.'],
        limits=['Configured250 does not by itself establish actual first-visit/overshoot/zero timing or native scheduler phase.',
            'Area shape/candidate order, capacity policy, camp/type/native activation and mutable runtime overrides require their own consumers.',
            'XML/AGE/table/static scene evidence is not an active native fountain observation; no Game behavior is changed by this generator.'])
    out = ROOT / 'public/reference/native-combat/fountain-source.json'
    out.write_text(json.dumps(proof, indent=2) + '\n')
    print(sha(out.read_bytes()))
