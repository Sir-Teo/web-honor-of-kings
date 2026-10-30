#!/usr/bin/env python3
"""Host-only original ARM getter replay using only captured visited rows."""
import argparse,json,struct,sys,hashlib
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_MEM_READ
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_SP,UC_ARM64_REG_LR,UC_ARM64_REG_W0
p=argparse.ArgumentParser();p.add_argument('--capture',type=Path,required=True);a=p.parse_args();s=json.loads((a.capture/'summary.json').read_text());c=s['manager']['candidate67']['storedConditionKey1'];sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
def M(addr,n=4096):
 for page in range(addr&~4095,(addr+n+4095)&~4095,4096):
  if page not in pages:u.mem_map(page,4096);pages.add(page)
Q=lambda addr,v:u.mem_write(addr,struct.pack('<Q',v));W=lambda addr,v:u.mem_write(addr,struct.pack('<I',v))
for pc,n in[(0x2d280d0,0x64),(0x2b026a0,0x6c)]:M(pc,n);u.mem_write(pc,data(pc,n))
for addr,n in[(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x4ab5e98,8)]:M(addr,n)
act=0x200000;arr=0x201000;track=0x202000;handle=0x203000;Q(act+0x1b0,arr);W(act+0x1cc,12);Q(handle,track);W(track+0x74,1);Q(0x4ab5e98,0x2b026a0)
allowed=[]
for r in c['trace']:
 raw=bytes.fromhex(r['rawHex']);u.mem_write(arr+r['index']*8,raw);allowed.append((arr+r['index']*8,arr+r['index']*8+8))
reads=[]
def hook(uc,access,addr,size,value,extra):
 if arr<=addr<arr+12*8:
  assert any(lo<=addr and addr+size<=hi for lo,hi in allowed),'Uncaptured row read';reads.append(dict(index=(addr-arr)//8,offset=(addr-arr)%8,size=size))
u.hook_add(UC_HOOK_MEM_READ,hook)
for r,v in[(UC_ARM64_REG_X0,act),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
u.emu_start(0x2d280d0,0x100000,count=1000);result=u.reg_read(UC_ARM64_REG_W0);assert result==c['returnedDWORD'];sha=lambda b:hashlib.sha256(b).hexdigest()
out=dict(authority='Host Unicorn original complete2D280D0 plus original2B026A0, no callee stubs, no target call. Array memory reads constrained to captured visited rows only.',captureSummarySHA256=sha((a.capture/'summary.json').read_bytes()),source=[dict(rva=hex(pc),length=n,sha256=sha(data(pc,n)))for pc,n in[(0x2d280d0,0x64),(0x2b026a0,0x6c)]],arrayReads=reads,query=1,returnedRaw=hex(result),capturedRaw=hex(c['returnedDWORD']),lowBit=result&1,limits=['Only getter replay; fullconditionchecker would need otherkeys/currentconditions and is NOT executed.','Lowbit0 is the source getter result; not standalonefullbranch/HPadmission proof.','Other visited row values retained for lookup correctness, not extra queriedkeys.'])
f=a.capture/'original-getter-replay.json';assert not f.exists();f.write_text(json.dumps(out,indent=2)+'\n');print(f);print(sha(f.read_bytes()))
