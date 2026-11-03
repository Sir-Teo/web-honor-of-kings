#!/usr/bin/env python3
"""Retained Sparkforged mark/bounce declarations and original offline defaults.

Reads authenticated captures only. No adb, process reads or target calls.
"""
from pathlib import Path
import argparse
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT.parent / 'hok-reference'
DEFAULT_CAPTURE = REF / 'recovered/sparkforged-native-1103-fzno3q_8'
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def load_prefix(name):
    path = ROOT / 'tools/extraction' / name
    scope = {'__file__': str(path), '__name__': 'sparkforged_bounce_fixture'}
    exec(compile(path.read_text().split("\nif __name__=='__main__':")[0], str(path), 'exec'), scope)
    return scope


def constructor_fixture(capture, fields):
    env = load_prefix('build_native_critical_hit.py')
    from unicorn.arm64_const import UC_ARM64_REG_X0
    summary = json.loads((capture / 'constructor-summary.json').read_bytes())
    captures = {entry['name']: entry for entry in summary['captures']}
    for entry in captures.values():
        assert sha(bytes.fromhex(entry['bytesHex'])) == entry['sha256']
    for name, entry in list(captures.items()):
        if name.endswith('-end'):
            assert entry['bytesHex'] == captures[name[:-4]]['bytesHex']
    v = env['VM']()
    for address, length in [(0x28834d8, 24), (0x1f6beec, 48), (0x288351c, 248)]:
        v.code(address, length)
    assert env['data'](0x288351c, 248).hex() == captures['bounce-template-constructor']['bytesHex']
    assert env['data'](0x28834d8, 24).hex() == captures['bounce-template-typed-thunk']['bytesHex']
    assert env['data'](0x1f6beec, 48).hex() == captures['placement-dispatch']['bytesHex']
    v.slot(0x4a99f90, 0x28834d8)
    v.slot(0x49ff4c0, 0x288351c)
    base = int(summary['base'], 16)
    for name, target in [('template-typed-slot', 0x28834d8), ('template-placement-slot', 0x288351c)]:
        assert int.from_bytes(bytes.fromhex(captures[name]['bytesHex']), 'little') - base == target
    for address, name in [(0x102dc40, 'bounce-default-velocity-targets'), (0x10f4ff8, 'bounce-default-effect-radius')]:
        raw = bytes.fromhex(captures[name]['bytesHex'])
        v.ensure(address, len(raw)); v.u.mem_write(address, raw)
    v.q(0x49b0068, 0x204000); v.q(0x204000, 0x205000)
    v.ensure(0x205000, 16)
    v.u.mem_write(0x205000, bytes.fromhex(captures['empty-string-value']['bytesHex']))
    v.ensure(0x1f6be8c, 4); v.u.mem_write(0x1f6be8c, bytes.fromhex('c0035fd6'))
    template = 0x200000
    v.u.mem_write(template, bytes([0xa5]) * 0x130)
    v.reg(UC_ARM64_REG_X0, template); v.start(0x28834e4)
    raw = bytes(v.u.mem_read(template, 0x122))
    defaults = {}
    for field in fields:
        offset, kind = field['nativeFieldOffset'], field['nativeValueTypeName']
        if kind == 'int32' or kind == 'TFix<13>':
            value = struct.unpack_from('<i', raw, offset)[0]
        elif kind == 'bool':
            assert raw[offset] in [0, 1]
            value = bool(raw[offset])
        else:
            assert kind == 'StringId'
            value = {'bytesHex': raw[offset:offset + 16].hex()}
        defaults[field['name']] = value
    assert defaults['velocity'] == 15000 and defaults['maxTargetCount'] == 1
    assert defaults['maxEffectCount'] == 3 and defaults['searchRadius'] == 50000
    assert defaults['bHeroWithPrioritySelection'] is True
    return dict(entryRva='0x28834e4', templateBytesHex=raw.hex(), defaults=defaults,
                captures=summary['captures'], fixtureContract=dict(originalARM64=True, targetCalls=0,
                endpoints=['Reference/debug bookkeeping 1F6BE8C returns without mutation.',
                           'Synthetic relocated template and empty StringId holders; captured initialized literal bytes.'],
                limits=['Only reflected fields are interpreted; TFix<13> values retain raw signed integers.',
                        'Offline placement initialization does not execute event selection, movement or collision.']))


def filter_fixtures():
    env = load_prefix('build_native_equipment_doomsday_receiver.py')
    source = env['body']
    changes = [
        ('def organ_fixture(actorType):\n layers,same,aggregate=0,True,True', 'def spark_fixture(layers):\n same,aggregate=True,True'),
        ('W(context+0x10,169920)', 'W(context+0x10,911357)'),
        ('B(t+0x10e,1);W(t+0xa8,1);B(c+0x2e,1);W(actor+0x58,actorType);W(actor+0x50,166)',
         'W(t+0xa8,0);B(t+0x120,1);W(t+0xc0,911357);W(t+0xc8,1);B(c+0x2e,1);W(actor+0x58,0);W(actor+0x50,166)'),
        ("'actorType':actorType", "'buff911357Layers':layers,'constructorOperatorType':struct.unpack('<i',u.mem_read(t+0xc4,4))[0]"),
        ("'matching169920Layers'", "'matchingBuffLayers'"),
    ]
    for before, after in changes:
        assert before in source
        source = source.replace(before, after)
    scope = dict(env['g'])
    exec(compile(source, '<Sparkforged actual filter constructor and aggregate>', 'exec'), scope)
    fixtures = [scope['spark_fixture'](layers) for layers in [0, 1, 2, 3, -1]]
    assert [f['selectedStagesResult'] for f in fixtures] == [False, True, False, False, False]
    assert all(f['constructorOperatorType'] == 3 for f in fixtures)
    code = [dict(name=name, rva=hex(address), length=length, bytesHex=env['data'](address, length).hex(),
                 sha256=sha(env['data'](address, length))) for name, address, length in [
                     ('FilterTargetType constructor', 0x3da1fdc, 0x120), ('whole aggregate', 0x2c55000, 0x4000),
                     ('first matching buff query', 0x2fd9f08, 0x6c), ('signed comparator', 0x22cd330, 0x90)]]
    return dict(fixtures=fixtures, code=code,
                contract='Actual constructor leaves operatorType=3 (signed equality); authored targetId0, bFilterBufferLayers=true, buffId911357, buffLayers1. Prepared valid self/candidate handles, neutral optional state. Exactly one layer passes.',
                conditionBranches={'true': 'RemoveBuff911357', 'false': 'Function28 ADDMARK911350'},
                limits=['AGE condition publication, mark-map allocation, frame order and actual hit cadence remain unexecuted.',
                        'No native target calls. Reference/debug bookkeeping inert; candidate and self handles prepared.'])


def build(capture):
    from decode_age_actions import header, namehash
    from native_sparkforged_mark_fixtures import run_fixtures
    source_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
    source = json.loads(source_path.read_bytes())
    guard = next(p for p in source['programs'] if p['logicalPath'] == 'Prefab_Gear/Attack/1135E5')
    values = lambda track: {p['name']: p['value'] for p in track['events'][0]['properties']}
    assert values(guard['tracks'][0]) == dict(targetId=0, bFilterBufferLayers=True, buffId=911357, buffLayers=1)
    assert guard['tracks'][1]['conditions'] == [dict(id=0, value=False)]
    assert guard['tracks'][1]['eventClass'] == 'AGE::SkillFuncInstant' and values(guard['tracks'][1]) == dict(SkillFuncType=28)
    assert guard['tracks'][2]['conditions'] == [dict(id=0, value=True)]
    assert guard['tracks'][2]['eventClass'] == 'AGE::RemoveBuffTick' and values(guard['tracks'][2]) == dict(targetId=0, buffIds=[911357])
    schema_path = capture / 'bounce-schemas/schemas.json'
    schema = json.loads(schema_path.read_bytes())
    final = json.loads((capture / 'final-summary.json').read_bytes())
    assert sha(schema_path.read_bytes()) == final['schemaSha256'] == 'cf67b9d22775fe0f05a435422fed863bb107c176609463af236b32e53f2683f2'
    assert schema['registryMapSha256'] == 'fe260ca6f1181756d8f5edeb9f25ddcfb6ff418dcb18720fcd9e7cb7503c2f43'
    classes = {entry['name']: entry for entry in schema['classes']}
    for entry in classes.values():
        assert namehash(entry['name']) == int(entry['typeHash'], 16)
    fields = classes['AGETemplate::BounceBulletDuration']['members']
    assert len(fields) == 63
    carriers = []
    for path in sorted((capture / 'bounce-schemas').glob('*.bin')):
        raw = path.read_bytes(); receipt = json.loads(Path(str(path) + '.json').read_bytes())
        assert sha(raw) == receipt['sha256'] and len(raw) == receipt['length']
        assert receipt['pid'] == 4036
        carriers.append(dict(file=path.name, bytesHex=raw.hex(), receipt=receipt))
    program = next(p for p in source['programs'] if p['logicalPath'] == 'Prefab_Gear/Attack/1135E2')
    raw = bytes.fromhex(program['bytesHex'])
    track = next(t for t in header(raw)['tracks'] if int(t['typeHash'], 16) == namehash('AGE::BounceBulletDuration'))
    overrides = []
    for prop in track['events'][0]['properties']:
        field = fields[prop['propertyIndex']]; payload = bytes.fromhex(prop['rawHex'])
        assert payload[0] == 0
        if field['nativeValueTypeName'] == 'bool':
            assert len(payload) == 2 and payload[1] in [0, 1]
            value = bool(payload[1])
        else:
            assert field['nativeValueTypeName'] == 'int32' and len(payload) == 5
            value = struct.unpack_from('<i', payload, 1)[0]
        overrides.append(dict(index=prop['propertyIndex'], name=field['name'], nativeType=field['nativeValueTypeName'],
                              nativeFieldOffset=field['nativeFieldOffset'], sourceByteOffset=prop['byteOffset'], rawHex=payload.hex(), value=value))
    assert {p['name']: p['value'] for p in overrides} == dict(targetId=2, attackId=0, destId=1, velocity=30000,
        searchRadius=5000, TargetSkillCombine_1=911352, bExtraBuff=True)
    ctor = constructor_fixture(capture, fields)
    effective = dict(ctor['defaults']); effective.update({p['name']: p['value'] for p in overrides})
    mark = run_fixtures(capture)
    p2 = (REF / 'volume-0/03768bf1f1b40ca9.bin').read_bytes()
    assert sha(p2) == '782b7cd1315bcecaaaa30ff95fdd742bf65c2c14f4280f3d06dc4396dc514aa4'
    parsed = header(p2)
    assert parsed['complete'] and len(parsed['tracks']) == 1 and parsed['durationRaw'] == 100
    hit_schema_path = REF / 'android-runtime/age-native-schemas/schemas.json'
    hit_schema = next(entry for entry in json.loads(hit_schema_path.read_bytes())['classes']
                      if entry['eventClass'] == 'AGE::HitTriggerTick')
    hit_track = parsed['tracks'][0]
    assert int(hit_track['typeHash'], 16) == namehash('AGE::HitTriggerTick')
    properties = []
    for prop in hit_track['events'][0]['properties']:
        field = hit_schema['properties'][prop['propertyIndex']]
        payload = bytes.fromhex(prop['rawHex'])
        assert field['nativeValueTypeName'] == 'int32' and len(payload) == 5 and payload[0] == 0
        properties.append(dict(index=prop['propertyIndex'], name=field['name'], nativeType='int32',
                               sourceByteOffset=prop['byteOffset'], rawHex=prop['rawHex'],
                               value=struct.unpack_from('<i', payload, 1)[0]))
    assert {p['name']: p['value'] for p in properties} == dict(targetId=0, SelfSkillCombineID_1=911355, SelfSkillCombineID_2=911357)
    mark['actionProgram'] = dict(logicalPath=mark['selectedSource']['mark']['action'], key='03768bf1f1b40ca9',
                                 sha256=sha(p2), bytesHex=p2.hex(), durationMs=100, startMs=hit_track['events'][0]['startRaw'],
                                 eventClass='AGE::HitTriggerTick', properties=properties,
                                 schemaPath=str(hit_schema_path), schemaSha256=sha(hit_schema_path.read_bytes()))
    return dict(schemaVersion=1, authority='Passive selected reflection/default captures joined to retained authored programs and original offline ARM64 mark/filter/constructor fixtures. No target function calls.',
                dependencies=[dict(path=str(source_path.relative_to(ROOT)), sha256=sha(source_path.read_bytes()))],
                capture=dict(directory=str(capture), schemaSha256=sha(schema_path.read_bytes()), schema=schema,
                             rawSchemaCarriers=carriers, finalSummary=final,
                             registrySummary=json.loads((capture / 'registry-summary.json').read_bytes()),
                             reaEvidenceId='ev_da18fa452229d831a8fb8c80589881f46437e1c5a4a669d7ce88d342b5c749ab',
                             lifecycle='Cold-booted owned AVD; installed selected app launched to loading screen; no UI input. Emulator stopped without saving a snapshot.',
                             limits=['Selected registry, member arrays, module maps and source windows repeated equal; no atomicity or whole current executable identity claim.',
                                     'REA process-history sampling truncated at 256; no full process-history coverage. Individual field reads not all repeated.',
                                     'Fresh metadata does not authenticate current live mark/combine table equality or gameplay execution.']),
                bounce=dict(programKey=program['key'], programSha256=program['sha256'], startMs=track['events'][0]['startRaw'],
                            durationMs=track['events'][0]['durationRaw'], overrides=overrides, effectiveFields=effective,
                            constructor=ctor),
                filter=filter_fixtures(), mark=mark,
                limits=['Historical authored programs and mark rows retain their original revision limits. This artifact supersedes only BounceBulletDuration field interpretation in the historical program proof.',
                        'Effect count3 is a constructor default, not proof of three gameplay victims or bounce cadence.',
                        'Actual native bounce enumeration, motion, collision, hit packet composition, Instant33 scheduling and manager order remain separate integration obligations.',
                        'Browser runtime still implements only flat root911359; no bounce runtime fidelity is claimed.'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--capture-directory', type=Path, default=DEFAULT_CAPTURE)
    args = parser.parse_args()
    result = build(args.capture_directory)
    output = ROOT / 'public/reference/native-equipment/sparkforged-bounce.json'
    encoded = (json.dumps(result, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), reflectedFields=63, written=int(written))))
