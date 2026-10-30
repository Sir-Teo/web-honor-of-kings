"""Literal ForbidSelect branch plus whole original signed32 counter bodies."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,data,sha
def fixture(leave,old,flag=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2e83000,4096),(0x358e000,4096),(0x4b2a000,4096),(0x4a4e000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 for a,n in[(0x2e834f8,0x5c),(0x358e244,0xd8)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,v in[(0x200010,0x201000),(0x200038,0x202000),(0x202158,0x203000),(0x4b2a750,0x358e244),(0x4b2a760,0x358e2b0),(0x4b2a800,0x100020),(0x4a4ea60,0x100010)]:Q(a,v)
 W(0x203278,old);u.mem_write(0x2010d6,bytes([flag]));calls=[]
 for a in[0x100010,0x100020]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 def h(c,a,n,_):
  if a in[0x2e83554,0x2e8369c]:c.emu_stop()
  elif a==0x100020:calls.append(dict(controlId=c.reg_read(UC_ARM64_REG_W1),added=c.reg_read(UC_ARM64_REG_W2),count=struct.unpack('<i',u.mem_read(0x203278,4))[0]))
 u.hook_add(UC_HOOK_CODE,h)
 for r,v in[(UC_ARM64_REG_X20,0x200000),(UC_ARM64_REG_W19,int(leave)),(UC_ARM64_REG_SP,0x300ff0)]:u.reg_write(r,v)
 u.emu_start(0x2e834f8,0x2e836a0,count=1000)
 return dict(leave=leave,oldCount=old,literalForbidSelect=flag,newCount=struct.unpack('<i',u.mem_read(0x203278,4))[0],observerRequests=calls)
fixtures=[fixture(*q)for q in[(False,0),(True,1),(True,0),(False,2147483647),(False,7,False)]]
assert [f['newCount']for f in fixtures]==[1,0,-1,-2147483648,7]
deps=[]
for url in['/reference/native-entities/jungle-born-programs.json','/reference/native-combat/arthur-ultimate-targeting.json']:
 p=ROOT/'public'/url.removeprefix('/');deps.append(dict(url=url,sha256=sha(p.read_bytes())))
ranges=[(0x2e824f8,0x74),(0x2e834f8,0x5c),(0x358e244,0xd8)]
proof=dict(schemaVersion=1,authority='Original literal templateD6 branch and whole increment/decrement bodies; caller admits active ForbidAbility event and valid actor/controller.',dependencies=deps,source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],fixtures=fixtures,facts=['Shared2e824f8 validates event actor38/gen40 and actor controller158/gen160 before selected branch; caller supplies this validity to isolated leaf fixtures.','Literal templateD6 forbidSelect true and no overrideF4bit0 selects ID15. Enter-style arg0 chooses4b2a750→358e244 increment; Leave-style arg1 chooses760→358e2b0 decrement.','Counter address is controller+23c+4*15=278. Original arithmetic wraps signed32, does not clamp atzero, and calls observer after storing.','Existing ultimate target-policy rule1 reads controller278 nonpositive; this is a specific targeting join, not universal collision eligibility.'],contract=dict(targetCalls=0,lifecycle='Actual enter/leave delivery and no duplicate/reentrant mutation prepared; no global idempotence invented.',observer='Records ID15 and add/remove bit; does not execute real observer.'),limits=['Actual50028/R0/900032 installation, Action rate/rescale/lifetime, other forbid flags and matching event cleanup still require admission.','Branch leaf stops after ID15 observer and does not execute optional following D7 branch, which is literalfalse in retained900032 program.','No control12 collision→all HitTrigger eligibility or arbitrary target policy claim.'])
out=ROOT/'public/reference/native-entities/jungle-born-select-counter.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
