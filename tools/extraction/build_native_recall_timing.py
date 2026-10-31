#!/usr/bin/env python3
"""Bounded offline Recall timing evidence; never accesses a live process."""
import hashlib
import json
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REFERENCE = Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0, str(REFERENCE / 'recovered/angela-s3-particle-transform'))
from core_code import data, dis, rel
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X30, UC_ARM64_REG_SP


def check_map(literal, subtype):
    """Execute the retained CheckMapSubTypeTick callback with synthetic state."""
    uc = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    mapped = set()

    def put(address, value):
        for page in range(address & ~4095, (address + len(value) + 4095) & ~4095, 4096):
            if page not in mapped:
                uc.mem_map(page, 4096)
                mapped.add(page)
        uc.mem_write(address, value)

    def q(address, value):
        put(address, struct.pack('<Q', value))

    put(0x2aa4934, data(0x2aa4934, 0xb4))
    put(0x36a53d0, data(0x36a53d0, 8))
    q(0x49afff0, 0x10000000)
    q(0x4b370f8, rel[0x4b370f8])
    q(0x10000000, 0x10001000)
    q(0x10001000, 0x10002000)
    q(0x10002000 + 0x400, 0x10003000)
    put(0x10003000, bytes(0x200))
    put(0x10003000 + 0x158, struct.pack('<I', subtype))
    q(0x10004010, 0x10005000)
    put(0x10005000, bytes(0x100))
    put(0x10005048, struct.pack('<I', literal))
    put(0x10010000, bytes(0x10000))
    put(0x10020000, bytes(4))
    uc.reg_write(UC_ARM64_REG_X0, 0x10004000)
    uc.reg_write(UC_ARM64_REG_SP, 0x1001f000)
    uc.reg_write(UC_ARM64_REG_X30, 0x10020000)
    uc.emu_start(0x2aa4934, 0x10020000, count=1000)
    return uc.reg_read(UC_ARM64_REG_X0)


def main():
    mode_path = ROOT / 'public/reference/native-combat/structure-counter-mode.json'
    mode = json.loads(mode_path.read_bytes())
    policy_path = ROOT / 'public/reference/native-camera/level-table-policy.json'
    policy = json.loads(policy_path.read_bytes())
    jump = bytes.fromhex(mode['capture']['selectorJump']['hex'])
    assert 0x36a7e18 + jump[0] * 4 == 0x36a7e18
    assert rel[0x49b1658] == 0x4b2ffd8
    assert mode['capture']['staticTable']['tableId'] == 4
    assert mode['capture']['staticTable']['fullResidentEquality']
    common = next(t for t in policy['fieldOffsetProof'] if t['type'] == 'ResDT_LevelCommonInfo')
    field = next(f for f in common['fields'] if f['rawOffset'] == 0x130)
    assert field['name'] == 'dwFinDramaID'
    decoded = json.loads((REFERENCE / 'recovered/camera-pvp-decoded.json').read_bytes())['ResAcntBattleLevelInfo']
    source = (REFERENCE / 'volume-0' / (decoded['sourceKey'] + '.bin')).read_bytes()
    assert hashlib.sha256(source).hexdigest() == mode['capture']['staticTable']['sourceSha256']
    map_cases = []
    for i, row in enumerate(decoded['rows']):
        start = 152 + i * 1048
        value = struct.unpack_from('<I', source, start + 8 + 0x130)[0]
        assert value == row['stLevelCommonInfo'][field['name']]
        assert check_map(1, value) & 1 == 0
        map_cases.append(dict(mapId=row['dwMapId'], sourceRow=i, sourceByteOffset=start,
                              sourceCommonOffset=8, sourceFieldOffset=0x130,
                              sourceValue=value, nativePredicate=False,
                              rowBytesHex=source[start:start+1048].hex(),
                              rowSha256=hashlib.sha256(source[start:start+1048]).hexdigest()))
    selected_map = next(r for r in map_cases if r['mapId'] == 20011)
    assert selected_map['sourceValue'] == 0
    cases = []
    for literal in range(5):
        for subtype in [0, 1, 4, 7, 21, 29, 31]:
            result = check_map(literal, subtype)
            expected = (literal, subtype) in [(1, 29), (2, 21), (3, 31)]
            assert bool(result & 1) == expected
            cases.append(dict(literal=literal, runtimeSubtype=subtype,
                              result=hex(result), predicate=bool(result & 1)))
    ranges = {
        'checkMapPredicate': (0x2aa4934, 0xb4),
        'runtimeConfigGetter': (0x36a53d0, 8),
        'modifySpeedEnter': (0x2ae575c, 0x278),
        'modifySpeedLeave': (0x2ae59f8, 0x9c),
        'modifySpeedBindProperty': (0x2ae5b4c, 0x50),
        'actionMultiplyRate': (0x2d28608, 0xb0),
        'progressBarEnter': (0x2e619ec, 0x258),
        'progressBarLeave': (0x2e61c74, 0xf8),
        'progressBarProcess': (0x2e61d9c, 0x58),
        'sourceSubtypeCopy': (0x36a642c, 0x10),
        'sourceContextArguments': (0x36a62bc, 0x28),
        'mapSelector': (0x36a7de4, 0x1f0),
        'selectedPairForwarded': (0x36a88f8, 0x28),
    }
    proof = {
        'authority': 'Retained native executable, relocations, and offline Unicorn synthetic-state probes; no live process access or native slot observation.',
        'generator': {'path': str(Path(__file__).relative_to(ROOT)), 'sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest()},
        'nativeSource': {'path': str(REFERENCE / 'recovered/gamecore-live-executable/libGameCore-live-code.so'), 'sha256': hashlib.sha256((REFERENCE / 'recovered/gamecore-live-executable/libGameCore-live-code.so').read_bytes()).hexdigest()},
        'sourceTable': {'key': decoded['sourceKey'], 'sha256': hashlib.sha256(source).hexdigest(), 'recordSize': 1048, 'recordCount': len(map_cases)},
        'dependencies': [{'path': str(p.relative_to(ROOT)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in [mode_path, policy_path]],
        'source': {'path': '/RawAssets/Shared/Prefab_Characters/Prefab_Hero/commonresource/Back.bytes', 'key': 'ba7030b748943cce', 'track1Literal': 1, 'track2Literal': 11667, 'track2Condition': 'track1 true', 'channelRawMs': 7000},
        'predicate': {'literal1RequiresRuntimeSubtype': 29, 'runtimeFieldOffset': 'config object +0x158; getter returns object+0x10, callback reads +0x148', 'cases': cases},
        'configuredMaps': map_cases,
        'preparedMap20011': selected_map,
        'sourceField': field,
        'sourceContextJoin': 'Existing captured selector kind1 ->36a7e18, alias49b1658->4b2ffd8->table4 with full resident equality. Selector returns common=row+8 and gameplay=row+2b0.36a8914 forwards common to initializer36a62bc;36a642c copies common+130 into context+148.36a53d0 returns context object+10; CheckMap callback reads that inner context+148.',
        'speed': {'enterPair': [11667, 10000], 'leavePair': [10000, 11667], 'setter': '0x2d28608 multiplies Action+0x110/+0x118 by pair components and reduces by GCD; restores using reciprocal', 'conditionalBranchSelectionForMap20011': False, 'preparedKind1Clock': 'Authored input kind1/map20011 supplies subtype0; literal1 predicate false, so this11667 multiplier is not selected. Channel ends at7000 action milliseconds under existing ordinary action clock.'},
        'progressBar': {'enter': 'target handle validation; notification operation1 receives current frame/time, event+0x34 duration, template properties1/2, target handle', 'process': 'notification operation3 receives callback argument w2', 'leave': 'target flag false and notification operation2', 'label': 'Source string Back_Skill; registered property name and concrete UI rendering unresolved'},
        'limits': ['Configured kind1/map20011 binding does not assert an observed active ordinary PvP instance or exclude caller overrides.', 'The registered field is named dwFinDramaID; no speculative semantic rename to battle subtype or weal subtype.', 'No native active Recall slot, visible progress bar, notification subscriber, or minimap behavior observed.'],
        'code': {name: {'rva': hex(a), 'bytes': n, 'sha256': hashlib.sha256(data(a,n)).hexdigest(), 'bytesHex': data(a,n).hex(), 'disassembly': dis(a,n)} for name,(a,n) in ranges.items()},
    }
    out = ROOT / 'public/reference/native-combat/recall-timing.json'
    out.write_text(json.dumps(proof, indent=2) + '\n')
    print(f'{out}: {len(cases)} native synthetic-state predicate cases passed')


if __name__ == '__main__':
    main()
