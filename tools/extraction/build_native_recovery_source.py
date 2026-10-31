"""Retain both packaged Recovery variants without choosing a live mode.

This is an asset/configuration graph, not a healing or cooldown runtime adapter.
All codecs and event property schemas reuse the existing source-bound decoder.
"""
from pathlib import Path
import ast
import hashlib
import json
import math
import struct
from decode_age_actions import header

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
decoder = ROOT / 'tools/extraction/build_native_skill_damage_profile.py'
for node in ast.parse(decoder.read_text()).body:
    if isinstance(node, ast.FunctionDef) and node.name in ['key', 'value']:
        exec(ast.get_source_segment(decoder.read_text(), node))

utility_path = ROOT / 'public/reference/native-hud-layout/utility-bindings.json'
utility_bytes = utility_path.read_bytes()
utility = json.loads(utility_bytes)
skills = [r for r in utility['selectedSkillRows'] if r['iCfgID'] in [90000, 90003]]
assert len(skills) == 2
skill_source = utility['skillConfigSource']
skill_bytes = (REF / 'volume-0' / (skill_source['sourceKey'] + '.bin')).read_bytes()
assert sha(skill_bytes) == skill_source['sourceSha256']
combine_path = REF / 'recovered/boot-effect-rows.json'
combines = json.loads(combine_path.read_bytes())['ResSkillCombineCfgInfo']
combine_bytes = (REF / 'volume-0' / (combines['sourceKey'] + '.bin')).read_bytes()
assert sha(combine_bytes) == combines['sourceSha256']

def source_row(raw, table, ident):
    stride = table['recordSize']
    indices = [i for i in range(table['recordCount']) if struct.unpack_from('<i', raw, 152 + i * stride)[0] == ident]
    assert len(indices) == 1
    offset = 152 + indices[0] * stride
    return dict(tableKey=table['sourceKey'], tableSha256=sha(raw), rowIndex=indices[0],
                byteOffset=offset, stride=stride, rowSha256=sha(raw[offset:offset + stride]))

schemas = {}
schema_sources = []
names_path = REF / 'recovered/native-class-name-index/names.json'
names = {c['hash']: c['name'] for c in json.loads(names_path.read_bytes())['classes']}
for path in [REF / 'android-runtime/age-native-schemas/schemas.json', REF / 'android-runtime/age-damage-schemas/schemas.json']:
    b = path.read_bytes()
    schema_sources.append(dict(path=str(path), sha256=sha(b)))
    schemas.update({c['eventTypeHash']: c for c in json.loads(b)['classes']})

programs = {}
used_schemas = {}
def program(logical):
    k = key('/RawAssets/Shared/' + logical + '.bytes')
    if k in programs:
        return k
    raw = (REF / 'volume-0' / (k + '.bin')).read_bytes()
    h = header(raw)
    assert h['complete']
    tracks = []
    for t in h['tracks']:
        schema = schemas.get(t['typeHash'])
        if schema:
            used_schemas[t['typeHash']] = schema
        events = []
        for event in t['events']:
            properties = []
            for prop in event['properties']:
                if not schema:
                    properties.append(dict(propertyIndex=prop['propertyIndex'], sourceByteOffset=prop['byteOffset'],
                                           rawHex=prop['rawHex'], namedValueDecoded=False))
                    continue
                field = schema['properties'][prop['propertyIndex']]
                payload = bytes.fromhex(prop['rawHex'])
                assert payload[0] in [0, 1]
                properties.append(dict(name=field['name'], nativeType=field['nativeValueTypeName'],
                                       value={'reference': prop['referenceName']} if payload[0] else value(field['nativeValueTypeName'], payload[1:]),
                                       propertyIndex=prop['propertyIndex'], sourceByteOffset=prop['byteOffset'], rawHex=prop['rawHex']))
            events.append(dict(startMs=event['startRaw'], durationMs=event['durationRaw'], properties=properties))
        tracks.append(dict(index=t['index'], eventClass=schema['eventClass'] if schema else names.get(t['typeHash']), enabled=t['enabled'], kind=t['kind'],
                           flags=t['flags'], conditions=t['conditions'], events=events))
    programs[k] = dict(key=k, logicalPath=logical, sourceSha256=sha(raw), bytesHex=raw.hex(),
                       declaredMs=h['durationRaw'], flags=h['flags'], tracks=tracks)
    return k

roots = []
for row in skills:
    roots.append(dict(skillId=row['iCfgID'], source=source_row(skill_bytes, skill_source, row['iCfgID']),
                      configuredCooldownMs=row['iCoolDown'], row=row, rootProgramKey=program(row['strIdPrefab']['text'])))
selected_combines = []
for ident in [90000, 900009, 90019]:
    row = next(r for r in combines['rows'] if r['iCfgID'] == ident)
    functions = []
    for index, f in enumerate(row['astSkillFuncInfo_bytes']['elements']):
        if f['nSkillFuncType'] == -1:
            continue
        functions.append(dict(index=index, functionType=f['nSkillFuncType'], frequencyMs=f['dwSkillFuncFreq'],
                               parameters=[p['iParam'] for p in f['astSkillFuncParam_bytes']['elements']],
                               groups=[p['iParam'] for p in f['astSkillFuncGroup_bytes']['elements']],
                               extraParameters=[p['iParam'] for p in f['astSkillFuncExtraParam_bytes']['elements']]))
    selected_combines.append(dict(combineId=ident, source=source_row(combine_bytes, combines, ident),
                                 configuredDurationMs=row['iDuration'], clearRule=row['bClearRule'],
                                 overlayRule=row['bOverlayRule'], overlayMax=row['iOverlayMax'],
                                 deadNoExec=row['bDeadNoExec'], ageImmediateExecute=row['bAgeImmeExcute'],
                                 ageImmediateStop=row['bAgeImmeStop'], functions=functions,
                                 programKey=program(row['strIdPrefab']['text'])))

proof = dict(schemaVersion=1, authority='Packaged source rows, exact AGE binary joins and registered event property schemas; no live variant selection or healing execution.',
             dependencies=[dict(path=str(utility_path.relative_to(ROOT)), sha256=sha(utility_bytes)),
                           dict(path=str(combine_path), sha256=sha(combine_path.read_bytes()))],
             schemaSources=schema_sources, classNameSource=dict(path=str(names_path), sha256=sha(names_path.read_bytes())), usedSchemas=list(used_schemas.values()),
             roots=roots, combines=selected_combines, programs=list(programs.values()),
             defaultHeroSlot5=[dict(heroId=h['heroId'] if 'heroId' in h else h.get('dwCfgID'), skill=h['astSkill'][5]) for h in utility['selectedHeroRows']],
             limits=['Configured Hero slot5 uses90000, but a live map/mode replacement with90003 has not been established.',
                     '30000/60000 are configured cooldown inputs, not proof of an active clock, haste rules or cast acceptance.',
                     '5000ms combines and1000ms function frequencies are separate from event start/periodic callback semantics.',
                     'Function3/58 parameter meanings, dynamic getters, final HP/MP hooks, interruption and native effects still need their actual consumers.',
                     'Missing event property schemas retain indexed raw payloads; class names alone do not decode those fields.',
                     'No production Game behavior changes are admitted by this source graph.'],
             generator=dict(path='tools/extraction/build_native_recovery_source.py', sha256=sha(Path(__file__).read_bytes())))
out = ROOT / 'public/reference/native-combat/recovery-source.json'
out.write_text(json.dumps(proof, indent=2) + '\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)), sha256=sha(out.read_bytes()), roots=len(roots), combines=len(selected_combines), programs=len(programs))))
