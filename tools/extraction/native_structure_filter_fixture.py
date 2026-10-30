import sys,inspect
import build_native_hou_yi_passive_gate as old
s=inspect.getsource(old.fixture).replace('def fixture(layers,same=True,aggregate=False):','def fixture(family,actorType,cfgId):\n layers,same,aggregate=0,True,True')
s=s.replace('(0x300000,0x10000)', '(0x300000,0x10000),(0x49af000,4096),(0x49b0000,4096),(0x3603000,4096),(0x4b30000,4096)')
s=s.replace('B(t+0x113,1);B(t+0x120,1);','B(t+0x113,0);B(t+0x120,0);')
needle='Q(0x4ad0920,0x207000)'
replace='''Q(0x49b0448,0x207100);Q(0x207100,0x207200);B(c+0x2e,1);W(actor+0x58,actorType);W(actor+0x50,cfgId)
  Q(actor+0x158,0x208000);W(actor+0x160,7);W(0x20800c,7);Q(0x208658,0x209000);Q(actor+0xc8,0x209000);B(0x209172,1)
  for offset in ([0x104,0x108,0x109,0x10a,0x10b,0x10c,0x10e,0x10f]if family==30 else[0x104,0x105,0x10e,0x10f,0x125,0x126]):B(t+offset,1)
  if family==80:
   Q(t+0x48,0x20a000);W(t+0x64,1);W(0x20a000,52700)
   Q(0x49afff0,0x20b000);Q(0x20b000,0x20c000);Q(0x20c000,0x20d000);Q(0x20d4d8,0x20e000);Q(0x20e058,0x20f000);Q(0x20f000,0x20f100);Q(0x20f370,noop+4)
   u.mem_write(noop+4,bytes.fromhex('c0035fd6'));Q(0x4b306d8,0x3603df0);u.mem_write(0x3603df0,old.data(0x3603df0,0x3c))
   def hook(uc,a,n,user):
    if a==noop+4:uc.reg_write(old.UC_ARM64_REG_X0,cfgId)
   u.hook_add(old.UC_HOOK_CODE,hook)
  Q(0x4ad0920,0x207000)'''
s=s.replace(needle,replace).replace("return {'preparedSelfAndCandidateSame':same", "return {'family':family,'actorType':actorType,'cfgId':cfgId,'preparedSelfAndCandidateSame':same")
s=s.replace('u.emu_start(0x2c559c4',"u.hook_add(old.UC_HOOK_MEM_INVALID,lambda uc,access,addr,size,value,user: print('BAD',hex(uc.reg_read(old.UC_ARM64_REG_PC)),hex(addr)) or False)\n u.emu_start(0x2c559c4")
ns=dict(vars(old));ns['old']=old;exec(s,ns);fixture=ns['fixture']
if __name__=='__main__':
 for f in[30,80]:
  for ty,cfg in[(0,169),(1,1670),(1,52700)]:
   try:print(fixture(f,ty,cfg))
   except Exception as e:print('FAIL',f,ty,cfg,e);raise
