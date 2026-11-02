#!/usr/bin/env python3
"""Selected Arcane Boots AGE program and bounded static-flag-event absence."""
from pathlib import Path
import ast, hashlib, json, math, struct, sys

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
sys.path.insert(0,str(ROOT/'tools/extraction'))
from decode_age_actions import header, namehash
parser = ROOT/'tools/extraction/build_native_skill_damage_profile.py'
tree = ast.parse(parser.read_text())
for name in ['key','value']:
    node = next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name == name)
    exec(compile(ast.Module(body=[node],type_ignores=[]),str(parser),'exec'),globals())
flat_path = ROOT/'public/reference/native-equipment/flat-pierce.json'
flat = json.loads(flat_path.read_bytes())
rows = flat['selectedRows']
assert {r['combineId'] for r in rows} == {914245,9142451}
assert {r['prefab'] for r in rows} == {'Prefab_Gear/Movement/1424E5'}
logical = rows[0]['prefab'];source_key = key('/RawAssets/Shared/'+logical+'.bytes')
assert source_key == 'bf374c6a0dc77545'
body = (REF/'volume-0'/(source_key+'.bin')).read_bytes()
assert len(body) == 247 and sha(body) == 'fc5919d0b14753bcad6c4c5e0e117819c314cc093e13751d941bead6946a343b'
h = header(body);assert h['complete'] and h['trackCount'] == 3
schema_path = REF/'android-runtime/age-damage-schemas/schemas.json'
schemas = {r['eventTypeHash']:r for r in json.loads(schema_path.read_bytes())['classes']}
tracks = []
for t in h['tracks']:
    schema = schemas[t['typeHash']];assert namehash(schema['eventClass']) == int(t['typeHash'],16)
    events = []
    for e in t['events']:
        props = []
        for p in e['properties']:
            field = schema['properties'][p['propertyIndex']];raw = bytes.fromhex(p['rawHex'])
            props.append(dict(index=p['propertyIndex'],name=field['name'],nativeType=field['nativeValueTypeName'],nativeFieldOffset=field['nativeFieldOffset'],sourceByteOffset=p['byteOffset'],rawHex=p['rawHex'],value={'reference':p.get('referenceName')} if raw[0] else value(field['nativeValueTypeName'],raw[1:])))
        events.append(dict(index=e['index'],startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
    tracks.append(dict(index=t['index'],typeHash=t['typeHash'],eventClass=schema['eventClass'],enabled=t['enabled'],kind=t['kind'],conditions=t['conditions'],flags=t['flags'],events=events))
assert [t['typeHash'] for t in tracks] == ['0xf671a164','0x11e40d76','0x9f63a942']
assert tracks[0]['events'][0]['properties'][0]['value'] == 25
assert tracks[2]['events'][0]['properties'][0]['value'] == 58
assert all(t['typeHash'] != '0xaaa1e4a0' for t in tracks)

names_path = REF/'recovered/native-class-name-index/names.json'
names = json.loads(names_path.read_bytes())
registry_path = REF/'android-runtime/age-native-class-registry-map.bin'
registry = registry_path.read_bytes();assert sha(registry) == names['registrySha256']
pages = {};used = {}
def read(address,length):
    result = b''
    while length:
        page = address&~65535
        if page not in pages:
            p = REF/'android-runtime'/f'movement-native-class-name-page-{hex(page)}.bin'
            b = p.read_bytes();receipt = json.loads(p.with_suffix('.bin.json').read_bytes())
            assert len(b) == receipt['length'] and sha(b) == receipt['sha256']
            pages[page] = b;used[page] = receipt
        take = min(length,len(pages[page])-(address-page))
        assert take > 0
        result += pages[page][address-page:address-page+take];address += take;length -= take
    return result
def cppstring(b,offset):
    n,flags = struct.unpack_from('<II',b,offset)
    return (b[offset+8:offset+8+n] if flags < 2 else read(struct.unpack_from('<Q',b,offset+8)[0]&0xffffffffffffff,n)).decode()
bindings = []
for name,wanted_hash in [('AGE::AddBuffStaticFlagTick',0xaaa1e4a0),('AGETemplate::AddBuffStaticFlagTick',0x50154e01)]:
    entry = next(c for c in names['classes'] if c['name'] == name)
    address = int(entry['descriptor'],16);b = read(address,224)
    assert namehash(name) == wanted_hash == struct.unpack_from('<I',b,24)[0]
    assert cppstring(b,8) == name
    assert any(h == wanted_hash and ptr&0xffffffffffffff == address for h,_,ptr in struct.iter_unpack('<IIQ',registry))
    binding = dict(name=name,typeHash=hex(wanted_hash),descriptor=hex(address),descriptorPrefixHex=b[:32].hex())
    if name.startswith('AGETemplate::'):
        binding.update(propertyCount=struct.unpack_from('<I',b,0xcc)[0],propertyArray=hex(struct.unpack_from('<Q',b,0xb0)[0]&0xffffffffffffff))
        assert binding['propertyCount'] == 1
    bindings.append(binding)

proof = dict(schemaVersion=1,authority='Exact selected equipment/combine rows and complete parsed source AGE program, existing registered property schemas and receipt-bound class names. No target calls.',
    dependencies=[dict(path=str(flat_path.relative_to(ROOT)),sha256=sha(flat_path.read_bytes()))],
    selectedRows=[{k:r[k] for k in ['combineId','sourceRow','byteOffset','rowSha256','prefab']} for r in rows],
    program=dict(logicalPath=logical,key=source_key,sha256=sha(body),bytes=len(body),declaredDurationMs=h['durationRaw'],flags=h['flags'],tracks=tracks),
    registeredSchemas=dict(path=str(schema_path),sha256=sha(schema_path.read_bytes())),
    staticFlagClassBinding=dict(registrySha256=sha(registry),nameIndexSha256=sha(names_path.read_bytes()),bindings=bindings,pageReceipts=list(used.values())),
    findings=['Both selected Arcane Boots rows point to the same exact1424E5 AGE program.',
              'The complete247-byte selected program contains exactly three tracks: SkillFuncDuration25, TriggerParticle and SkillFuncPeriodic58. No AddBuffStaticFlagTick event exists in this program.',
              'Registered static-flag event/template identities are AAA1E4A0/50154E01. The template has one reflected property; absence uses the event type identity and does not require guessing that property name, width or value.'],
    limits=['Absence is bounded to this exact selected program. Other actions, runtime replacements, native flag writers and external observers remain separate.',
            'No flag1 is inferred for BuffContext158. Ordinary default0 and nonmutating observers require their own source/runtime admissions.',
            'The static-flag template property array8bytes at738398B380 is not present in the retained receipts checked during this investigation; full property name/type remains unresolved. This does not weaken event-type absence in the complete selected program.',
            'Track presence does not prove all function58 mana behavior, every scheduled phase or final gameplay effects.',
            'Historical page/name/schema captures authenticate their recorded process lifetime and source revisions only. No new capture, target invocation or Game edit.'])
path = ROOT/'public/reference/native-equipment/arcane-program.json'
path.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),tracks=len(tracks),staticFlagTrackPresent=False)))
