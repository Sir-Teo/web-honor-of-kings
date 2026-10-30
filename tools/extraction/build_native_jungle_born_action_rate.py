"""Dedicated standard PassiveContext rate callback and admitted fresh reset."""
import json,struct
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
slots={0x47676c8:0x2d2aa50,0x4ad0668:0x2d2aa4c}
with (REF/'recovered/libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);r={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in slots}
assert r==slots and data(0x2d2aa4c,4)==bytes.fromhex('c0035fd6')
def fixture(reset,selector,owner64):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2d28000,4096),(0x2d2a000,4096),(0x4ad0000,4096),(0x4767000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 for a,n in[(0x2d28970,0x1c),(0x2d2a320,0x1c),(0x2d2aa4c,0x10)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v&0xffffffffffffffff));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 action=0x200000;owner=0x201000;execution=0x202000;sourceHandle=0x203000;pair=0x204000
 Q(action+0x110,14300);Q(action+0x118,10000);Q(pair,1);Q(pair+8,1)
 if reset:
  u.reg_write(UC_ARM64_REG_X20,action+0x38);u.reg_write(UC_ARM64_REG_X9,pair);u.emu_start(0x2d28970,0x2d2898c,count=20)
 Q(owner,0x4767620);Q(owner+0x28,action);Q(0x47676c8,0x2d2aa50);Q(0x4ad0668,0x2d2aa4c);W(execution+0xc8,selector);W(owner+0x64,owner64)
 u.reg_write(UC_ARM64_REG_X20,owner);u.reg_write(UC_ARM64_REG_X21,sourceHandle);u.reg_write(UC_ARM64_REG_X8,execution);u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.emu_start(0x2d2a320,0x2d2a33c,count=50)
 return dict(resetApplied=reset,executionC8=selector,owner64=owner64,installedPair=list(struct.unpack('<2q',u.mem_read(action+0x110,16))))
fs=[fixture(*q)for q in[(True,0,0),(True,1,500),(True,999,2147483647),(False,0,0)]]
assert [f['installedPair']for f in fs]==[[1,1],[1,1],[1,1],[14300,10000]]
deps=[]
for url in['/reference/native-combat/basic-projectile-action-rate.json','/reference/native-combat/arthur-passive-delivery.json','/reference/native-entities/jungle-born-action-startup.json']:
 p=ROOT/'public'/url.removeprefix('/');deps.append(dict(url=url,sha256=sha(p.read_bytes())))
rs=[(0x2f46e00,0x30),(0x2d28908,0x84),(0x2d2a320,0x1c),(0x2d2aa4c,0x10)]
proof=dict(schemaVersion=1,authority='Original standard PassiveContext constructor/vtable and exact no-op rate callback; conditional fresh Action reset source pair reused with explicit admission.',dependencies=deps,slots={hex(a):hex(b)for a,b in slots.items()},source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],fixtures=fs,facts=['PassiveContext ctor2f46e00 installs vtable4767620. Rate virtualA8 slot47676c8→2d2aa50→4ad0668→2d2aa4c RET. Neither adjacent2d2aa5c RET nor2d2aa6c is its implementation.','Common2d2a320 passes executionC8 and owner64 to this callback, which ignores both and does not read source attack speed or auxiliary150.','Under explicit fresh Action reset with source-bound installed pair1/1 and no other rate writer, passive Action retains1/1. Callback alone does not force unit: no-reset fixture retains14300/10000.','Shared reset49b0028 pair observation and constructor/reset source are retained by dependency; this supplement does not claim a current50028 Action was observed.'],contract=dict(targetCalls=0,reset='Original source alias stores with prepared pair1/1; live pair historical proof retained separately.',callback='Original common virtual dispatch and actual RET endpoint, no callee stub.'),limits=['Actual standard PassiveContext selection, successfulfreshreset, actualresetpair1/1 and absenceofotherwriters required. Reusedunreset/reflected/special/replacedcontexts excluded.','Common ownerB8/start observers and external mutations must be admitted not to alterrate; no reentrant parity claim.','No universalunitrate for hero skills, projectile children or arbitrarybuffs.','Actual R0 installation/positiveTick and900032 Action startup/lifecycle remain separate.'])
out=ROOT/'public/reference/native-entities/jungle-born-action-rate.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
