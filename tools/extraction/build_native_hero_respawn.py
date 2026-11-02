"""Source Map20011 normal hero duration; prepared endpoints, no live death claim."""
import json, struct
from elftools.elf.elffile import ELFFile
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT, REF, sha, data, manifest


def fixture(raw, level=1, base=15000, dead_control=False):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for a, n in [(0x35a4000, 4096), (0x358b000, 4096), (0x3596000, 4096),
                 (0x260c000, 4096), (0x49af000, 4096), (0x4b37000, 4096),
                 (0x4a73000, 4096), (0x4bda000, 4096), (0x4b2a000, 4096),
                 (0x4d65000, 4096), (0x10000000, 0x20000), (0x11000000, 4096)]:
        u.mem_map(a, n)
    for a, n in [(0x35a4814, 0x100), (0x358b0a4, 0x80), (0x3596f70, 0x14),
                 (0x260c674, 0x54), (0x260c6c8, 0x54), (0x260c71c, 0x60)]:
        u.mem_write(a, data(a, n))
    def q(a, v): u.mem_write(a, struct.pack('<Q', v))
    def w(a, v): u.mem_write(a, struct.pack('<I', v & 0xffffffff))
    # Prepared root, manager, context, HeroControler, ActorRoot and valid level reference.
    for a, v in [(0x49afff0, 0x10000000), (0x10000000, 0x10001000),
                 (0x10001000, 0x10002000), (0x10002400, 0x10003000),
                 (0x100023b8, 0x10004000), (0x100040e8, 0x10005000),
                 (0x10006000, 0x10007000), (0x10007130, 0x35a4814),
                 (0x10006010, 0x10008000), (0x100080c8, 0x10009000),
                 (0x10008158, 0x10006000), (0x10008188, 0x1000a000),
                 (0x1000a078, 0x1000b000), (0x4a73c48, 0x260c674),
                 (0x4a73c58, 0x260c6c8), (0x4a73c68, 0x260c71c),
                 (0x4b2ae90, 0x3596f70)]: q(a, v)
    w(0x1000308c, base); w(0x10003090, 1); w(0x1000805c, 169)
    w(0x1000a080, 7); w(0x1000b00c, 7); w(0x4d65c38, 15)
    u.mem_write(0x100090c4, bytes([int(dead_control)]))
    u.mem_write(0x1000c000, raw)
    endpoints = {0x11000000: 'context', 0x11000004: 'row', 0x11000008: 'level'}
    for a in endpoints: u.mem_write(a, bytes.fromhex('c0035fd6'))
    for a, v in [(0x4b370f8, 0x11000000), (0x4a73cf8, 0x11000004),
                 (0x4bdadb0, 0x11000008)]: q(a, v)
    calls = []
    def hook(c, a, n, d):
        name = endpoints.get(a)
        if name == 'context': c.reg_write(UC_ARM64_REG_X0, 0x10003010)
        elif name == 'level': c.reg_write(UC_ARM64_REG_W0, level)
        elif name == 'row':
            calls.append([c.reg_read(UC_ARM64_REG_W1), c.reg_read(UC_ARM64_REG_W2), c.reg_read(UC_ARM64_REG_W3)])
            c.reg_write(UC_ARM64_REG_X0, 0x1000c000)
    u.hook_add(UC_HOOK_CODE, hook)
    for r, v in [(UC_ARM64_REG_SP, 0x1001fff0), (UC_ARM64_REG_X0, 0x10006000),
                 (UC_ARM64_REG_LR, 0x11000ff0)]: u.reg_write(r, v)
    u.emu_start(0x358b0a4, 0x11000ff0, count=2000)
    assert u.reg_read(UC_ARM64_REG_PC) == 0x11000ff0
    result = u.reg_read(UC_ARM64_REG_W0)
    coefficient = struct.unpack_from('<i', raw, 48 if dead_control else 44)[0]
    assert result == base * coefficient // 10000
    assert calls == [[1, 1, 169], [1, 1, 169]]
    return dict(sourceRowIndex=struct.unpack_from('<I', raw, 8)[0] // 30000 - 1,
                level=level, baseMilliseconds=base, deadControl=dead_control, resultMs=result,
                lookupArguments=calls, originalHeroAndOuterGetter=True, endpointsPrepared=True)


def main():
    original = REF / 'recovered/libGameCore-valid.so'
    assert sha(original.read_bytes()) == manifest['sourceSha256']
    with original.open('rb') as f:
        rel = {r['r_offset']: r['r_addend'] for s in ELFFile(f).iter_sections()
               if s['sh_type'] == 'SHT_RELA' for r in s.iter_relocations()}
    slots = {0x48af930: 0x35a4914, 0x4b2ba58: 0x35a4814,
             0x4b2a4a0: 0x358b0a4, 0x4b2ae90: 0x3596f70,
             0x4a73c48: 0x260c674, 0x4a73c58: 0x260c6c8, 0x4a73c68: 0x260c71c,
             0x4b370f8: 0x36a53d0, 0x4b2a480: 0x358b088, 0x4b2a490: 0x358b090,
             0x4b2a170: 0x3586cd0, 0x4a49f50: 0x22c355c}
    for a, v in slots.items(): assert rel[a] == v
    previous = ROOT / 'public/reference/native-entities/passive-battle-gold.json'
    passive = json.loads(previous.read_text())
    table = (REF / 'volume-0/49b9dd387b5b765b.bin').read_bytes()
    assert sha(table) == passive['table']['sourceSha256']
    rows = []
    for i in range(struct.unpack_from('<I', table, 24)[0]):
        raw = table[152+i*76:152+(i+1)*76]
        assert struct.unpack_from('<i', raw, 52)[0] == 0
        if struct.unpack_from('<I', raw)[0] != 1 or raw[4] != 1: continue
        threshold, para2 = struct.unpack_from('<II', raw, 8)
        normal, controlled, level = struct.unpack_from('<iii', raw, 44)
        assert para2 == level == raw[72] == 0
        rows.append(dict(sourceRowIndex=i, thresholdMs=threshold, normalRate=normal,
                         deadControlRate=controlled, rawHex=raw.hex(), sha256=sha(raw)))
    assert len(rows) == 70
    assert [r['thresholdMs'] for r in rows] == [30000*(i+1) for i in range(70)]
    maps = (REF / 'volume-0/2bacdc9d1922ec69.bin').read_bytes()
    assert sha(maps) == passive['sourceMode']['sha256']
    map_row = maps[152+7*1048:152+8*1048]
    assert struct.unpack_from('<I', map_row)[0] == 20011
    assert struct.unpack_from('<i', map_row, 8+632)[0] == 0
    assert struct.unpack_from('<I', map_row, 688+220)[0] == 1
    fixtures = [fixture(bytes.fromhex(r['rawHex']), level, dead_control=controlled)
                for r in rows for level in (1, 15) for controlled in (False, True)]
    ranges = [(0x35a4814, 0x100), (0x35a4914, 0xc), (0x358b0a4, 0x80),
              (0x3596f70, 0x14), (0x260c674, 0x54), (0x260c6c8, 0x54),
              (0x260c71c, 0x60), (0x36a6344, 0x28), (0x36a65c8, 8),
              (0x36a53d0, 8), (0x2a1c708, 0x14), (0x358b088, 8),
              (0x358b090, 0x14), (0x3598384, 0x18), (0x32fbe78, 0x22c),
              (0x35a3030, 0x60), (0x3585c3c, 0x24), (0x3586ce4, 0x20),
              (0x35871f8, 0xc), (0x35872e4, 0x3c), (0x22c358c, 0x18),
              (0x3587560, 0x1c), (0x35875d8, 0x10)]
    proof = dict(schemaVersion=1, scope='Prepared source Map20011 ordinary hero initial respawn duration; browser lifecycle remains explicit.',
                 imageSha256=manifest['derivedSha256'], relocationImageSha256=manifest['sourceSha256'],
                 dependencies=[dict(url='/reference/native-entities/passive-battle-gold.json', sha256=sha(previous.read_bytes())),
                               dict(url='/reference/native-entities/minion-economy-level-policy.json', sha256=sha((ROOT/'public/reference/native-entities/minion-economy-level-policy.json').read_bytes()))],
                 sourceMode=dict(mapId=20011, rowIndex=7, sha256=sha(map_row), commonReviveTime=0,
                                 defaultBaseMs=15000, dynamicId=1, currentInstalled=False),
                 rows=rows, fixtures=fixtures,
                 relocationSlots=[dict(slotRva=hex(a), targetRva=hex(v)) for a,v in slots.items()],
                 code=[dict(rva=hex(a), length=n, bytesHex=data(a,n).hex(), sha256=sha(data(a,n))) for a,n in ranges],
                 consumer=dict(context='36a62bc commonInfo+278 positive override else15000 → LevelContext8C; gameplay+DC →90. Getter36a53d0 returnscontext+10.',
                               hero='HeroControler virtual130→35a4814 selects normal260c674 unless staticC4 or controller3B4. Signed64(base*row2C)/10000 truncation. Level contribution260c71c row34 is0 in all6617 source rows.',
                               selection='Existing original260ce68 type1 selector uses strictly preceding threshold, clamped first/last. Exact60000 selects first row;60001 selects second. ManagerF0 caller clock; no interpolation.',
                               defaults='Hero ctor35a3030 calls3585968 then installsVT48af800. Base constructor calls4b2a170→3586cd0. Reset clears3B4 at35875e0; helper22c3598 clears3D5/3D6 via(this+3B8)+1D. Reset3587574 zeroes5D4 through(this+529)+AB. Later writes remain separate.',
                               outer='358b0a4 uses virtual130 when flags3D5/3D6 false; otherwise fixed3B8. Applies3596f70 reduction5D4 capped10000. Prepared ordinary flags/reduction0 preserve inner amount.',
                               deadEntry='3598384 calls computed getter and stores3B0 at3598398. Raw cooldown getter358b088 reads3B0. Named GetReviveTimeNode32fbe78 calls computed getter4b2a4a0.'),
                 limits=['No live mode, death, countdown or respawn observed. Original getter execution is local Unicorn with prepared refs, row lookup and level endpoints.',
                         'Browser explicitly prepares source Map20011 dynamicID1, no actor remap, static/controller dead-control false, flags3D5/3D6 false and reduction5D4=0. This does not infer current native modifier state.',
                         'Native timer scheduling, HP0/death admission, special revive modes and spawn cleanup remain separate; Game retains its existing browser lifecycle.',
                         'Source rows are authoritative; generated delivery contains only normal rates. No hero reward changes.'])
    out = ROOT / 'public/reference/native-entities/hero-respawn-duration.json'
    content = (json.dumps(proof, indent=2)+'\n').encode()
    if out.exists(): assert out.read_bytes() == content, 'Retained proof differs'
    else: out.write_bytes(content)
    print(json.dumps(dict(rows=len(rows), fixtures=len(fixtures), sha256=sha(content))))


if __name__ == '__main__': main()
