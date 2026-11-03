#!/usr/bin/env python3
"""Retained Sparkforged rows/programs; preserve unresolved reflected fields.

Offline only. No device, process-memory reads or target function calls.
"""
from pathlib import Path
import ast
import hashlib
import json
import math
import struct

from decode_age_actions import header, namehash

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT.parent / 'hok-reference'
sha = lambda data: hashlib.sha256(data).hexdigest()
parser = ROOT / 'tools/extraction/build_native_skill_damage_profile.py'
for name in ['key', 'value']:
    node = next(node for node in ast.parse(parser.read_text()).body
                if isinstance(node, ast.FunctionDef) and node.name == name)
    exec(compile(ast.Module(body=[node], type_ignores=[]), str(parser), 'exec'), globals())

catalog_path = ROOT / 'public/reference/native-equipment/profile.json'
catalog = json.loads(catalog_path.read_bytes())
item = next(row for row in catalog['rows'] if row['id'] == 1135)
effects = [entry['value'] for entry in item['effects']['nonzeroElements'] if entry['value']['dwID']]
assert [(entry['dwID'], entry['wUniquePassiveGroup']) for entry in effects] == [(911350, 1135), (911359, 11359)]
group_owners = [(row['id'], entry['value']['dwID'], entry['value']['wUniquePassiveGroup'])
                for row in catalog['rows'] if row['matchesDefaultCategoryListAdmission']
                for entry in row['effects']['nonzeroElements'] if entry['value']['wUniquePassiveGroup'] in [1135, 11359]]
assert group_owners == [(1135, 911350, 1135), (1135, 911359, 11359)]
source = REF / 'volume-0/d87f9dff4a929959.bin'
table = source.read_bytes()
decoded_path = REF / 'recovered/boot-effect-rows.json'
decoded = json.loads(decoded_path.read_bytes())['ResSkillCombineCfgInfo']
assert sha(table) == decoded['sourceSha256'] == '7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'

names_path = REF / 'recovered/native-class-name-index/names.json'
names = json.loads(names_path.read_bytes())
registry_path = REF / 'android-runtime/age-native-class-registry-map.bin'
registry = registry_path.read_bytes()
assert sha(registry) == names['registrySha256']
registered = {(type_hash, pointer & 0xffffffffffffff) for type_hash, _, pointer in struct.iter_unpack('<IIQ', registry)}
classes = {int(entry['hash'], 16): entry for entry in names['classes']}
schema_paths = [REF / 'android-runtime' / folder / 'schemas.json'
                for folder in ['age-native-schemas', 'age-damage-schemas']]
schemas = {}
for path in schema_paths:
    for schema in json.loads(path.read_bytes())['classes']:
        schemas[int(schema['eventTypeHash'], 16)] = schema

rows, programs, bindings = [], {}, {}
for index, row in enumerate(decoded['rows']):
    if not 911350 <= row['iCfgID'] <= 911359:
        continue
    offset = 152 + index * 1048
    raw = table[offset:offset + 1048]
    assert len(raw) == 1048 and struct.unpack_from('<i', raw)[0] == row['iCfgID']
    functions = []
    for slot, function in enumerate(row['astSkillFuncInfo_bytes']['elements']):
        if function['nSkillFuncType'] == -1:
            continue
        functions.append(dict(index=slot, type=function['nSkillFuncType'], frequency=function['dwSkillFuncFreq'],
                              parameters=[entry['iParam'] for entry in function['astSkillFuncParam_bytes']['elements']],
                              growth=[entry['iParam'] for entry in function['astSkillFuncGroup_bytes']['elements']],
                              extra=[entry['iParam'] for entry in function['astSkillFuncExtraParam_bytes']['elements']]))
    # These ten rows have at most one selected function. Bind the decoded
    # parameters to original row bytes, including their independent growth.
    assert len(functions) <= 1
    if functions:
        function = functions[0]
        assert function['index'] == 0 and struct.unpack_from('<h', raw, 0xb8)[0] == function['type']
        for field, start, count in [('parameters', 0xc0, 19), ('growth', 0x10c, 19), ('extra', 0x158, 4)]:
            assert list(struct.unpack_from('<' + str(count) + 'i', raw, start)) == function[field]
    logical = row['strIdPrefab']['text']
    program_key = key('/RawAssets/Shared/' + logical + '.bytes')
    rows.append(dict(combineId=row['iCfgID'], sourceRow=index, byteOffset=offset, rowBytesHex=raw.hex(), rowSha256=sha(raw),
                     prefab=logical, programKey=program_key, functions=functions,
                     fields={field: row[field] for field in ['bAgeImmeExcute', 'bAgeImmeStop', 'bOverlayRule', 'iOverlayMax',
                             'iDuration', 'bGrowthType', 'bDynamicUpdateRule', 'bEffectType', 'bClearRule', 'iGrowthLevelMax']}))
    if program_key in programs:
        continue
    program = (REF / 'volume-0' / (program_key + '.bin')).read_bytes()
    parsed = header(program)
    assert parsed['complete']
    tracks = []
    for track in parsed['tracks']:
        event_hash = int(track['typeHash'], 16)
        binding = classes[event_hash]
        assert namehash(binding['name']) == event_hash
        assert (event_hash, int(binding['descriptor'], 16)) in registered
        bindings[event_hash] = binding
        schema = schemas.get(event_hash)
        if schema:
            assert schema['eventClass'] == binding['name']
        events = []
        for event in track['events']:
            properties = []
            for prop in event['properties']:
                raw_prop = bytes.fromhex(prop['rawHex'])
                assert len(raw_prop) == prop['byteLength'] and raw_prop[0] in [0, 1]
                # Offset names the source property record: uint8 index,
                # uint32 payload length, then the retained tagged payload.
                output = dict(index=prop['propertyIndex'], sourceByteOffset=prop['byteOffset'], rawHex=prop['rawHex'])
                if schema:
                    field = schema['properties'][prop['propertyIndex']]
                    output.update(name=field['name'], nativeType=field['nativeValueTypeName'], nativeFieldOffset=field['nativeFieldOffset'],
                                  value={'reference': prop['referenceName']} if raw_prop[0] else value(field['nativeValueTypeName'], raw_prop[1:]))
                else:
                    output['unresolvedField'] = True
                properties.append(output)
            events.append(dict(index=event['index'], startMs=event['startRaw'], durationMs=event['durationRaw'], properties=properties))
        tracks.append(dict(index=track['index'], typeHash=track['typeHash'], eventClass=binding['name'], enabled=track['enabled'],
                           kind=track['kind'], conditions=track['conditions'], flags=track['flags'], events=events))
    programs[program_key] = dict(logicalPath=logical, key=program_key, sha256=sha(program), bytes=len(program), bytesHex=program.hex(),
                                declaredDurationMs=parsed['durationRaw'], tracks=tracks)

assert sorted(row['combineId'] for row in rows) == list(range(911350, 911360))
assert len(programs) == 10
unresolved = sorted({track['eventClass'] for program in programs.values() for track in program['tracks']
                     if any(prop.get('unresolvedField') for event in track['events'] for prop in event['properties'])})
proof = dict(schemaVersion=1, authority='Retained source item/combine rows and complete AGE program boundaries. Known fields use retained reflected schemas; unresolved fields remain raw. No target calls.',
             dependencies=[dict(path=str(catalog_path.relative_to(ROOT)), sha256=sha(catalog_path.read_bytes()))],
             sourceTable=dict(key='d87f9dff4a929959', sha256=sha(table)),
             item=dict(id=item['id'], name=item['name'], effects=effects), rows=rows, programs=list(programs.values()),
             schemaInputs=[dict(path=str(path), sha256=sha(path.read_bytes())) for path in schema_paths],
             classRegistry=dict(path=str(registry_path), sha256=sha(registry), nameIndexPath=str(names_path),
                                nameIndexSha256=sha(names_path.read_bytes()), bindings=[bindings[h] for h in sorted(bindings)]),
             unresolvedFieldClasses=unresolved,
             limits=['Static source declarations do not establish live effect registration, target admission, timers or execution order.',
                     'BounceBulletDuration, PlaySoundTick, MoveBeamDuration and PlayMaterialEffectDuration field names/defaults are unresolved in the selected retained schemas; raw values are not interpreted.',
                     'Function33 target/cooldown predicates, HitTrigger counters, child damage packets, critical/lifesteal/fade, bounce enumeration/movement and presentation need separate joins.',
                     'Historical schema/registry/name captures authenticate their recorded revisions; no new native collection or runtime observation.'])
output = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
encoded = (json.dumps(proof, indent=2) + '\n').encode()
changed = not output.exists() or output.read_bytes() != encoded
if changed:
    output.write_bytes(encoded)
print(json.dumps(dict(proof=str(output), sha256=sha(encoded), rows=len(rows), programs=len(programs),
                      unresolvedFieldClasses=unresolved, written=int(changed))))
