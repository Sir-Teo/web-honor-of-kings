#!/usr/bin/env python3
"""Original type0 equipment origin, missing-slot fallback and flat amount.

All code runs offline in existing ARM fixtures; no new target collection.
"""
from pathlib import Path
import ast
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT.parent / 'hok-reference'
sha = lambda data: hashlib.sha256(data).hexdigest()
seed = ROOT / 'tools/extraction/build_native_equipment_doomsday_amount.py'
source = seed.read_text()
namespace = {'__file__': str(seed), '__name__': 'sparkforged_amount_fixtures'}
exec(compile(source.split("\nif __name__=='__main__':")[0], str(seed), 'exec'), namespace)
VM, data, dis = [namespace[key] for key in ['VM', 'data', 'dis']]
program_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
program = json.loads(program_path.read_bytes())
child = next(row for row in program['rows'] if row['combineId'] == 911358)
assert bytes.fromhex(child['rowBytesHex'])[0x39b] == 0
assert child['functions'][0]['parameters'] == [10, 400000] + [0] * 17
assert child['functions'][0]['growth'] == [0, 28572] + [0] * 17
capture_path = REF / 'recovered/current-tutorial/lian-po-growth-switch-1028-a/schemas.json'
capture = capture_path.read_bytes()
assert sha(capture) == '611be889a6af6eb585ed0816eaebda3479df4c04bdd65ec230498aecff3568ad'
jump = bytes.fromhex(json.loads(capture)['tables']['growth-mode-jump']['hex'])
assert jump.hex() == '00740000000074742241'
namespace['spark_growth_jump'] = jump
node = next(node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef) and node.name == 'growth_case')
fixture_source = ast.get_source_segment(source, node)
adaptations = [
    ('def growth_case(level,origin=0,cap=15,overlay=1,base=800000,growth=57143):',
     'def spark_growth_case(level,origin=1135,cap=15,overlay=1,base=400000,growth=28572,slots=(8,4,6,3)):'),
    ('v=VM()', 'v=VM();v.code(0x368638c,0x70);v.slot(0x4b35b08,0x368638c);v.ensure(0x10f9bc5,len(spark_growth_jump));v.u.mem_write(0x10f9bc5,spark_growth_jump);v.code(0x2c470f0,4);v.u.mem_write(0x2c470f0,bytes.fromhex("c0035fd6"))'),
    ("v.u.mem_write(R+0x39b,b'\\1')", "v.u.mem_write(R+0x39b,b'\\0')"),
    ('v.q(C+0x30,E);v.w(E+0xc8,origin)',
     '''v.q(C+0x30,E);v.w(E+0xc8,origin)
 v.q(0x49b0400,0x211000);v.q(0x211000,0x212000);v.q(0x212000,0)
 v.q(A+0x170,0x20b000);v.w(A+0x178,17);v.w(0x20b00c,17)
 for index,rank in enumerate(slots):
  slot=0x20c000+index*0x1000;v.q(0x20b0c0+index*24,slot);v.w(0x20b0c8+index*24,19);v.w(slot+0xc,19);v.w(slot+8,100);v.w(slot+0x10,rank)'''),
    ('expected=s32(s32(base+s32((min(level,cap)-1)*growth))*overlay)',
     'selected=slots[origin] if 0<=origin<len(slots) else min(level,cap);expected=s32(s32(base+s32((selected-1)*growth))*overlay)'),
    ('sourceSoulLevel=level,originatingSlot=origin,', 'sourceSoulLevel=level,originatingSlot=origin,selectedGrowthLevel=selected,growthType=0,'),
]
for old, new in adaptations:
    assert old in fixture_source, old
    fixture_source = fixture_source.replace(old, new, 1)
exec(compile(fixture_source, str(seed) + ':type0-equipment-slot-fallback', 'exec'), namespace)
growth_fixture = namespace['spark_growth_case']
growths = [growth_fixture(level) for level in range(1, 17)]
growths += [growth_fixture(level, origin=origin) for origin in [0, 2, 16] for level in [1, 8, 15]]
amounts = [namespace['amount_case'](10, row['resolvedParam1'], 1000, 900, 1) for row in growths]
assert [row['selector10Baseline'] for row in growths[:16]] == [40, 42, 45, 48, 51, 54, 57, 60, 62, 65, 68, 71, 74, 77, 80, 80]

equipment_path = ROOT / 'tools/extraction/build_native_equipment_duplicate_effects.py'
equipment_source = equipment_path.read_text().split("\nif __name__=='__main__':")[0]
assert 'v.w(R+0xc,1424)' in equipment_source
equipment_source = equipment_source.replace('v.w(R+0xc,1424)', 'v.w(R+0xc,1135)')
equipment = {'__file__': str(equipment_path), '__name__': 'sparkforged_equipment_origin'}
exec(compile(equipment_source, str(equipment_path), 'exec'), equipment)
enabled = equipment['enable_fixture'](911359)
assert enabled['calls'][0]['useContextC8'] == 1135
vm = VM()
vm.q(0x200000, 0x201000);vm.w(0x2010c8, 1135);vm.code(0x2f8f0e4, 12)
vm.reg(namespace['UC_ARM64_REG_X19'], 0x200000);vm.reg(namespace['UC_ARM64_REG_X20'], 0x202000)
vm.start(0x2f8f0e4, 0x2f8f0f0)
assert vm.read(0x202224) == 1135
consumer_path = ROOT / 'tools/extraction/build_native_equipment_healing_proc.py'
consumer_source = consumer_path.read_text().split('\nfixtures =')[0]
consumer = {'__file__': str(consumer_path), '__name__': 'sparkforged_child_origin'}
exec(compile(consumer_source, str(consumer_path), 'exec'), consumer)
node = next(node for node in ast.parse(consumer_source).body if isinstance(node, ast.FunctionDef) and node.name == 'fixture')
code = ast.get_source_segment(consumer_source, node)
code = code.replace('v.q(context+0x48,execution)', 'v.q(context+0x48,execution);v.w(execution+0x224,1135)')
code = code.replace('holderLookups=holder_lookups', 'childUseContextC8=v.read(new_context+0xc8),holderLookups=holder_lookups')
exec(compile(code, str(consumer_path) + ':equipment-origin-inheritance', 'exec'), consumer)
consumer['rows'] = {row['combineId']: row for row in program['rows']}
inherited = consumer['fixture'](911359, 0)
assert inherited['childUseContextC8'] == 1135
battle_path = REF / 'volume-0/2903ea52db98459f.bin'
battle = battle_path.read_bytes()
assert sha(battle) == 'a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf'
assert struct.unpack_from('<i', battle, 152 + 0x54)[0] == 15
regions = [('Whole equipment enable', 0x36c331c, 0x178), ('UseC8 to Execution224', 0x2f8f0e4, 12),
           ('Parent Execution224 to childUseC8', 0x2e981dc, 16), ('Param read', 0x2eaccdc, 0x100),
           ('Growth product', 0x2eacb94, 0x64), ('Whole growth selection', 0x2eac5f0, 0x560),
           ('Real skill-slot lookup', 0x368638c, 0x70), ('Encoded soul getter', 0x40d46cc, 12),
           ('Ordinary cap getter', 0x36af850, 0x34)]
dependencies = []
for relative in ['public/reference/native-equipment/sparkforged-program.json',
                 'public/reference/native-equipment/sparkforged-proc.json',
                 'public/reference/native-equipment/duplicate-effects.json',
                 'public/reference/native-equipment/doomsday-amount.json']:
    path = ROOT / relative
    dependencies.append(dict(path=relative, sha256=sha(path.read_bytes())))
proof = dict(schemaVersion=1, authority='Original ordinary equipment origin copy, whole33 inheritance, whole parameter/growth reader with actual type0 slot lookup and source soul fallback, and original selector10 amount. Offline only.',
             nativeImage={key: namespace['manifest'][key] for key in ['sourceSha256', 'derivedSha256']}, dependencies=dependencies,
             source=dict(combineId=911358, rowSha256=child['rowSha256'], growthType39b=0, base=400000, growth=28572, equipmentOrigin=1135,
                         capTableKey=battle_path.stem, capTableSha256=sha(battle), cap=15),
             switchCapture=dict(path=str(capture_path), sha256=sha(capture), bytesHex=jump.hex(), jumpSha256=sha(jump)),
             equipmentFixture=enabled, useToExecution=dict(useContextC8=1135, execution224=vm.read(0x202224)), inheritedContextFixture=inherited,
             growthFixtures=growths, amountFixtures=amounts,
             code=[dict(name=name, rva=hex(address), length=length, sha256=sha(data(address, length)), bytesHex=data(address, length).hex(), assembly=dis(address, length))
                   for name, address, length in regions],
             contract=dict(origin='Ordinary equipment enable copies itemIDushortC toUseContextC8; generic copy storesExecution224. Original33 consumer copies parentExecution224 back into new childUseContextC8. Selected item1135 therefore remains the origin, not the incoming basic slot0.',
                           growth='Raw mode0 attempts source skill slot1135. Actual368638C returns no installed slot; original2EACA00 takes current source Actor188→ValueComponent78→SoulLevel28 and cap15. Valid slot0/2 controls use their own ranks8/6 independently of soul level.',
                           amount='Layer1 gives wrap32(400000+wrap32(28572*(min(currentSoulLevel,15)−1))); actual selector10 truncates by10000. Levels1/2/8/15 yield40/42/60/80, excluding critical/armor/final factors.',
                           timing='These fixtures bind current source values at the amount phase. Whole manager scheduling/purchase-to-hit timing is not observed.'),
             endpoints=['Ordinary base equipment effect record and allocation/activation request endpoints; real enable/copy/33 inheritance execute.',
                        'Valid source/component wrappers, empty invalid-index sentinel at49B0400, prepared control slots0..3, exact source cap15 and initialized retained jump table. Actual slot getter bounds indices below16;1135 selects the supplied empty sentinel.',
                        'Reference cleanup is inert; original parameter/growth math and selector10 execute. Neutral optional AD/AP/keyed/split terms remain from the existing amount fixture.'],
             limits=['Not a universal type0=soul-level rule: valid origin slots deliberately differ. Current overrides, special actor remapping and callback-driven context replacement remain separate.',
                     'No critical/armor/lifesteal/final HP or bounce implementation claim; those use separate packet/consumer evidence.',
                     'No new native memory collection or target call.'])
output = ROOT / 'public/reference/native-equipment/sparkforged-amount.json'
encoded = (json.dumps(proof, indent=2) + '\n').encode()
changed = not output.exists() or output.read_bytes() != encoded
if changed:
    output.write_bytes(encoded)
print(json.dumps(dict(proof=str(output), sha256=sha(encoded), growthFixtures=len(growths), amountFixtures=len(amounts), written=int(changed))))
