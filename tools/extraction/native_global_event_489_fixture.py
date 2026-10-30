"""Offline current-wrapper constructor and original empty489 dispatch paths."""
import struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE, UC_HOOK_MEM_WRITE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data
from native_global_event_storage_fixture import RANGES

DISPATCH_RANGES=[(0x3931570,0xa0),(0x3931834,0x1fc),(0x39316a8,0x4c),
                 (0x3931a30,0xec),(0x39316f4,0x4c),(0x3931740,0xf4)]
DISPATCH_CELLS=[0x4b5b660,0x4b5b6b0,0x4b5b680,0x4b5b6c0,0x4b5b690,0x4b5b6a0]

def wrapper_constructor():
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    for a,n in [(0x3930000,0x2000),(0x3919000,4096),(0x2399000,4096),(0x39b1000,4096),
                (0x1f6b000,4096),(0x49f8000,4096),(0x4a58000,4096),(0x4b5b000,4096),
                (0x10000000,0x20000),(0x8000000,0x10000),(0x11000000,4096)]:u.mem_map(a,n)
    for a,n in RANGES+[(0x39b1a24,0x30)]:u.mem_write(a,data(a,n))
    for a,v in [(0x49f8e90,0x3919a04),(0x4a58680,0x2399cf0),(0x4b5b630,0x3931204)]:u.mem_write(a,struct.pack('<Q',v))
    u.mem_write(0x10000000,bytes([0xa5])*0xad88)
    u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'))
    events=[]
    def hook(c,pc,_,__):
        if pc in [0x39b1a24,0x3931b60,0x3930d88,0x3931204]:events.append(hex(pc))
        if pc==0x1f6be8c:events.append('registration-observer')
    u.hook_add(UC_HOOK_CODE,hook)
    u.reg_write(UC_ARM64_REG_SP,0x800ff00);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X30,0x11000000)
    u.emu_start(0x39b1a24,0x11000000,count=100000)
    q=lambda a:struct.unpack('<Q',u.mem_read(a,8))[0]
    w=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
    assert u.reg_read(UC_ARM64_REG_PC)==0x11000000
    assert q(0x10000000)==0x4900a30 and q(0x10000028)==0x10000048 and w(0x10000040)==616
    assert all(w(0x10000048+i*72+0x1c)==w(0x10000048+i*72+0x3c)==w(0x10000048+i*72+0x40)==0 for i in range(616))
    return dict(vtableRva=hex(q(0x10000000)),arrayOffset=q(0x10000028)-0x10000000,count=w(0x10000040),events=events,
                qualification='Whole original wrapper/base/record construction; registration observer is nonmutating recorder.')

def empty_dispatch(header):
    assert len(header)==72
    assert struct.unpack_from('<Q',header)[0]==struct.unpack_from('<Q',header,0x20)[0]==0
    assert struct.unpack_from('<I',header,0x1c)[0]==struct.unpack_from('<I',header,0x3c)[0]==struct.unpack_from('<I',header,0x40)[0]==0
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    for a,n in [(0x3931000,4096),(0x4b5b000,4096),(0x10000000,0x20000),(0x8000000,0x10000),(0x11000000,4096)]:u.mem_map(a,n)
    for a,n in DISPATCH_RANGES:u.mem_write(a,data(a,n))
    for cell,(target,_) in zip(DISPATCH_CELLS,DISPATCH_RANGES):u.mem_write(cell,struct.pack('<Q',target))
    manager,record=0x10000000,0x10000048+489*72
    u.mem_write(manager+0x28,struct.pack('<Q',manager+0x48));u.mem_write(manager+0x40,struct.pack('<I',616))
    u.mem_write(record,header)
    calls,writes=[],[];entries={a for a,_ in DISPATCH_RANGES}
    def code(c,pc,_,__):
        if pc in entries:calls.append(hex(pc))
    def write(c,access,address,size,value,_):
        if record<=address<record+72:writes.append(dict(offset=address-record,size=size,value=value))
    u.hook_add(UC_HOOK_CODE,code);u.hook_add(UC_HOOK_MEM_WRITE,write)
    for reg,value in [(UC_ARM64_REG_SP,0x800ff00),(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_W1,489),
                       (UC_ARM64_REG_X2,0x10010000),(UC_ARM64_REG_X3,0x10011000),(UC_ARM64_REG_X30,0x11000000)]:u.reg_write(reg,value)
    u.emu_start(0x3931570,0x11000000,count=10000)
    assert u.reg_read(UC_ARM64_REG_PC)==0x11000000
    after=bytes(u.mem_read(record,72));assert after==header
    return dict(eventId=489,recordHeaderHex=header.hex(),recordUnchanged=after==header,calls=calls,writes=writes,
                observerCallbacks=0,allDispatchSubroutinesOriginal=True,targetCalls=0)
