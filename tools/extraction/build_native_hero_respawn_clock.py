"""Retain the original controller countdown stage with explicit entry/gate inputs."""
import json, struct
from elftools.elf.elffile import ELFFile
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT, REF, sha, data, manifest


def fixture(remaining, delta, state=1, blocker=0, conditional=False, special=False, disabled=False):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for a, n in [(0x3586000, 4096), (0x4b2a000, 4096), (0x10000000, 0x3000)]: u.mem_map(a, n)
    u.mem_write(0x35867c8, data(0x35867c8, 0x64))
    u.mem_write(0x3586cc0, data(0x3586cc0, 8))
    def q(a, v): u.mem_write(a, struct.pack('<Q', v))
    def w(a, v): u.mem_write(a, struct.pack('<I', v & 0xffffffff))
    q(0x10000000, 0x10001000); q(0x10001180, 0x10002000)
    q(0x4b2a150, 0x3586cc0)
    w(0x10000050, state); w(0x100002e8, blocker); w(0x100003b0, remaining)
    u.mem_write(0x1000052f, bytes([int(conditional), int(disabled)]))
    u.mem_write(0x100003d5, bytes([int(special)]))
    u.mem_write(0x10002000, bytes.fromhex('c0035fd6'))
    calls = []
    def hook(c, a, n, d):
        if a == 0x10002000: calls.append(dict(argument=c.reg_read(UC_ARM64_REG_W1), remainingMs=struct.unpack('<i', u.mem_read(0x100003b0, 4))[0]))
    u.hook_add(UC_HOOK_CODE, hook)
    u.reg_write(UC_ARM64_REG_X20, 0x10000000); u.reg_write(UC_ARM64_REG_W19, delta & 0xffffffff)
    u.emu_start(0x35867c8, 0x358682c, count=100)
    assert u.reg_read(UC_ARM64_REG_PC) == 0x358682c
    result = struct.unpack('<i', u.mem_read(0x100003b0, 4))[0]
    expected = ((remaining-delta+2**31) % 2**32)-2**31 if state == 1 and blocker <= 0 else remaining
    ready = state == 1 and blocker <= 0 and expected <= 0 and (not conditional or special) and not disabled
    assert result == expected and bool(calls) == ready
    assert not calls or calls == [dict(argument=1, remainingMs=expected)]
    return dict(remainingMs=remaining, deltaMs=delta, rawState50=state, blocker2E8=blocker,
                conditional52F=conditional, predicate3D5=special, disabled530=disabled,
                nextRemainingMs=result, virtual180Requests=calls, originalStage=True,
                finalReviveEndpointPrepared=True)


def main():
    image = REF / 'recovered/libGameCore-valid.so'
    assert sha(image.read_bytes()) == manifest['sourceSha256']
    with image.open('rb') as f:
        rel = {r['r_offset']:r['r_addend'] for s in ELFFile(f).iter_sections()
               if s['sh_type']=='SHT_RELA' for r in s.iter_relocations()}
    slots = {0x48af890:0x35a47a8, 0x4b2ba08:0x35a44dc, 0x4b2a0f0:0x3586494,
             0x4b2a150:0x3586cc0, 0x48af980:0x35a58dc, 0x4b2bad8:0x35a5818}
    for a,v in slots.items(): assert rel[a] == v
    cases = [(8100,66), (66,66), (65,66), (0,0), (0,66), (-18,66),
             (60000,1), (2147483647,-1), (-2147483648,1), (2147483647,2147483647)]
    fixtures = [fixture(a,b) for a,b in cases]
    for state in (0,2,24): fixtures.append(fixture(1,66,state=state))
    for blocker in (-1,1,2147483647): fixtures.append(fixture(1,66,blocker=blocker))
    for conditional in (False,True):
        for special in (False,True):
            for disabled in (False,True): fixtures.append(fixture(1,66,conditional=conditional,special=special,disabled=disabled))
    ranges = [(0x3586494,0x47c), (0x35a44dc,0x74), (0x35a47a8,0xc),
              (0x38770c4,0x80), (0x358724c,0x74), (0x35872e4,0x1c),
              (0x3586cc0,8), (0x35a5818,0xc4), (0x35a58dc,0xc)]
    dependencies = ['hero-respawn-duration.json','jungle-state-death-dispatch.json']
    proof = dict(schemaVersion=1, scope='Original integer countdown and conditional virtual180 request; no complete native revive admission.',
                 imageSha256=manifest['derivedSha256'], relocationImageSha256=manifest['sourceSha256'],
                 dependencies=[dict(url='/reference/native-entities/'+name,sha256=sha((ROOT/'public/reference/native-entities'/name).read_bytes())) for name in dependencies],
                 relocationSlots=[dict(slotRva=hex(a),targetRva=hex(v)) for a,v in slots.items()],
                 code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n))) for a,n in ranges],
                 fixtures=fixtures,
                 consumer=dict(clock='ActorRoot38770c4 preserves w1 in w19; valid controller158/160 receives unchanged delta through virtual90. Hero VT48af800+90→35a47a8→4b2ba08→35a44dc passes unchanged w19 into4b2a0f0→3586494.',
                               countdown='35867C8..358682C: rawstate50==1 and signed2E8<=0 subtract incoming w19 from3B0 with low32 wrap. Negative result is retained. No clamp and no skip for old remaining<=0.',
                               request='When next remaining<=0: if52F true,4b2a150→3586CC0 byte3D5 must be nonzero. Byte530 must be zero. Then invoke virtual180 with bool1. Denied requests leave the decremented negative value.',
                               defaults='Reset3587258 zeroesv0;358727C setsx9=this+238;35872B0 zeroes2D8..2F7 including2E8. Reset35872E4 setsx8=this+52F;35872FC clears52F/530 together. Constructor chain retained in duration dependency.',
                               completion='Hero virtual180→35a58DC→4b2bAD8→35a5818 has context/3D5 branch gates before4b2a690. Recording virtual180 is a request, not a completed native revive.'),
                 limits=['Fixtures execute only original countdown stage35867C8..358682C plus original3D5 predicate locally in Unicorn; final virtual180 is a recorder.',
                         'Browser maps its dead hero state to prepared numeric1, with fresh ordinary2E8/52F/530 defaults. Named enum association, HP0 producer and native death transition remain separately qualified.',
                         'ActorRoot385 gate, valid handles, no native patch/callback mutation and incoming integer delta are caller obligations; no current active actor or timer observed.',
                         'Game preserves its chosen spawn/cleanup policy after the timer request. This proof does not supply all native completion gates, revive amounts or location.',
                         'Public Game respawn seconds remain a compatibility view; per-tick values round to integer milliseconds. Positive Infinity is an explicit browser fixture override.'])
    out = ROOT / 'public/reference/native-entities/hero-respawn-clock.json'
    content=(json.dumps(proof,indent=2)+'\n').encode()
    if out.exists(): assert out.read_bytes()==content,'Retained clock differs'
    else: out.write_bytes(content)
    print(json.dumps(dict(fixtures=len(fixtures),sha256=sha(content))))


if __name__ == '__main__': main()
