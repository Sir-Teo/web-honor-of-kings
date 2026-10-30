"""Persistent U1 conditional traversal with original distance wrapper/body/publication."""
from pathlib import Path
# Read preparation strings without executing any existing proof generator.
s=Path('tools/extraction/build_native_arthur_predicate_lifecycle.py').read_text();exec(s.split('\nexec(src,globals())')[0],globals())
src=src.replace('def sequence_predicates(samples):','def sequence_ultimate(samples):')
src=src.replace('(0x2a99000,0x1000)', '(0x2ab3000,0x1000),(0x22cd000,0x1000),(0x4b52000,0x1000),(0x4a4a000,0x1000),(0x10f8000,0x1000),(0x4ab0000,0x2000),(0x2a99000,0x1000)')
src=src.replace('for a,n in [(0x2d280d0','for a,n in [(0x2ab355c,0x43c),(0x22cd3c0,0x90),(0x2d280d0')
src=src.replace('ACTIVE=[29,30,31,32,33,34]','ACTIVE=[10,14]').replace('range(35)','range(19)').replace('W(A+0x1ac,35);W(A+0x244,35)','W(A+0x1ac,19);W(A+0x244,19)')
src=src.replace('if i in [29,30,31]:B(tp+0x6c,1)','if i==10:B(tp+0x6c,1)')
src=src.replace('deps=[12] if i in [29,30,31] else [29,30,31] if i in [32,33] else [31]','deps=[9] if i==10 else [10]')
src=src.replace("Q(ev+0x18,tr)","Q(ev+0x18,tr);Q(ev+0x10,0x208000)")
src=src.replace("Q(VT+0xc8,stub(0x204600,'packed'))", "Q(VT+0xc8,0x2ab3688)")
src=src.replace(' u.hook_add(UC_HOOK_CODE,hook)', '''
 u.mem_write(0x10f8aca,Path('/Users/teodev/Developer/hok-reference/recovered/arthur-s1-lifecycle/distance-comparator.bin').read_bytes())
 W(0x208048,0);W(0x20804c,1);W(0x208050,4000);W(0x208054,1)
 Q(0x4ab1b18,0x2ab36a8);Q(0x4ab0608,0x2a99f88);Q(0x4a4aa20,0x22cd3c0)
 stub(0x4ad03f0,'actor');stub(0x4b523f8,'point')
 for h,a,p in[(0x20c000,0x20a000,0x20e000),(0x20d000,0x20b000,0x20f000)]:Q(h,a);W(h+8,7);W(a+0xc,7);Q(a+0x250,p)
 u.hook_add(UC_HOOK_CODE,hook)''')
src=src.replace("if i in [29,30,31]:uc.reg_write(UC_ARM64_REG_PC,0x2a99f88)","if i==10:uc.reg_write(UC_ARM64_REG_PC,0x2ab355c)")
src=src.replace("  elif name=='packed':", "  elif name=='actor':uc.reg_write(UC_ARM64_REG_X0,0x20c000 if uc.reg_read(UC_ARM64_REG_W1)==0 else 0x20d000)\n  elif name=='point':pass\n  elif name=='packed':")
src=src.replace('delta,now,move,computed=sample;predicates={12:move};trace.clear()', '''delta,now,move,source,target,valid,dirty=sample;trace.clear()
  for p,point in[(0x20e000,source),(0x20f000,target)]:
   for j,v in enumerate(point):W(p+4*j,v)
  W(0x20b00c,7 if valid else 8)''')
src=src.replace('W(0x207000+12*8+4,0x3000100|int(move))','W(0x207000+9*8+4,0x3000100|int(move))')
src=src.replace('W(0x207000+9*8+4,0x3000100|int(move))', '''if dirty is None:
   B(A+0x235,0);Q(0x209800,TRACKS+9*0x100)
   for r,v in[(UC_ARM64_REG_X0,A),(UC_ARM64_REG_X1,0x209800),(UC_ARM64_REG_W2,int(move)),(UC_ARM64_REG_W3,1),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
   u.emu_start(0x2d28134,RET,count=2000);dirty=bool(u.mem_read(A+0x235,1)[0])
  else:W(0x207000+9*8+4,0x3000100|int(move))''')
src=src.replace('W(A+0x120,1200)','W(A+0x120,2000)').replace('B(A+0x235,1)\n  for r,v','B(A+0x235,int(dirty))\n  for r,v')
src=src.replace("'move12Result':move,'computed':computed,'published':{str(i):bool(rw(0x207000+i*8+4)&1)for i in [29,30,31]}","'move9Result':move,'source':source,'target':target,'validTargetGeneration':valid,'incomingDirty':dirty,'published':{str(i):bool(rw(0x207000+i*8+4)&1)for i in [10,14]}")
exec(src,globals())
def fixture(name,steps):return {'name':name,'passes':sequence_ultimate(steps)}
def fixtures():
 S=(0,0,0);near=(3999,99999,0);edge=(4000,0,0);far=(6000,0,0)
 return [fixture('fresh-wait-move-then-same-pass',[(150,150,False,S,near,True,True),(1,151,False,S,near,True,False),(66,217,True,S,near,True,True),(66,283,False,S,far,True,True)]),fixture('late-cross350',[(350,350,False,S,far,True,True),(1,351,True,S,near,True,True),(66,417,True,S,near,True,False)]),fixture('first-false-consumed',[(66,217,True,S,edge,True,True),(66,283,True,S,near,True,True)]),fixture('zero-activation-retained',[(0,151,True,S,near,True,True),(0,151,False,S,near,True,True),(17,168,False,S,near,True,False)]),fixture('invalid-target-consumed-no-publication',[(66,217,True,S,near,False,True),(66,283,True,S,near,True,True)]),fixture('dirty-false-no-admission',[(1,151,True,S,near,True,False),(1,152,True,S,near,True,True)]),fixture('ongoing-false-then-true-at350',[(66,216,False,S,far,True,False),(66,282,False,S,far,True,False),(68,350,True,S,near,True,True)])]
def coherent_fixture():
 S=(0,0,0);near=(3999,0,0)
 return fixture('native-move9-setter-to-direct',[(150,150,False,S,near,True,None),(0,151,True,S,near,True,None),(0,151,True,S,near,True,None),(1,152,False,S,near,True,None),(66,218,False,S,near,True,None)])
if __name__=='__main__':
 import json
 for x in fixtures()+[coherent_fixture()]:print(json.dumps(x))
