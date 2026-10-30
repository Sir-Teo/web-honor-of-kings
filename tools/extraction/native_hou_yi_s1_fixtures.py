"""Host-only selected function55/slot identity manager fixtures."""
from pathlib import Path
import sys,struct,json
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
def init(ranges):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def mp(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in ranges:mp(a,n);u.mem_write(a,read(a,n))
 for a,n in[(0x100000,4096),(0x200000,65536),(0x300000,65536)]:mp(a,n)
 def Q(a,v):mp(a,8);u.mem_write(a,struct.pack('<Q',v))
 def W(a,v):mp(a,4);u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for slot in[0x4a4ea60,0x4a4ea58,0x4a4eae0,0x4addec8,0x4bb10d8,0x4b34af0,0x4b34b00,0x4b34b80,0x4b34bb0,0x4b30658,0x4b30668]:Q(slot,rels.get(slot,0))
 ret=0x100000;u.mem_write(ret,bytes.fromhex('c0035fd6'))
 return u,mp,Q,W,ret

def function55_fixture(phase,duration=4000):
 u,mp,Q,W,ret=init([(0x371ea60,0x7a8)]);Z=0x100010;PARAM=0x100020;REMAP=0x100030;ENTER=0x100040;LEAVE=0x100050
 for a in[Z,PARAM,REMAP,ENTER,LEAVE]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for s,v in[(0x4a4ea60,Z),(0x4addec8,PARAM),(0x4bb10d8,REMAP),(0x4b34af0,ENTER),(0x4b34b00,LEAVE)]:Q(s,v)
 Q(0x49b0440,0x20f000);Q(0x49b0f10,0x20f000);ctx=0x200000;actor=0x201000;comp=0x202000;remap=0x203000;buff=0x204000;array=0x205000;unit=0x206000
 Q(ctx,actor);W(ctx+8,7);W(ctx+0x110,phase);W(ctx+0x22c,duration);Q(actor+0x170,comp);W(actor+0x178,11);W(actor+0xc,7);W(comp+0xc,11);W(comp+0x44,1);Q(comp+0x28,remap);W(comp+0x30,13);W(remap+0xc,13);Q(actor+0x200,buff);W(actor+0x208,17);W(buff+0xc,17);W(buff+0x44,6);Q(buff+0x28,array);Q(array+0x78,unit);W(array+0x80,19);W(unit+0xc,19);W(unit+8,10)
 params=[0,16903]+[0]*17;requests=[]
 def hook(uc,a,n,_):
  if a==PARAM:uc.reg_write(UC_ARM64_REG_W0,params[uc.reg_read(UC_ARM64_REG_W1)])
  if a==REMAP:uc.reg_write(UC_ARM64_REG_W0,uc.reg_read(UC_ARM64_REG_W1))
  if a in[ENTER,LEAVE]:
   ptr=uc.reg_read(UC_ARM64_REG_X1);requests.append({'kind':'enter'if a==ENTER else'leave','payloadHex':bytes(uc.mem_read(ptr,0x30)).hex(),'slot':struct.unpack('<i',uc.mem_read(ptr,4))[0],'skillId':struct.unpack('<i',uc.mem_read(ptr+4,4))[0],'restoreForced':uc.reg_read(UC_ARM64_REG_W2)if a==LEAVE else None})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,ctx);u.reg_write(UC_ARM64_REG_LR,ret);u.emu_start(0x371ea60,ret,count=3000)
 return {'phase':phase,'durationContext22c':duration,'storedSlot114':struct.unpack('<i',u.mem_read(ctx+0x114,4))[0],'requests':requests}

def slot_manager_fixture(original_skill,operations):
 u,mp,Q,W,ret=init([(0x36666a0,0x504),(0x3666b44,0x428)]);Z=0x100010;BACKUP=0x100020;REBUILD=0x100030;COPY=0x100040;CLEAR=0x100050
 for a in[Z,BACKUP,REBUILD,COPY,CLEAR]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for s,v in[(0x4a4ea58,Z),(0x4a4eae0,Z),(0x4b34b80,BACKUP),(0x4b34bb0,REBUILD),(0x4b30658,COPY),(0x4b30668,CLEAR)]:Q(s,v)
 unit=0x200000;actor=0x201000;comp=0x202000;slot=0x203000;skill=0x204000;payload=0x205000
 Q(unit+0x28,actor);Q(actor+0x170,comp);Q(comp+0xc0,slot);W(comp+0xc8,7);W(slot+0xc,7);W(slot+8,100);Q(slot+0xe0,skill);W(slot+0xe8,11);W(skill+0xc,11);W(skill+0x10,original_skill);Q(0x49b0400,0x20f000)
 rebuilds=[]
 def hook(uc,a,n,_):
  if a==BACKUP:
   p=uc.reg_read(UC_ARM64_REG_X2);W(p,0) # Identity snapshot's other state is opaque and all optional references absent.
  if a==REBUILD:
   p=uc.reg_read(UC_ARM64_REG_X1);value=struct.unpack('<i',uc.mem_read(p+4,4))[0];rebuilds.append(value);W(skill+0x10,value)
  if a==COPY:
   dst=uc.reg_read(UC_ARM64_REG_X0);src=uc.reg_read(UC_ARM64_REG_X1);u.mem_write(dst,bytes(u.mem_read(src,24)))
  if a==CLEAR:u.mem_write(uc.reg_read(UC_ARM64_REG_X0),bytes(24))
 u.hook_add(UC_HOOK_CODE,hook);states=[]
 for op in operations:
  u.mem_write(payload,bytes(0x30));W(payload,0);W(payload+4,16903 if op=='enter'else 0)
  u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,unit);u.reg_write(UC_ARM64_REG_X1,payload);u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_LR,ret);u.emu_start(0x36666a0 if op=='enter'else 0x3666b44,ret,count=3000)
  states.append({'operation':op,'count':struct.unpack('<i',u.mem_read(unit+0x40,4))[0],'savedOriginalSkillId':struct.unpack('<i',u.mem_read(unit+0x68,4))[0],'savedAlternateSkillId':struct.unpack('<i',u.mem_read(unit+0x6c,4))[0],'lastRequestedSkillId':struct.unpack('<i',u.mem_read(unit+0x90,4))[0],'currentSkillId':struct.unpack('<i',u.mem_read(skill+0x10,4))[0]})
 return {'originalSkillId':original_skill,'operations':operations,'states':states,'requestedRebuildSkillIds':rebuilds}
if __name__=='__main__':
 print(function55_fixture(0));print(function55_fixture(2));print(function55_fixture(2,0));print(slot_manager_fixture(16901,['enter','enter','leave','leave','leave']))
