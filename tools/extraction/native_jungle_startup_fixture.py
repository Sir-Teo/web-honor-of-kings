"""New offline original startup→zero-update and map group loop fixture. No old producers run."""
import ast,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,data
p=ROOT/'tools/extraction/native_jungle_timer_fixture.py';s=p.read_text();n=next(n for n in ast.parse(s).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');s=ast.get_source_segment(s,n)
s=s.replace('operation="timer",pending=0','operation="startup",pending=0,active=False,trigger=False,minimum=0,maximum=0,currentDifficulty=1')
s=s.replace(' u=Uc(', ' u=Uc(').replace(' def q(a,v):'," for page in[0x36b8000,0x36a5000,0x4b37000,0x4bb0000,0x10007000,0x10008000,0x10009000,0x3d6a000]:u.mem_map(page,4096)\n def q(a,v):")
s=s.replace(' slots={};i=0'," for a,n in[(0x36b77d0,0x134),(0x36b6e08,0x54),(0x36b80e0,0x90),(0x36a53d0,8),(0x3d6a064,0x5c)]:u.mem_write(a,data(a,n))\n slots={};i=0")
s=s.replace(' q(0x4b38288'," for slot,name in[(0x4b382f8,'base-member-reset'),(0x4bb07b8,'map-registration')]:stub(slot,name)\n q(0x4b38560,0x36b80e0);q(0x4b38450,0x36b6e98);q(0x4b370f8,0x36a53d0);q(0x100010d8,0x36b6e08)\n q(0x4b38288")
s=s.replace(' calls=[]'," byte(0x10000034,int(active));byte(0x100002a0,int(trigger));w(0x100001dc,countdown);w(0x10000234,minimum);w(0x10000238,maximum);q(0x10006400,0x10007000);w(0x1000705c,currentDifficulty);q(0x100063b8,0x10008000);q(0x10008088,0x10009000)\n calls=[]")
s=s.replace(' if a in slots:'," if a==0x3d6a0c0:uc.emu_stop()\n  if a in slots:")
s=s.replace(' try:u.emu_start(0x36b6e98 if operation=="timer" else 0x36b911c,0x11000ff0,count=3000)'," if operation=='map-loop':\n  q(0x10008140,0x10009000);w(0x1000815c,1);q(0x10009000,0x10000000);u.reg_write(UC_ARM64_REG_X19,0x10008000);u.reg_write(UC_ARM64_REG_W20,delta);u.reg_write(UC_ARM64_REG_X27,0x4a4e000);u.reg_write(UC_ARM64_REG_X0,0)\n try:u.emu_start(0x36b77d0 if operation=='startup' else 0x3d6a064,0x11000ff0,count=5000)")
s=s.replace("'calls':calls}","'calls':calls,'activeBefore':active,'triggerSpawn':trigger,'minimum':minimum,'maximum':maximum,'currentDifficulty':currentDifficulty,'activeAfter':bool(u.mem_read(0x10000034,1)[0]),'finiteCountAfter':r(0x10000244),'preDisplayAfter':r(0x10000250)}")
exec(s,globals())
if __name__=='__main__':
 for a in[(10,0),(0,0),(10,0,True,0,0,'startup',0,True),(10,0,True,0,0,'startup',0,False,True),(10,0,True,0,0,'startup',0,False,False,2,0,1)]:print(fixture(*a))
 print(fixture(10,9,operation='map-loop',active=True));print(fixture(10,9,operation='map-loop',active=False))
