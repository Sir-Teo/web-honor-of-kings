#!/usr/bin/env python3
"""Bind selected numerical skill costs to the exact native loader/linker path.

Consumes retained passive bytes only; never invokes a native skill or changes
the emulator. Branches using percent/current energy are retained as boundaries.
"""
import argparse, hashlib, json, sqlite3, struct
from pathlib import Path
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile

p = argparse.ArgumentParser()
p.add_argument('reference', type=Path)
a = p.parse_args()
root = Path(__file__).resolve().parents[2]
runtime = a.reference / 'android-runtime'
recovered = a.reference / 'recovered'
digest = lambda b: hashlib.sha256(b).hexdigest()
def checked(name):
    path = runtime / (name + '.bin')
    data = path.read_bytes()
    receipt = json.loads(path.with_suffix('.bin.json').read_text())
    assert digest(data) == receipt['sha256'] and len(data) == receipt['length']
    assert receipt['pid'] == 3236 and receipt['package'] == 'com.levelinfinite.sgameGlobal.midaspay'
    return data, receipt

pointer, pointer_receipt = checked('skill-cost-table62-pointer')
header, header_receipt = checked('skill-cost-table62-object')
assert int(header_receipt['address'], 16) == (struct.unpack('<Q', pointer)[0] & 0x00ffffffffffffff)
assert struct.unpack_from('<I', header, 0x20)[0] == 62
buffer = struct.unpack_from('<Q', header, 0x30)[0]
length = struct.unpack_from('<I', header, 0x38)[0]
parts, receipts = [], []
for i in range(4):
    data, receipt = checked(f'skill-cost-table62-resident-part{i}')
    assert int(receipt['address'], 16) == buffer + sum(map(len, parts))
    parts.append(data); receipts.append(receipt)
resident = b''.join(parts)
source_path = a.reference / 'volume-0/d98d347e2b0c0ac5.bin'
assert len(resident) == length and resident == source_path.read_bytes()
assert digest(resident) == 'e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'

library = recovered / 'libil2cpp-valid.so'
assert digest(library.read_bytes()) == 'b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86'
disassembler = Cs(CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN)
methods = []
with library.open('rb') as stream:
    elf = ELFFile(stream)
    for name, rva in [('skill-cost-linker-live', 0x6b9cd7c), ('skill-cost-init-live', 0x6b9ccc0), ('skill-cost-loader-live', 0x53f6134)]:
        live, receipt = checked(name)
        assert int(receipt['address'], 16) == 0x714e820000 + rva
        segment = next(s for s in elf.iter_segments() if s['p_type'] == 'PT_LOAD' and s['p_vaddr'] <= rva < s['p_vaddr'] + s['p_filesz'])
        stream.seek(rva - segment['p_vaddr'] + segment['p_offset'])
        assert stream.read(len(live)) == live
        methods.append({'rva': hex(rva), 'receipt': receipt, 'sourceBytesEqual': True,
                        'instructions': [{'rva': hex(i.address), 'bytes': i.bytes.hex(), 'operation': i.mnemonic + ' ' + i.op_str} for i in disassembler.disasm(live, rva)]})
operations = {m['rva']: {i['operation'] for i in m['instructions']} for m in methods}
assert {'ldrb w8, [x20, #0x176]', 'ldr w8, [x20, #0x178]', 'ldr w9, [x20, #0x17c]', 'sub w10, w19, #1', 'madd w0, w9, w10, w8'} <= operations['0x6b9cd7c']
assert {'mov w0, #0x3e', 'mov w2, #0x440'} <= operations['0x53f6134']
assert 'add x0, x19, #0x30' in operations['0x6b9ccc0']

slots = sqlite3.connect(recovered / 'runtime-pointer-slots.sqlite')
method_map = sqlite3.connect(recovered / 'native-method-map.sqlite')
assert slots.execute('select target_rva from slots where slot_rva=?', (0xe99b348,)).fetchone()[0] == 0x53f6134
assert method_map.execute('select type_name,name from methods where rva=?', (0x53f6134,)).fetchone() == ('skillDatabin', 'FindByKey')
assert method_map.execute('select type_name,name from methods where rva=?', (0x6b9cd7c,)).fetchone() == ('SkillLinker', 'SkillEnergyCost')
offset_path = root / 'public/reference/native-roster/field-offset-validation.json'
offsets = next(t for t in json.loads(offset_path.read_text())['types'] if t['type'] == 'ResSkillCfgInfo')
for field, offset in [('bAutoEnergyCost', 324), ('bEnergyCostType', 325), ('bEnergyCostCalcType', 326), ('iEnergyCost', 328), ('iEnergyCostGrowth', 332)]:
    row = next(f for f in offsets['fields'] if f['field'] == field)
    assert row['tdrOffset'] == offset and row['registeredOffset'] == offset + 8

roster_path = root / 'public/reference/native-roster/roster.json'
roster = json.loads(roster_path.read_text())
selected = {}
for hero in [166, 142, 169]:
    for skill_index in [1, 2, 3]:
        skill_id = hero * 100 + skill_index * 10
        row = next(s for s in roster['skills'] if s['id'] == skill_id)
        source = row['source']; assert source['tableKey'] == 'd98d347e2b0c0ac5' and source['stride'] == 1088
        offset = source['byteOffset']
        flags = list(resident[offset + 324:offset + 327])
        base, growth = struct.unpack_from('<ii', resident, offset + 328)
        assert flags == [0, 0, 0]
        assert base == row['raw']['iEnergyCost'] and growth == row['raw']['iEnergyCostGrowth']
        selected[skill_id] = {'baseCost': base, 'growthPerRank': growth, 'autoCost': flags[0], 'energyType': flags[1], 'calculationType': flags[2], 'source': source}

result = {'schemaVersion': 1, 'authority': 'Named native loader, exact retained/passive table equality and bounded original linker instructions; no skill invocation',
          'sourceTable': {'id': 62, 'key': 'd98d347e2b0c0ac5', 'sha256': digest(resident), 'size': length, 'recordSize': 1088, 'sourcePath': str(source_path)},
          'resident': {'pointer': pointer_receipt, 'object': header_receipt, 'parts': receipts}, 'methods': methods,
          'registeredOffsetsSha256': digest(offset_path.read_bytes()), 'rosterSha256': digest(roster_path.read_bytes()),
          'skills': selected, 'path': ['SkillLinker.Init passes this+0x30 as output buffer to slot0xe99b348 → named skillDatabin.FindByKey0x53f6134.',
                                      'Named loader passes tableID62 and copies1088 bytes; the retained table matches every resident byte.',
                                      'SkillEnergyCost checks ActorLinker.ValueLinkerComponent.ShouldCostEnergy, otherwise returns0.',
                                      'Numerical calculationType0 reads cfg+326/+328/+332 and returns baseCost + growth*(rank-1) with integer arithmetic.'],
          'limits': ['This is the original linker/ordinary numerical cost branch, not observation of an active skill cast.',
                     'Battle cost modifiers, multi-stage costs/refunds, dispatch timing, server/patch overrides and percent/current-energy branches remain separate.',
                     'Configured resource classes for the three heroes are proved separately in native-equipment/energy-factory.json.',
                     'Code/meta match APK.6; startup resource patch.7 was present. Only this specifically compared table is asserted equal.']}
out = root / 'public/reference/native-skills/energy-cost-profile.json'
out.write_text(json.dumps(result, indent=2) + '\n')
module = '// Generated by tools/extraction/build_native_skill_energy_profile.py. Ordinary numerical linker costs only.\n'
module += 'export const NATIVE_SKILL_ENERGY = ' + json.dumps(selected, separators=(',', ':')) + ' as const;\n'
module += 'export const NATIVE_SKILL_ENERGY_SOURCE = ' + json.dumps({'proofUrl': '/reference/native-skills/energy-cost-profile.json', 'proofSha256': digest(out.read_bytes()), 'tableSha256': digest(resident)}) + ' as const;\n'
module += '''/** Original calculationType0. The caller supplies the resource-context predicate. */
export function nativeSkillEnergyCost(skillId: number, rank: number, shouldCostEnergy = true): number {
  const row = (NATIVE_SKILL_ENERGY as Record<number, { baseCost: number; growthPerRank: number }>)[skillId];
  if (!row) throw new Error(`Unresolved native skill energy cost ${skillId}`);
  if (!Number.isInteger(rank) || rank < 1 || rank > 6) throw new Error('Native skill rank1..6 required');
  return shouldCostEnergy ? row.baseCost + row.growthPerRank * (rank - 1) : 0;
}
'''
(root / 'src/native-skill-energy.ts').write_text(module)
print(json.dumps({'output': str(out), 'skills': len(selected), 'nativeTable': 62, 'residentEqualsSource': True}))
