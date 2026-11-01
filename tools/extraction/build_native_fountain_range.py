"""Original unshaped AreaEventTrigger world point-query kernel; offline only."""
from pathlib import Path
import hashlib
import json
import struct
import sys
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2, UC_ARM64_REG_X3, UC_ARM64_REG_X4, UC_ARM64_REG_X5, UC_ARM64_REG_SP, UC_ARM64_REG_LR, UC_ARM64_REG_W0

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0, str(REF / 'recovered/angela-s3-particle-transform'))
from core_code import data, rel, b
sha = lambda value: hashlib.sha256(value).hexdigest()

def fixture(center, candidates, limit=40):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for addr, size in [(0x36f7000, 0x2000), (0x4b36000, 0x1000), (0x49af000, 0x1000), (0x100000, 0x1000), (0x200000, 0x60000), (0x300000, 0x10000)]:
        u.mem_map(addr, size)
    u.mem_write(0x36f7e20, data(0x36f7e20, 0x284))
    q = lambda addr, value: u.mem_write(addr, struct.pack('<Q', value))
    w = lambda addr, value: u.mem_write(addr, struct.pack('<I', value & 0xffffffff))
    ret, accept, position = 0x100000, 0x100010, 0x100020
    for addr in [ret, accept, position]:
        u.mem_write(addr, bytes.fromhex('c0035fd6'))
    for addr, value in [(0x49afff0, 0x200000), (0x200000, 0x201000), (0x201000, 0x202000),
        (0x202388, 0x203000), (0x203030, 0x204000), (0x205000, 0x206000), (0x4b36358, accept), (0x20b090, position)]:
        q(addr, value)
    w(0x20304c, len(candidates)); w(0x205008, 7); w(0x20600c, 7)
    for axis, value in enumerate(center):
        w(0x207000 + 4 * axis, value)
    handles = {}
    for i, candidate in enumerate(candidates):
        actor = 0x210000 + 0x1000 * i
        q(0x204000 + i * 24, actor); w(0x204008 + i * 24, i + 10)
        w(actor + 8, 1); w(actor + 0xc, i + 10)
        q(actor + 0x250, actor + 0x400); q(actor + 0x400, 0x20b000); q(actor + 0x460, actor + 0x500)
        for axis, value in enumerate(candidate['point']):
            w(actor + 0x500 + axis * 4, value)
        handles[0x204000 + i * 24] = candidate.get('filterAccepted', True)
    def hook(cpu, addr, size, user):
        if addr == accept:
            cpu.reg_write(UC_ARM64_REG_W0, int(handles[cpu.reg_read(UC_ARM64_REG_X1)]))
        elif addr == position:
            cpu.reg_write(UC_ARM64_REG_X0, struct.unpack('<Q', cpu.mem_read(cpu.reg_read(UC_ARM64_REG_X0) + 0x60, 8))[0])
    u.hook_add(UC_HOOK_CODE, hook)
    for reg, value in [(UC_ARM64_REG_X0, 0), (UC_ARM64_REG_X1, 0x207000), (UC_ARM64_REG_X2, 6000),
        (UC_ARM64_REG_X3, 0x208000), (UC_ARM64_REG_X4, limit), (UC_ARM64_REG_X5, 0x205000),
        (UC_ARM64_REG_SP, 0x30ff00), (UC_ARM64_REG_LR, ret)]:
        u.reg_write(reg, value)
    u.emu_start(0x36f7e20, ret, count=100000)
    count = u.reg_read(UC_ARM64_REG_W0)
    selected = [(struct.unpack('<Q', u.mem_read(0x208000 + i * 24, 8))[0] - 0x210000) // 0x1000 for i in range(count)]
    return dict(center=center, radiusRaw=6000, candidates=candidates, queryLimit=limit, selectedIndices=selected)

if __name__ == '__main__':
    identity = json.loads((REF / 'recovered/gamecore-live-executable/manifest.json').read_bytes())
    assert sha(b) == identity['derivedSha256']
    assert rel[0x4b3ad00] == 0x36f7e20 and rel[0x4b36358] == 0x368fdc4
    cases = [fixture([0, 800, 0], [dict(point=p)]) for p in [[5999, 0, 0], [6000, 0, 0], [-5999, 0, 0], [-6000, 0, 0],
        [3600, 0, 4800], [3599, 0, 4800], [0, 2147483647, 0], [6001, 800, 0]]]
    cases += [fixture([2147483647, 0, 0], [dict(point=[-2147483648, 0, 0])]),
        fixture([0, 0, 0], [dict(point=[0, 0, 0], filterAccepted=False), dict(point=[1, 0, 0])]),
        fixture([0, 0, 0], [dict(point=[i, 0, 0]) for i in range(45)])]
    assert [c['selectedIndices'] for c in cases[:9]] == [[0], [], [0], [], [], [0], [0], [], [0]]
    assert cases[9]['selectedIndices'] == [1] and cases[10]['selectedIndices'] == list(range(40))
    source = ROOT / 'public/reference/native-combat/fountain-source.json'
    code = [(0x36918b8, 0x158), (0x36f7e20, 0x284)]
    proof = dict(schemaVersion=1, sourceBinarySha256=identity['derivedSha256'],
        generator=dict(path=str(Path(__file__).relative_to(ROOT)), sha256=sha(Path(__file__).read_bytes())),
        dependencies=[dict(path=str(source.relative_to(ROOT)), sha256=sha(source.read_bytes()))],
        fixtures=cases, code=[dict(rva=hex(a), length=n, bytesHex=data(a, n).hex(), sha256=sha(data(a, n))) for a, n in code],
        contract=['Original complete36f7e20 point-query body with supplied actor vector, successful filter and physical-position endpoints; no target execution.',
            'Area no-shape/non-captain fallback supplies center, configured Radius and literal40 maximum. XZ signed32 subtraction, signed64 squares and unsigned strict-less comparison exclude tangency; Y and recipient radius do not participate.',
            'Filter refusal precedes range acceptance and output limit; accepted input order is retained in this supplied direct vector.'],
        limits=['Actual shape installation/absence, native vector ordering, candidate/control/camp/type filtering and current physical-point suppliers remain separately admitted.',
            'Serialized healing-area records have no captured collider on the selected GameObjects; absence of every optional runtime shape/provider is not proved.',
            'No native active fountain observation or full healing dispatcher/manager proof.'])
    out = ROOT / 'public/reference/native-combat/fountain-range.json'
    out.write_text(json.dumps(proof, indent=2) + '\n')
    print(sha(out.read_bytes()))
