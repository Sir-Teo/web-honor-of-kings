"""Original whole FilterTargetType under explicit prepared ordinary inputs."""
import native_structure_filter_fixture as base
s=base.s.replace('def fixture(family,actorType,cfgId):','def fixture(family,actorType,cfgId,advanced=False):')
s=s.replace('([0x104,0x108,0x109,0x10a,0x10b,0x10c,0x10e,0x10f]if family==30 else[0x104,0x105,0x10e,0x10f,0x125,0x126])',"({'source29':[0x105],'target30':[0x10e],'silence':[0x10e],'mark':[0x108,0x109,0x10e],'baseControl':[0x104,0x105,0x109,0x10e]}[family])")
s=s.replace('if family==80:', 'if False:')
s=s.replace('Q(0x4ad0920,0x207000)', 'W(0x2090cc,3 if advanced else 0);Q(0x4ad0920,0x207000)')
# Avoid reparsing the full ELF relocation section for every host fixture.
import json
from pathlib import Path
rels=json.loads((base.old.REF/'recovered/hou-yi-passive/relative-slots.json').read_text())
start=s.index("  with image.open('rb')as f:");end=s.index(' jump=',start)
s=s[:start]+"  for address,value in CACHED_RELS.items():u.mem_write(address,old.struct.pack('<Q',value))\n"+s[end:]
ns=dict(base.ns);ns['CACHED_RELS']={int(a,16):int(v,16)for a,v in rels.items()if 0x4ac6e00<=int(a,16)<0x4ac6f60};exec(s,ns);fixture=ns['fixture']
if __name__=='__main__':
 for family in ['source29','target30','silence','mark','baseControl']:
  for ty,cfg,advanced in [(0,166,False),(1,1670,False),(1,52600,True),(2,46,False)]:
   print(fixture(family,ty,cfg,advanced))

def distance_fixture(source,target):
 """Whole original predicate, getter leaves supplied packed pointer unchanged."""
 old=base.old;u=old.Uc(old.UC_ARCH_ARM64,old.UC_MODE_ARM)
 for a,n in [(0x2ab3000,4096),(0x22cd000,4096),(0x4b52000,4096),(0x4a4a000,4096),(0x10f8000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in [(0x2ab36a8,0x2f0),(0x22cd3c0,0x90)]:u.mem_write(a,old.data(a,n))
 u.mem_write(0x10f8aca,(old.REF/'recovered/arthur-s1-lifecycle/distance-comparator.bin').read_bytes())
 Q=lambda a,v:u.mem_write(a,old.struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,old.struct.pack('<I',v&0xffffffff))
 ret=0x100000;identity=ret+16;u.mem_write(identity,bytes.fromhex('c0035fd6'));Q(0x4b523f8,identity);Q(0x4a4aa20,0x22cd3c0)
 event=0x200000;t=0x201000;h1=0x202000;h2=0x202100;a1=0x203000;a2=0x204000;p1=0x205000;p2=0x206000
 Q(event+0x10,t);W(t+0x50,4000);W(t+0x54,1)
 for h,a,p,v in [(h1,a1,p1,source),(h2,a2,p2,target)]:
  Q(h,a);W(h+8,7);W(a+0xc,7);Q(a+0x250,p)
  for j,x in enumerate(v):W(p+j*4,x)
 for r,v in [(old.UC_ARM64_REG_X0,event),(old.UC_ARM64_REG_X1,h1),(old.UC_ARM64_REG_X2,h2),(old.UC_ARM64_REG_SP,0x30ff00),(old.UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2ab36a8,ret,count=2000)
 return {'source':source,'target':target,'result':bool(u.mem_read(event+0x34,1)[0])}

def growth_fixture(raw_slot_rank,plus_one=False):
 """Whole original growth coefficient path with explicit slot-lookup result."""
 old=base.old;u=old.Uc(old.UC_ARCH_ARM64,old.UC_MODE_ARM)
 for a,n in [(0x2eac000,0x2000),(0x2c47000,4096),(0x2d2d000,4096),(0x4add000,4096),(0x4b35000,4096),(0x10f9000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x2eac5f0,old.data(0x2eac5f0,0x608));u.mem_write(0x10f9bc5,(old.REF/'recovered/arthur-s1-lifecycle/growth-selector.bin').read_bytes())
 Q=lambda a,v:u.mem_write(a,old.struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,old.struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]))
 ret=0x100000;lookup=ret+16;noop=ret+32
 for a in [lookup,noop,0x2c470f0,0x2d2d5f8]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4adde80,0x2eac5f0),(0x4adde90,0x2eacb4c),(0x4b35b08,lookup)]:Q(a,v)
 ssf=0x200000;buff=0x201000;row=0x202000;actor=0x203000;skills=0x204000;slot=0x205000
 Q(ssf+0x168,buff);W(ssf+0x170,7);W(buff+0xc,7);Q(buff+0xb0,row);B(row+0x39b,2)
 Q(ssf+0x18,actor);W(ssf+0x20,7);W(actor+0xc,7);W(actor+0x58,0);Q(actor+0x170,skills);W(actor+0x178,7);W(skills+0xc,7)
 W(slot+0xc,7);W(slot+0x10,raw_slot_rank);B(slot+0x36,int(plus_one));observed=[]
 def hook(uc,a,n,_):
  if a==lookup:
   observed.append(uc.reg_read(old.UC_ARM64_REG_W1));dest=uc.reg_read(old.UC_ARM64_REG_X8);Q(dest,slot);W(dest+8,7)
 u.hook_add(old.UC_HOOK_CODE,hook)
 for r,v in [(old.UC_ARM64_REG_X0,ssf),(old.UC_ARM64_REG_W1,65),(old.UC_ARM64_REG_SP,0x30ff00),(old.UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2eacba8,ret,count=5000)
 result=old.struct.unpack('<i',old.struct.pack('<I',u.reg_read(old.UC_ARM64_REG_W0)))[0]
 return {'rawSlotRank':raw_slot_rank,'slot36':plus_one,'slotA4':False,'requestedSlotIndices':observed,'growth':result,'baseline325PlusGrowth':(325+result+2**31)%2**32-2**31}
