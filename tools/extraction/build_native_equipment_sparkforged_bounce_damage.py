#!/usr/bin/env python3
"""Prepared bounce-child growth/amount and exact auxiliary-body equality.

Offline only. Origin transport fragments prove selected copies, not a whole
mark/bounce scheduler or full accepted child-context construction.
"""
from pathlib import Path
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT.parent / 'hok-reference'
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def build():
    seed = ROOT / 'tools/extraction/build_native_equipment_sparkforged_amount.py'
    scope = {'__file__': str(seed), '__name__': 'sparkforged_bounce_amount_setup'}
    # This prefix defines the type0 fixture and validates its source inputs;
    # it does not run any generator output writes.
    exec(compile(seed.read_text().split('\ngrowths =')[0], str(seed), 'exec'), scope)
    source_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
    program = json.loads(source_path.read_bytes())
    child = next(row for row in program['rows'] if row['combineId'] == 911352)
    row = bytes.fromhex(child['rowBytesHex'])
    assert sha(row) == child['rowSha256'] and row[0x39b] == 0
    fn = child['functions'][0]
    assert fn['type'] == 1 and fn['parameters'] == [10, 1600000] + [0] * 17
    assert fn['growth'] == [0, 171429] + [0] * 17
    growth = lambda level, origin=1135: scope['growth_fixture'](level, origin=origin, base=1600000, growth=171429)
    growths = [growth(level) for level in range(1, 17)]
    growths += [growth(level, origin=origin) for origin in [0, 2, 16] for level in [1, 8, 15]]
    amounts = [scope['namespace']['amount_case'](10, case['resolvedParam1'], 1000, 900, 1) for case in growths]
    assert [case['selector10Baseline'] for case in growths[:16]] == [160, 177, 194, 211, 228, 245, 262, 280, 297, 314, 331, 348, 365, 382, 400, 400]
    auxiliary_path = REF / 'volume-0/2d0b780ddf900601.bin'
    auxiliary = auxiliary_path.read_bytes()
    assert sha(auxiliary) == 'b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
    selected = []
    for cid in [911352, 911358]:
        offsets = [o for o in range(152, len(auxiliary), 84) if struct.unpack_from('<i', auxiliary, o)[0] == cid]
        assert len(offsets) == 1
        offset = offsets[0]; raw = auxiliary[offset:offset + 84]
        selected.append(dict(combineId=cid, byteOffset=offset, bytesHex=raw.hex(), sha256=sha(raw)))
    assert bytes.fromhex(selected[0]['bytesHex'])[4:] == bytes.fromhex(selected[1]['bytesHex'])[4:]
    from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X9, UC_ARM64_REG_X19, UC_ARM64_REG_X20, UC_ARM64_REG_X21
    transports = []
    for origin in [1135, 0, 16]:
        v = scope['VM']()
        source, handle, mark, use, execution, child_context = range(0x200000, 0x206000, 0x1000)
        v.w(source + 0x224, origin); v.q(handle, source)
        # Execution clone shared by mark initialization and HitTrigger child
        # context copy: scalar origin field only, with exact supplied holders.
        v.code(0x2f8f658, 12); v.reg(UC_ARM64_REG_X20, handle); v.reg(UC_ARM64_REG_X19, mark)
        v.start(0x2f8f658, 0x2f8f664)
        v.q(handle, mark)
        # Mark spawn copies the triggering Execution224 into fresh SUC+C8.
        v.code(0x2ebac60, 12); v.reg(UC_ARM64_REG_X21, handle); v.reg(UC_ARM64_REG_X9, use)
        v.start(0x2ebac60, 0x2ebac6c)
        # UseContext's category54 and originC8 occupy different fields.
        v.w(use + 0x54, 16)
        v.q(handle, use); v.code(0x2f8f0e4, 12)
        v.reg(UC_ARM64_REG_X19, handle); v.reg(UC_ARM64_REG_X20, execution)
        v.start(0x2f8f0e4, 0x2f8f0f0)
        v.q(handle, execution); v.reg(UC_ARM64_REG_X20, handle); v.reg(UC_ARM64_REG_X19, child_context)
        v.start(0x2f8f658, 0x2f8f664)
        transports.append(dict(inputOrigin=origin, clonedMarkExecution224=v.read(mark + 0x224),
                               markUseC8=v.read(use + 0xc8), markUseCategory54=v.read(use + 0x54),
                               markExecution224=v.read(execution + 0x224), hitTriggerChildExecution224=v.read(child_context + 0x224)))
    assert all(all(case[key] == case['inputOrigin'] for key in ['clonedMarkExecution224', 'markUseC8', 'markExecution224', 'hitTriggerChildExecution224']) for case in transports)
    data = scope['data']
    dependencies = []
    for name in ['sparkforged-program.json', 'sparkforged-amount.json', 'sparkforged-packets.json']:
        path = ROOT / 'public/reference/native-equipment' / name
        dependencies.append(dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes())))
    return dict(schemaVersion=1,
                authority='Exact original911352 magical selector10 row, original prepared type0 growth/amount execution, scalar origin-copy windows and auxiliary-body equality. No target calls.',
                dependencies=dependencies, source=child,
                auxiliary=dict(tableKey=auxiliary_path.stem, tableSha256=sha(auxiliary), stride=84, rows=selected,
                               identicalBytesExcludingId=True,
                               contract='All80 bytes after ID match the integrated flat911358 auxiliary row; its selected coefficients5000/5000, critical mode0, category override−1 and neutral cap/fade fields are shared.'),
                growthFixtures=growths, amountFixtures=amounts, originCopyFixtures=transports,
                code=[dict(name=name, rva=hex(address), length=length, bytesHex=data(address, length).hex(), sha256=sha(data(address, length)))
                      for name, address, length in [('Execution clone origin224', 0x2f8f658, 12),
                                                   ('Mark spawn origin224 to SUC C8', 0x2ebac60, 12),
                                                   ('SUC C8 to Execution224', 0x2f8f0e4, 12)]],
                fixtureContract=dict(targetCalls=0,
                    actual=['Original parameter/growth workers with actual type0 source-slot lookup and configured soul cap15.',
                            'Original selector10 amount calculation with supplied neutral optional terms.',
                            'Exact scalar origin-copy instruction windows with prepared holders/registers.'],
                    endpoints=['Invalid-index slot sentinel is empty; control slots0..3 have ranks8/4/6/3.',
                               'Source/receiver wrappers and cleanup remain the existing bounded amount-fixture endpoints.',
                               'Origin copies are independently composed fragments; full context construction, observers and branch eligibility do not execute.']),
                limits=['Origin1135 remains a prepared ordinary equipment-chain admission. Scalar copies alone do not prove the complete actual context graph through P2, Instant33 and Bounce target dispatch.',
                        'For admitted origin1135/missing slot and neutral layer1, source levels1/2/8/15 produce160/177/280/400 before critical/armor/final output. Valid-slot controls deliberately differ.',
                        'Auxiliary equality does not prove actual bounce hit count, admission, request timing, flag inheritance, effective critical/lifesteal totals or final HP.',
                        'No true-damage911353 route is authorized by this proof. Browser bounce integration remains unimplemented.'])


if __name__ == '__main__':
    result = build()
    output = ROOT / 'public/reference/native-equipment/sparkforged-bounce-damage.json'
    encoded = (json.dumps(result, indent=2) + '\n').encode()
    written = not output.exists() or output.read_bytes() != encoded
    if written:
        output.write_bytes(encoded)
    print(json.dumps(dict(proof=str(output), sha256=sha(encoded), growthFixtures=25, amountFixtures=25, written=int(written))))
