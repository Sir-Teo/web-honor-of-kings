"""Retain source-bound hero getter arithmetic; recipient/final awards remain separate."""
import json, struct
from build_native_hou_yi_s2_slow import ROOT, REF, sha, data, manifest
from elftools.elf.elffile import ELFFile
from native_hero_reward_amount_fixtures import fixture


def main():
    original = REF / 'recovered/libGameCore-valid.so'
    assert sha(original.read_bytes()) == manifest['sourceSha256']
    with original.open('rb') as f:
        elf = ELFFile(f)
        relocations = {r['r_offset']: r['r_addend'] for section in elf.iter_sections()
                       if section['sh_type'] == 'SHT_RELA' for r in section.iter_relocations()}
    expected_slots = {0x49f1960: 0x2cdf6a0, 0x4acca70: 0x2cdf658,
                      0x4a7de28: 0x26afea4, 0x4a7de48: 0x26b0224,
                      0x4a7de58: 0x26b02d0, 0x4a28260: 0x3ae4714,
                      0x4904168: 0x3ae48cc, 0x4b891d0: 0x3ae48b0,
                      0x4bda208: 0x40cd620, 0x4aedc80: 0x3007258,
                      0x4bb26d0: 0x3d9d99c, 0x4ac8958: 0x2c76c94}
    for slot, target in expected_slots.items(): assert relocations[slot] == target
    assert data(0x49f1968, 8) == bytes(8)  # Nonvirtual member-function this-adjustment.
    path = ROOT / 'public/reference/native-entities/hero-xp-progression.json'
    source = path.read_bytes(); xp = json.loads(source)
    rows = []
    fixtures = []
    for item in xp['current']['selectedRows'][:15]:
        raw = bytes.fromhex(item['rawRowHex']); assert sha(raw) == item['sha256']
        group, level = struct.unpack_from('<II', raw)
        assert group == 1 and level == len(rows) + 1
        base_xp, extra_xp = struct.unpack_from('<ii', raw, 0xc)
        base_gold, extra_gold = struct.unpack_from('<HH', raw, 0x20)
        rows.append(dict(level=level, experience=base_xp, extraExperience=extra_xp,
                         gold=base_gold, extraGold=extra_gold, sourceRowIndex=item['sourceRowIndex'],
                         sourceOffset=item['sourceOffset'], sha256=item['sha256'], rawRowHex=raw.hex()))
        for kind in (0, 1):
            for counts in [(1, 1), (1, 0)]:
                for coefficient in (10000, 13000):
                    fixtures.append(fixture(raw, kind, states=[(0, coefficient, coefficient)], level=level, team_statistics=counts))
    raw = bytes.fromhex(rows[0]['rawRowHex'])
    # Reordered rows force the original state lookup's linear fallback, including negative keys.
    for state in (-3, 2, 19):
        for kind in (0, 1, 2):
            fixtures.append(fixture(raw, kind, state=state, states=[(2, 11000, 12000), (-3, 15000, 17000)]))
    for options in [dict(valid_victim=False), dict(valid_level=False, level=9),
                    dict(valid_manager=False, team_statistics=(1, 0)), dict(team_statistics=(0, 1)),
                    dict(team_statistics=(0xffffffff, 2)), dict(team_statistics=(0, 0))]:
        fixtures.append(fixture(raw, 1, **options))
    for kind in (0, 1, 2): fixtures.append(fixture(None, kind, team_statistics=(1, 0)))
    for coefficient in (-1, -2147483648, 2147483647, 0):
        for kind in (0, 1):
            fixtures.append(fixture(raw, kind, states=[(0, coefficient, coefficient)]))
    edge = bytearray(raw); struct.pack_into('<ii', edge, 0xc, -1, -2147483648)
    fixtures.append(fixture(bytes(edge), 0, team_statistics=(1, 0)))
    ranges = [(0x26afea4, 0x278), (0x26b0224, 0xac), (0x26b02d0, 0x1e4),
              (0x26b08f4, 0x130), (0x2cdf658, 0x48), (0x2cdf6a0, 0xc),
              (0x4529034, 0x140), (0x3ae4714, 0x110), (0x3ae48b0, 0x28),
              (0x40cd620, 0x48), (0x3007258, 0x2c), (0x3d9d99c, 0xe4), (0x2c76c94, 0x38)]
    proof = dict(schemaVersion=1, authority='Original hero amount getter with prepared endpoints; no selected hero allocation or final payout admission.',
                 imageSha256=manifest['derivedSha256'],
                 relocationImageSha256=manifest['sourceSha256'],
                 relocationSlots=[dict(slotRva=hex(a), targetRva=hex(v)) for a,v in expected_slots.items()],
                 dependencies=[dict(url='/reference/native-entities/hero-xp-progression.json', sha256=sha(source))],
                 rows=rows, fixtures=fixtures,
                 code=[dict(rva=hex(a), length=n, bytesHex=data(a,n).hex(), sha256=sha(data(a,n))) for a,n in ranges],
                 consumer=dict(getter='26afea4; 26b08f4 raw ActorType0 calls IncomeProxy first callable.',
                               binding='Prepared default proxy: 4529034 uses member pair49f1960→2cdf6a0→2cdf658, selects IncomeRule entry3, tails4a7de28→26afea4. Config928 branch selection is not observed.',
                               state='Original40cd620 reads valid rawActorType0 controller ref158/160, controller664; original26b0224 searches prepared Rule58 vector by row4, with direct index state>=0 ? state : 7-state and linear fallback.',
                               row='Prepared26b02d0 endpoint receives victim level (fallback1 on invalid level ref) and victim Actor5C. Row0C/10 signed32 XP/extra; row20/22 unsigned16 gold/extra.',
                               math='Unsigned(low32(base*coefficient))/10000, floor. Missing state row defaults10000. Missing level row or invalid kind gives base/extra0. Invalid victim ref returns0.',
                               extra='Original3007258 resolves manager reference; original3d9d99c filters teams by raw6C and sums original2c76c94 member words214. If unsigned32(team1Statistic+team2Statistic)==1, add extra after division with low32 wrap. Statistic meaning and event update ordering remain unbound.'),
                 admission=dict(originalAmountAndStateLookup=True, authenticatedGroup1LevelRows=True,
                                originalStateReaderAndTeamAggregation=True,
                                currentStateRows=False, currentConfig928=False, heroRecipients=False, finalPayout=False, gameChanges=False),
                 limits=['Trace/log endpoints are prepared no-ops; native hooks may alter inputs or output.',
                         'State rows are prepared test values, not authenticated SoulAddition table174. Candidate source73f85da641606be3 remains unbound.',
                         'Current group1 XP rows authenticate captured installed level data; current hero reward callback/mode selection is not observed.',
                         'Recipient switches use retained encrypted data; inferred XOR decoding is not admitted as initialized bytes.',
                         'Game kill rewards remain practice constants until credit, recipient, allocation and downstream modifiers are bound.',
                         'All fixtures execute original ARM64 locally in Unicorn; no target execution, capture, or native payout.'])
    output = ROOT / 'public/reference/native-entities/hero-reward-amount.json'
    content = (json.dumps(proof, indent=2) + '\n').encode()
    if output.exists(): assert output.read_bytes() == content, 'Existing proof differs; use an addendum'
    else: output.write_bytes(content)
    profile = [dict(level=r['level'], experience=r['experience'], extraExperience=r['extraExperience'], gold=r['gold'], extraGold=r['extraGold']) for r in rows]
    module = '// Generated group1 hero amount inputs; allocation and final payouts remain separate.\n'
    module += 'export const NATIVE_HERO_REWARD_SOURCE = ' + json.dumps(dict(url='/reference/native-entities/hero-reward-amount.json', sha256=sha(content)), indent=2) + ' as const;\n'
    module += 'export const NATIVE_HERO_REWARD_ROWS = ' + json.dumps(profile, indent=2) + ' as const;\n'
    target = ROOT / 'src/native-hero-reward-profile.ts'
    if not target.exists() or target.read_text() != module: target.write_text(module)
    print(json.dumps(dict(fixtures=len(fixtures), rows=len(rows), sha256=sha(content))))


if __name__ == '__main__': main()
