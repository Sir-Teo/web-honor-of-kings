#!/usr/bin/env python3
"""Selected Sparkforged flat child's source auxiliary/packet installation.

Reuse original fixture functions without running historical generators.
"""
from pathlib import Path
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
sha = lambda data: hashlib.sha256(data).hexdigest()
seed = ROOT / 'tools/extraction/build_native_equipment_doomsday_packets.py'
namespace = {'__file__': str(seed), '__name__': 'sparkforged_packet_fixtures'}
exec(compile(seed.read_text().split("\nif __name__=='__main__':")[0], str(seed), 'exec'), namespace)
REF = namespace['REF']
program_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
program = json.loads(program_path.read_bytes())
child = next(row for row in program['rows'] if row['combineId'] == 911358)
combine = bytes.fromhex(child['rowBytesHex'])
assert sha(combine) == child['rowSha256']
assert combine[0x39b] == 0 and struct.unpack_from('<4i', combine, 0x158) == (0, 0, 0, 0)
assert struct.unpack_from('<i', combine, 0x5c)[0] == 0

path = REF / 'volume-0/2d0b780ddf900601.bin'
table = path.read_bytes()
assert sha(table) == 'b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
matches = [offset for offset in range(152, len(table), 84) if struct.unpack_from('<I', table, offset)[0] == 911358]
assert len(matches) == 1
offset = matches[0]
raw = table[offset:offset + 84]
coefficients = list(struct.unpack_from('<4i', raw, 4))
assert coefficients == [5000, 5000, 0, 0]
assert raw[0x15] == raw[0x16] == 0
assert struct.unpack_from('<i', raw, 0x1c)[0] == 0
assert struct.unpack_from('<i', raw, 0x28)[0] == -1
assert struct.unpack_from('<i', raw, 0x2c)[0] == 10000
assert struct.unpack_from('<ii', raw, 0x38) == (0, 0)

fixtures = [namespace['fixture'](coefficients, 0, stale) for stale in [0, 0x12345678, -1]]
factors = [namespace['factors'](True, count) for count in [1, 3, 10]]
caps = [namespace['cap_case'](kind, amount, cap=0) for kind in [0, 1, 2] for amount in [7, 80, 140]]
bypass = [namespace['bypass_case'](0, flags) for flags in [0, -1]]

dependencies = []
for relative in ['public/reference/native-equipment/sparkforged-program.json',
                 'public/reference/native-equipment/doomsday-packets.json',
                 'public/reference/native-combat/magical-lifesteal.json']:
    source = ROOT / relative
    dependencies.append(dict(path=relative, sha256=sha(source.read_bytes())))
proof = dict(schemaVersion=1, authority='Exact selected source auxiliary row and original packet-field installation/factor/cap windows. Offline only; no target calls.',
             nativeImage={key: namespace['manifest'][key] for key in ['sourceSha256', 'derivedSha256']}, dependencies=dependencies,
             auxiliary=dict(combineId=911358, tableKey=path.stem, tableSha256=sha(table), byteOffset=offset, bytesHex=raw.hex(), sha256=sha(raw),
                            coefficients=coefficients, criticalMode16=0, categoryOverride28=-1, monsterCap1c=0, extraEffectFactor2c=10000,
                            reductionMode15=0, reduction38=0, minimum3c=0),
             combine=dict(combineId=911358, sourceRowSha256=child['rowSha256'], growthType39b=0, extraParams=[0, 0, 0, 0], rowFade5c=0),
             installationFixtures=fixtures, factorFixtures=factors, capFixtures=caps, bypassFixtures=bypass,
             contract=dict(coefficients='Original present-row windows copy5000/5000/0/0 intoHurt118/11C/120/124 and overwrite stale pooled values. Selected neutral magical consumer therefore has the same50% packet coefficient for prepared execution selector0/1 and>1; effectiveProperty10 and snapshot timing remain separately supplied.',
                           critical='Aux16mode0 selects the existing Property38 critical path, not equipment basic Property6. This is not an unconditional critical disable; neutral38/keyed terms remain an ordinary bridge admission.',
                           caps='Aux1C0 gives no positive kind1 cap; admitted original cap consumer preserves all selected diagnostic amounts. Root target admission is separate from this downstream cap helper.',
                           factors='Selected aux15/38/3C and combine5C arezero. Original factor helpers return duration158=fade154=10000; keep both wrapping integer stages. Parent inherited factor transport has its own source proof.',
                           suppression='Selected ExtraParam2=0 clears cap-bypass bit7. Function33 creation option1 propagating to childHurt138 and suppressing recursive equipment listeners remains the separate existing recursion chain.',
                           category='Presentaux28−1 retains the originating category. Do not substitute a missing-aux default branch.'),
             limits=['Not whole packet execution, target admission, growth selection, amount binding, damage timing or final HP parity.',
                     'Effective magical lifesteal, healing reduction, critical/keyed values and optional observers require explicit current inputs.',
                     'The reused factor fixture supplies selected relevant zero fields; it does not execute full source auxiliary lookup or a whole purchase.',
                     'No new runtime import, native capture or target call.'])
output = ROOT / 'public/reference/native-equipment/sparkforged-packets.json'
encoded = (json.dumps(proof, indent=2) + '\n').encode()
changed = not output.exists() or output.read_bytes() != encoded
if changed:
    output.write_bytes(encoded)
print(json.dumps(dict(proof=str(output), sha256=sha(encoded), fixtures=len(fixtures) + len(factors) + len(caps) + len(bypass), written=int(changed))))
