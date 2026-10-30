"""Execute retained original inline global-event storage construction offline."""
import struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

RANGES=[(0x3931b60,0xb0),(0x3930d88,0x7c),(0x3919a04,0x2c),
        (0x2399cf0,0x48),(0x3931204,0x20)]

def fixture(base=0x10000000, fill=0xa5):
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    for a,n in [(0x3930000,0x2000),(0x3919000,4096),(0x2399000,4096),
                (0x1f6b000,4096),(0x49f8000,4096),(0x4a58000,4096),
                (0x4b5b000,4096),(base,0x20000),(0x8000000,0x10000),(0x11000000,4096)]:
        u.mem_map(a,n)
    for a,n in RANGES:u.mem_write(a,data(a,n))
    q=lambda a,v:u.mem_write(a,struct.pack('<Q',v))
    r=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
    rq=lambda a:struct.unpack('<Q',u.mem_read(a,8))[0]
    u.mem_write(base,bytes([fill])*0xad88)
    for a,v in [(0x49f8e90,0x3919a04),(0x4a58680,0x2399cf0),(0x4b5b630,0x3931204)]:q(a,v)
    # Registration observer is a declared nonmutating recorder, not the original implementation.
    u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'))
    registrations=[]
    def hook(c,pc,_,__):
        if pc==0x1f6be8c:registrations.append(hex(c.reg_read(UC_ARM64_REG_X0)-base))
    u.hook_add(UC_HOOK_CODE,hook)
    u.reg_write(UC_ARM64_REG_SP,0x800ff00)
    u.reg_write(UC_ARM64_REG_X0,base)
    u.reg_write(UC_ARM64_REG_X30,0x11000000)
    u.emu_start(0x3931b60,0x11000000,count=100000)
    assert u.reg_read(UC_ARM64_REG_PC)==0x11000000
    rows=[]
    for i in range(616):
        p=base+0x48+i*0x48
        rows.append(dict(index=i,offset=p-base,mainPointer=rq(p),mainCount=r(p+0x1c),
            oncePointer=rq(p+0x20),onceCount=r(p+0x3c),dispatchAndFlags40=r(p+0x40)))
    assert all(v['mainPointer']==v['mainCount']==v['oncePointer']==v['onceCount']==v['dispatchAndFlags40']==0 for v in rows)
    assert rq(base+0x28)==base+0x48 and r(base+0x40)==616
    return dict(base=hex(base),prefillByte=fill,vtableRva=hex(rq(base)),
        arrayOffset=rq(base+0x28)-base,count=r(base+0x40),stride=72,
        event489=rows[489],lastRecord=rows[-1],constructedRecords=len(rows),registrationOffsets=registrations,
        originalFunctions=[hex(a) for a,_ in RANGES])

if __name__=='__main__':
    import json
    print(json.dumps(fixture(),indent=2))
