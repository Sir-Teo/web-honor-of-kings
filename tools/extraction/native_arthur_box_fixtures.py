"""Original generic Box1/Sphere2 kernel with Arthur-specific installed dimensions."""
from pathlib import Path
import ast,sys
ROOT=Path(__file__).resolve().parents[2]
# Reuse only the exact existing host harness setup, stopping before its Angela cases/output.
s=(ROOT/'tools/extraction/build_native_angela_s1_hit3d.py').read_text();ns={'__file__':str(ROOT/'tools/extraction/build_native_angela_s1_hit3d.py')};exec(s[:s.index('I=((1000')],ns)
for key in ['u','read','BOX','SPHERE','HANDLE','RETURN','word','packet','regs','setup','struct','UC_ARM64_REG_X0','UC_ARM64_REG_X1','UC_ARM64_REG_X2','UC_ARM64_REG_X19']:globals()[key]=ns[key]

def dimensions(size):
 setup()
 for off,v in zip([0x84,0x88,0x8c],size):word(BOX+off,v)
 u.mem_write(0x3891848,read(0x3891848,0x60));u.reg_write(UC_ARM64_REG_X19,BOX);u.emu_start(0x3891848,0x38918a8,count=1000)
 return list(struct.unpack('<3i',u.mem_read(BOX+0x90,12))),struct.unpack('<i',u.mem_read(BOX+0x9c,4))[0]

def run(size,axes,center,sphere,radius):
 half,bound=dimensions(size);packet(BOX+0x48,center);packet(SPHERE+0x48,sphere)
 for off,axis in zip([0xa0,0xb0,0xc0],axes):packet(BOX+off,axis)
 word(SPHERE+0x88,radius);regs();u.reg_write(UC_ARM64_REG_X0,BOX);u.reg_write(UC_ARM64_REG_X1,HANDLE);u.emu_start(0x3892c64,RETURN,count=20000);hit=bool(u.reg_read(UC_ARM64_REG_X0)&1)
 regs();u.reg_write(UC_ARM64_REG_X0,BOX);u.reg_write(UC_ARM64_REG_X1,(sphere[0]&0xffffffff)|((sphere[1]&0xffffffff)<<32));u.reg_write(UC_ARM64_REG_X2,sphere[2]&0xffffffff);u.emu_start(0x3893eb4,RETURN,count=20000);xy=u.reg_read(UC_ARM64_REG_X0);z=u.reg_read(UC_ARM64_REG_X1)
 s32=lambda v:((v+2**31)%2**32)-2**31
 return dict(fullSizeRaw=dict(zip('xyz',size)),halfExtentsRaw=dict(zip('xyz',half)),boxBoundRaw=bound,boxCenterRaw=dict(zip('xyz',center)),sphereCenterRaw=dict(zip('xyz',sphere)),rightAxisRaw=dict(zip('xyz',axes[0])),upAxisRaw=dict(zip('xyz',axes[1])),forwardAxisRaw=dict(zip('xyz',axes[2])),effectiveSphereRadiusRaw=radius,closestPointRaw=dict(x=s32(xy),y=s32(xy>>32),z=s32(z)),overlap=hit)
# Execute the whole existing ordinary SpawnObject helper for the branch's translation.
s=(ROOT/'tools/extraction/native_hou_yi_s1_sector_spawn_fixture.py').read_text();tree=ast.parse(s);node=next(x for x in tree.body if isinstance(x,ast.FunctionDef)and x.name=='run');text=ast.get_source_segment(s,node).replace('def run(position,forward,direction):','def spawn(position,forward,direction,translation):').replace('V(c+0x48,[0,0,-250])','V(c+0x48,translation)')
exec(compile(text,__file__,'exec'),dict(ns),globals())
