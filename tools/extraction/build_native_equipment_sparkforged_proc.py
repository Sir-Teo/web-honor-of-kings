#!/usr/bin/env python3
"""Original33 consumer and nonzero target-mask guard for flat Sparkforged.

Reuse the existing source-backed fixture, adding the actual subtype helper.
"""
from pathlib import Path
import ast
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
sha = lambda data: hashlib.sha256(data).hexdigest()
seed = ROOT / 'tools/extraction/build_native_equipment_healing_proc.py'
source = seed.read_text()
namespace = {'__file__': str(seed), '__name__': 'sparkforged_proc_fixtures'}
exec(compile(source.split('\nfixtures =')[0], str(seed), 'exec'), namespace)
path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
program = json.loads(path.read_bytes())
root = next(row for row in program['rows'] if row['combineId'] == 911359)
namespace['rows'][911359] = dict(functions=[dict(parameters=root['functions'][0]['parameters'])])
assert root['functions'][0]['parameters'] == [911358, 1, 0, 3] + [0] * 15
assert namespace['rel'][0x4a4a938] == 0x22cac8c
node = next(node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef) and node.name == 'fixture')
fixture_source = ast.get_source_segment(source, node).replace('def fixture(', 'def spark_fixture(', 1)
fixture_source = fixture_source.replace('v.code(0x22b48a4,0x284)',
                                       'v.code(0x22b48a4,0x284);v.code(0x22cac8c,0x114);v.slot(0x4a4a938,0x22cac8c)')
fixture_source = fixture_source.replace('assert len(requests) == int(admitted)',
                                       'admitted = admitted and target_type in [0,1]\n    assert len(requests) == int(admitted)')
exec(compile(fixture_source, str(seed) + ':sparkforged-target-guard', 'exec'), namespace)
fixture = namespace['spark_fixture']
fixtures = [fixture(911359, selector, target_type=target) for target in [0, 1, 2] for selector in [0, 1, 2, 3, 4, 12, 16]]
fixtures += [fixture(911359, 0, target_type=target, damage=0) for target in [0, 1, 2]]
fixtures += [fixture(911359, 0, target_type=target, source_bucket=False, target_bucket=True) for target in [0, 1, 2]]
fixtures += [fixture(911359, 0, category=category) for category in [1, 2, 3]]
data, dis = namespace['data'], namespace['dis']
regions = [('Whole original33 consumer', 0x2e97a20, 0xd44),
           ('Target bit mask and actual subtype tailcall', 0x22cada0, 0xa8),
           ('Subtype mask0 and W5=1 ordinary branch', 0x22cac8c, 0x114)]
dependencies = []
for relative in ['public/reference/native-equipment/sparkforged-program.json',
                 'public/reference/native-equipment/doomsday-proc.json',
                 'public/reference/native-equipment/proc-selector.json']:
    file = ROOT / relative
    dependencies.append(dict(path=relative, sha256=sha(file.read_bytes())))
proof = dict(schemaVersion=1, authority='Whole original33 consumer plus original mask3/submask0 admission, using retained code and exact row parameters. Offline ARM64 execution; no target calls.',
             nativeImage={key: namespace['manifest'][key] for key in ['sourceSha256', 'derivedSha256']}, dependencies=dependencies,
             selectedRoot=dict(combineId=911359, rowSha256=root['rowSha256'], parameters=root['functions'][0]['parameters']),
             subtypeRelocation=dict(slotRva='0x4a4a938', targetRva='0x22cac8c'), fixtures=fixtures,
             code=[dict(name=name, rva=hex(address), length=length, sha256=sha(data(address, length)), bytesHex=data(address, length).hex(), assembly=dis(address, length))
                   for name, address, length in regions],
             contract=dict(mask='Param3mask3 admits represented Actor58types0/1 and rejects2. For kind1, actual22CADA0 tailcall sets subtypeMask0,W1=0,W3=0,X4=−1,W5=1. Original22CAC8C skips controller virtual100 and follows zero-mask branch to1 without Actor158/subtype-provider reads.',
                           selector='Param1mask1 accepts ordinary selector0; selected skill1/2/3/4,extra12 and mark16 reject. Packet type is not the selector.',
                           source='Ordinary caller supplies source holder/category0. Target-only ownership does not request a child. This proof prepares the bucket/handles; original registration and caller joins remain existing dependencies.',
                           request='Accepted original requests use child911358, original recipient handle, sourceActor200 component andW5=1. Supplied zero damage can still request. Child admission/damage is separate.',
                           unaffected='The consumer returns its incoming damage argument unchanged; it does not synchronously deal the extra magical amount.'),
             endpoints=['Exact source parameters returned through the existing original row-index resolver and prepared parameter-reader endpoint.',
                        'Source-owned bucket, valid generation handles and ordinary source Actor58 supplied; metadata allocation/observers retain the existing neutral fixture contract.',
                        'Child request endpoint records arguments and returns no accepted child handle.'],
             limits=['Not complete child activation, root registration timing, growth/packet delivery, bounce behavior or native global scheduling.',
                     'Represented Actor58 categories0/1/2 only; no universal subtype/visibility/attackability claim.',
                     'Historical executable/relocation identities authenticate their retained revision. No new device capture or target call.'])
output = ROOT / 'public/reference/native-equipment/sparkforged-proc.json'
encoded = (json.dumps(proof, indent=2) + '\n').encode()
changed = not output.exists() or output.read_bytes() != encoded
if changed:
    output.write_bytes(encoded)
print(json.dumps(dict(proof=str(output), sha256=sha(encoded), fixtures=len(fixtures), written=int(changed))))
