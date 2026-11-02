"""Original resource restoration stage; HP default stays a browser preparation."""
import json, struct
from elftools.elf.elffile import ELFFile
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT, REF, sha, data, manifest


def trunc(n, d): return (abs(n)//abs(d)) * (-1 if (n < 0) != (d < 0) else 1)
def signed(n): return (n+2**31)%2**32-2**31


def fixture(max_hp, max_mana, current_mana, hp=10000, mana=10000, kind=0, ratio_mode=True, valid_energy=True):
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    for a,n in [(0x3598000,4096),(0x2fcd000,4096),(0x2f73000,0x3000),(0x40d4000,4096),
                (0x4a4e000,4096),(0x4aeb000,4096),(0x4ae6000,4096),(0x4ae7000,4096),
                (0x4bda000,4096),(0x49af000,4096),(0x4bf8000,4096),
                (0x10000000,0x10000),(0x11000000,4096)]:u.mem_map(a,n)
    ranges=[(0x3598a38,0xd0),(0x2fcdbac,0x178),(0x2f754c8,0x78),(0x2f75898,0x14),
            (0x2f733b4,0x168),(0x2f73e3c,0x8c),(0x2f74284,0x148),
            (0x2f73510,0xc),(0x40d46cc,0xc)]
    for a,n in ranges:u.mem_write(a,data(a,n))
    def q(a,v):u.mem_write(a,struct.pack('<Q',v&0xffffffffffffffff))
    def w(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
    ctrl,wrapper,energy,vt,actor=0x10008000,0x10000000,0x10002000,0x10003000,0x10004000
    q(ctrl+0x10,actor);q(actor+0x188,wrapper);q(wrapper+0x48,energy);w(wrapper+0x50,7)
    q(energy,vt);w(energy+0xc,7 if valid_energy else 8);q(energy+0x30,actor)
    w(energy+0x48,((current_mana>>19)|(current_mana<<13))&0xffffffff)
    q(energy+0x50,current_mana);q(energy+0x58,max_mana)
    w(energy+0x60,777)
    w(ctrl+0x3bc,hp);w(ctrl+0x3c0,mana);w(ctrl+0x3d0,int(ratio_mode))
    q(vt+0x118,0x2f75534 if kind==0 else 0x2f7589c)
    q(vt+0x98,0x2f73510);q(vt+0x130,0x2f743b0);q(vt+0x138,0x2f743c0)
    for a,t in [(0x4aeb9a0,0x2fcdbac),(0x4ae7370,0x2f754c8),(0x4ae73e8,0x2f75898),
                (0x4ae6f38,0x2f733b4),(0x4bdadb0,0x40d46cc),
                (0x4ae7128,0x2f73e3c),(0x4ae71a8,0x2f74284),(0x4ae71b8,0x2f743bc)]:q(a,t)
    q(0x49affe0,0x10005000);q(0x4bf8158,0x10006000)
    endpoints={};hp_requests=[];notifications=[]
    def endpoint(slot,name):
        address=0x11000000+4*len(endpoints);endpoints[address]=name
        q(slot,address);u.mem_write(address,bytes.fromhex('c0035fd6'))
    for slot in [0x4a4e9e8,0x4a4e9c0,0x4a4e9c8]:endpoint(slot,'observer')
    endpoint(0x4aeb6c0,'max-hp');endpoint(0x4aeb860,'max-mana');endpoint(vt+0xb0,'max-mana')
    endpoint(0x4aeb6a0,'hp-setter');endpoint(0x4ae70c8,'mana-notification')
    for offset in [0x140,0x148,0x150,0x158,0x160,0x168,0x170]:endpoint(vt+offset,'observer')
    def hook(c,a,n,d):
        name=endpoints.get(a)
        if name=='max-hp':c.reg_write(UC_ARM64_REG_W0,max_hp)
        elif name=='max-mana':c.reg_write(UC_ARM64_REG_W0,max_mana)
        elif name=='hp-setter':hp_requests.append(signed(c.reg_read(UC_ARM64_REG_W1)))
        elif name=='mana-notification':notifications.append(dict(desired=signed(c.reg_read(UC_ARM64_REG_W1)),notify=c.reg_read(UC_ARM64_REG_W4)))
        elif name=='observer':c.reg_write(UC_ARM64_REG_W0,0)
    u.hook_add(UC_HOOK_CODE,hook)
    for r,v in [(UC_ARM64_REG_X19,ctrl),(UC_ARM64_REG_X20,ctrl+0x10),(UC_ARM64_REG_W23,0x1600005),(UC_ARM64_REG_SP,0x1000fe00)]:u.reg_write(r,v)
    u.emu_start(0x3598a38,0x3598b08,count=3000)
    assert u.reg_read(UC_ARM64_REG_PC)==0x3598b08
    hp_ratio=hp if ratio_mode or max_hp<1 else signed(trunc(hp*10000,max_hp))
    mana_ratio=mana if ratio_mode or max_mana<1 else signed(trunc(mana*10000,max_mana))
    expected_hp=signed(trunc(max_hp*hp_ratio,10000))
    desired=trunc(signed(max_mana*mana_ratio),10000)
    expected_mana=min(max_mana,max(0,desired)) if kind==0 and valid_energy else current_mana
    encoded=struct.unpack('<I',u.mem_read(energy+0x48,4))[0]
    stored=signed(((encoded>>13)|(encoded<<19))&0xffffffff)
    assert hp_requests==[expected_hp] and stored==expected_mana,(hp_requests,expected_hp,stored,expected_mana)
    assert notifications==([] if expected_mana==current_mana else [dict(desired=expected_mana,notify=0)])
    assert struct.unpack('<i',u.mem_read(energy+0x60,4))[0]==777
    return dict(input=dict(maximumHP=max_hp,maximumMana=max_mana,currentMana=current_mana,healthValue=hp,manaValue=mana,
                           resourceKind=kind,ratioMode=ratio_mode,validEnergy=valid_energy),
                requestedHP=expected_hp,storedMana=stored,manaNotifications=notifications,
                recoveryCountdownBefore=777,recoveryCountdownAfter=777,
                originalControllerStageAndInitializer=True,originalManaRatioSetterAndStore=True)


def main():
    original=REF/'recovered/libGameCore-valid.so';assert sha(original.read_bytes())==manifest['sourceSha256']
    with original.open('rb')as f:
        rel={r['r_offset']:r['r_addend']for s in ELFFile(f).iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()}
    slots={0x4b2b100:0x3598998,0x48afaf8:0x35a2f10,0x4b2b938:0x35a2480,
           0x4b2a690:0x358dac8,0x48af968:0x358ca30,0x4b2a5f0:0x358c898,
           0x4aeb9a0:0x2fcdbac,0x476b5e0:0x2f75534,0x4ae7370:0x2f754c8,
           0x476b768:0x2f7589c,0x4ae73e8:0x2f75898,0x476b560:0x2f73510,
           0x4ae6f38:0x2f733b4,0x4bdadb0:0x40d46cc,0x4ae7128:0x2f73e3c,
           0x476b5f8:0x2f743b0,0x4ae71a8:0x2f74284,0x476b600:0x2f743c0,0x4ae71b8:0x2f743bc}
    for a,v in slots.items():assert rel[a]==v
    fixtures=[fixture(hp,mp,current,kind=kind) for hp,mp,current in [(3328,640,0),(7200,1720,75),(1000,1000,1000),(0,0,0)]for kind in [0,1]]
    for hp,mp,h,m in [(3333,640,3000,1562),(1000,500,-1,-1),(2147483647,2147483647,2147483647,10000),
                     (1000,214749,10000,10000),(1000,429497,10000,10000),(1,1,1,1)]:fixtures.append(fixture(hp,mp,0,h,m))
    fixtures.append(fixture(3333,640,0,100,100,ratio_mode=False))
    fixtures.append(fixture(1000,1000,25,valid_energy=False))
    ranges=[(0x3598998,0x170),(0x2fcdbac,0x178),(0x2f754c8,0x78),(0x2f75898,0x14),
            (0x2f733b4,0x168),(0x2f73e3c,0x8c),(0x2f74284,0x148),(0x2f73510,0xc),(0x40d46cc,0xc),
            (0x22c355c,0x8c),(0x358dac8,0xd8),(0x358abf8,0xcc),(0x358c898,0x84),
            (0x35a2f10,0xc),(0x35a2c64,0x10),(0x332d038,0x320),(0x35962b8,0x34)]
    deps=['/reference/native-entities/hero-respawn-clock.json','/reference/native-equipment/energy-factory.json',
          '/reference/native-combat/hero-regeneration-rows-setter.json','/reference/native-combat/mana-regeneration.json']
    proof=dict(schemaVersion=1,scope='Original controller revival resource stage and integer initializer; prepared HP policy, source MP default, no full revival claim.',
               imageSha256=manifest['derivedSha256'],relocationImageSha256=manifest['sourceSha256'],
               dependencies=[dict(url=p,sha256=sha((ROOT/'public'/p.lstrip('/')).read_bytes()))for p in deps],
               relocationSlots=[dict(slotRva=hex(a),targetRva=hex(v))for a,v in slots.items()],fixtures=fixtures,
               code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],
               defaults=dict(manaRatio=10000,ratioMode=1,healthRatio=None,encryptedHealthLiteralRva='0x10f3f70',
                             source='22c3568 immediate2710→22c357c QWORD(this+3B8)+8 givesMP3C0=10000;22c35a4 stores1 at+18→3D0. HP3BC comes from encrypted D0 literal and is not admitted.'),
               consumer=dict(entry='State1→0 invokes shared358c898 computed index5F/virtual2F8; Hero VT48afAF8→35a2f10→4b2b938→35a2480 calls4b2b100→3598998 at35a2c70. Full preceding placement/controller branches remain separate.',
                             restore='3598A38 reads3BC/3C0, ratioMode3D0. Mode0 converts amounts into truncated ratios using maxHP/maxMP before2fcdbac; mode1 passes ratios unchanged.',
                             hp='2fcdbac signed64(maxHP*healthRatio)/10000, truncation, low32 return passed to ordinary HP setter withargs1/0/0. Final HP setter permissions/hooks remain caller admissions.',
                             mana='Valid energy48/50, w3=0 selects virtual118. Magic→2f754c8 uses signed low32(maxMP*ratio)/10000, truncation, virtual98 withnotify0. NoEnergy→2f75898 returns without mutation.',
                             commit='Original2f733b4 clamps request, original2f74284 stores ROR19(newMana) at48 with neutral notification endpoints; ratio state50/58 updated by2f73e3c. Recovery timer60 not written in these retained stages.',
                             nameExclusion='ActorReviveHp node332d038 reaches35962b8, which rejects controllerstate1/24. It is an authored healing route, not evidence for automatic full-HP revival.'),
               limits=['Host Unicorn only; original controller resource slice, initializer, Magic ratio/setter/callback/store execute. Maximum getters, HP setter and observers are prepared endpoints.',
                       'Browser explicitly supplies HP ratio10000. Encrypted literal EB-XOR candidate is not initialized-byte evidence; no matching retained literal/capture found in the bounded search.',
                       'Normal MP10000/ratioMode1 immediate defaults are authenticated; later native ReviveContext mutations, other resource classes and current mode are not observed.',
                       'Native timer virtual180 admission/context gate, placement, post-revive event observers and complete spawn cleanup remain separate browser bridges.',
                       'Profiling/event hooks and valid resource references are admitted unchanged. Optional equipment/buff/permission modifiers remain separate.'])
    out=ROOT/'public/reference/native-entities/hero-revive-resources.json';content=(json.dumps(proof,indent=2)+'\n').encode()
    if out.exists():assert out.read_bytes()==content,'Retained resource proof differs'
    else:out.write_bytes(content)
    print(json.dumps(dict(fixtures=len(fixtures),sha256=sha(content))))


if __name__=='__main__':main()
