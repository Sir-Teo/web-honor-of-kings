"""Qualified captured managed-context inputs interpreted by original HUD getters."""
import json,struct,hashlib
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *

ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
folder=REF/'recovered/arthur-solo/current-il-hud-mode-gates-1029-go'
summary=json.loads((folder/'summary.json').read_text())
assert summary['stableUsedBytes'] and summary['usedMappingsEqual'] and not summary['changedRanges'] and not summary['frameRunning48']
files=[]
for r in summary['receipts']:
    p=folder/(r['name']+'.bin');b=p.read_bytes();assert len(b)==r['length'] and sha(b)==r['sha256']
    if not r['name'].endswith('-end'):assert b==(folder/(r['name']+'-end.bin')).read_bytes()
    files.append(dict(path=str(p),bytes=len(b),sha256=sha(b)))
g=summary['HUDModeGates'];assert g['instanceClassName']=='BattleLogic' and g['contextClassName']=='CLevelContext'
word=struct.unpack('<I',(folder/'HUD-mode-context5cc.bin').read_bytes())[0]
b600=(folder/'HUD-mode-context600.bin').read_bytes()[0];b618=(folder/'HUD-mode-context618.bin').read_bytes()[0]
assert [word,b600,b618]==[g['word5cc'],g['byte600'],g['byte618']]
binary=REF/'recovered/libil2cpp-valid.so'
with binary.open('rb')as f:
    segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
    def source(a,n):
        s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(n)
    code={a:source(a,32)for a in [0x6988978,0x6988998]}
for a,b in code.items():assert b==(folder/('HUD-mode-source-'+hex(a)+'.bin')).read_bytes()
def predicate(a,level,first,second):
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x6988000,4096);u.mem_map(0x10000000,4096);u.mem_map(0x11000000,4096)
    for pc,b in code.items():u.mem_write(pc,b)
    u.mem_write(0x100005cc,struct.pack('<I',level));u.mem_write(0x10000600,bytes([first]));u.mem_write(0x10000618,bytes([second]))
    u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X30,0x11000000)
    u.emu_start(a,0x11000000,count=100)
    assert u.reg_read(UC_ARM64_REG_PC)==0x11000000
    return bool(u.reg_read(UC_ARM64_REG_W0))
fixtures=[dict(word5cc=w,byte600=x,byte618=y,isSoulGrow=predicate(0x6988978,w,x,y),isMengJingZhouHuiMap=predicate(0x6988998,w,x,y))
          for w,x,y in [(word,b600,b618),(7,0,0),(7,1,0),(7,0,1),(0x15f94,0,0),(0x15f94,255,0)]]
for f in fixtures:assert f['isSoulGrow']==bool(f['byte600'] or f['byte618']) and f['isMengJingZhouHuiMap']==(f['word5cc']==0x15f94)
selected=fixtures[0];capture_sha=sha((folder/'summary.json').read_bytes())
profile=ROOT/'src/native-monster-overhead-mode-profile.ts'
mode=dict(isMengJingZhouHuiMap=selected['isMengJingZhouHuiMap'],isSoulGrow=selected['isSoulGrow'],
          source=dict(url='/reference/native-hud-overhead/monster-mode-current.json',captureSummarySha256=capture_sha,
          qualification='Captured context fields interpreted by the original source getters; actual virtual/hotfix dispatch is not observed.'))
profile.write_text('// Generated selected source-getter mode policy, not an observed HUD binding.\nexport const NATIVE_CURRENT_MONSTER_OVERHEAD_MODE = '+json.dumps(mode,indent=2)+' as const;\n')
dependency=ROOT/'public/reference/native-hud-overhead/monster-policy.json'
assert sha(dependency.read_bytes())=='539ae851e6dbcec66afc756e0e4fa45a6518e6b14a381934dc1111cce4eb03b2'
proof=dict(schemaVersion=1,authority='Typed existing managed context fields plus whole original getter execution offline; qualified source input policy, not actual virtual dispatch or historical HUD selection.',
    dependency=dict(url='/reference/native-hud-overhead/monster-policy.json',sha256=sha(dependency.read_bytes())),
    captureSummary=dict(path=str(folder/'summary.json'),sha256=capture_sha),captureFiles=files,
    currentInputs=g,fixtures=fixtures,selectedProfileKey='4:soulGrow',selectedMode=mode,
    source=[dict(rva=hex(a),length=len(b),bytesHex=b.hex(),sha256=sha(b))for a,b in code.items()],
    profile=dict(path=str(profile.relative_to(ROOT)),sha256=sha(profile.read_bytes())),
    admission=dict(sourceGetterInputs=True,ordinarySourceModePolicy=True,actualVirtualDispatchObserved=False,activeHudPrefabObserved=False),
    limits=['Captured singleton chain used the already existing object; no lazy initializer or getter was invoked in the native process.',
      'The current source predicates select non-MengJing/SoulGrow. No map-name, monster-grade or filename inference selects this mode.',
      'The browser explicitly applies the unchanged-source mode policy; runtime virtual/hotfix overrides and live mode changes remain outside this captured profile.',
      'This mode selection does not admit visibility, multibar HP resolution, tint, fade, materials or final raster parity.'])
out=ROOT/'public/reference/native-hud-overhead/monster-mode-current.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),profile=proof['profile'],selected=proof['selectedProfileKey'],fixtures=len(fixtures))))
