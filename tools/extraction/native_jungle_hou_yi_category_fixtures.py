import sys,json,struct
sys.path.insert(0,'/Users/teodev/Developer/web-honor-of-kings/tools/extraction')
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def fixture(row,flight):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2f4c000,0x1000),(0x10f9000,4096),(0x4a4c000,4096),(0x22f1000,4096),(0x4a78000,4096),(0x49b0000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2f4c2c0,data(0x2f4c2c0,0xb2c))
 j=json.loads((ROOT/'public/reference/native-combat/angela-s1-hit-filters.json').read_bytes());u.mem_write(0x10f9bf2,bytes.fromhex(j['captures']['actor-kind-jump-table']['bytesHex']))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]))
 ret=0x100000;u.mem_write(0x22f1c20,data(0x22f1c20,0x68));Q(0x4a4cb40,0x22f1c20);Q(0x4a78df8,0x207000)
 c=0x200000;t=0x201000;actor=0x202000;static=0x203000;raw=0x204000;candidate=0x205000;controller=0x206000
 Q(c+0xc8,t);Q(candidate,actor);W(candidate+8,7);W(actor+0xc,7);W(actor+0x50,struct.unpack_from('<I',row)[0]);W(actor+0x58,1);Q(actor+0xc8,static);Q(actor+0x158,controller);Q(controller+0x658,raw);Q(static+0x150,raw);B(static+0x172,row[0xcd]);u.mem_write(raw,row)
 B(t+0x25a,int(flight));B(t+0x261,int(flight));B(t+0x262,1);W(t+0x158,-1)
 for r,v in [(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,candidate),(UC_ARM64_REG_X2,candidate),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2f4c2c0,ret,count=10000)
 return bool(u.reg_read(UC_ARM64_REG_W0)&1)

def control_fixture(row):
 import native_arthur_s1_charged_fixtures as category
 source=category.s.replace("'baseControl':[0x104,0x105,0x109,0x10e]","'baseControl':[0x109,0x10e]").replace('W(t+0xc4,5)','W(t+0xc4,0)')
 source=source.replace('W(0x2090cc,3 if advanced else 0);','u.mem_write(0x209000,PREPARED_ROW);B(0x209172,PREPARED_ROW[0xcd]);Q(0x209150,0x209000);')
 ns=dict(category.ns);ns['PREPARED_ROW']=row;exec(source,ns)
 return ns['fixture']('baseControl',1,struct.unpack_from('<I',row)[0],True)['selectedStagesResult']
