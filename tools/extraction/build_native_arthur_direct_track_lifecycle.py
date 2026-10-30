"""Original conditional traversal and Tick runner, persistent multi-pass state."""
from pathlib import Path
import ast,json,hashlib,struct
from unicorn import *
from unicorn.arm64_const import *
import sys
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel as rs
root=Path(__file__).resolve().parents[2]
s=Path('tools/extraction/build_native_angela_s2_conditional_lifecycle.py').read_text();tree=ast.parse(s)
src=ast.get_source_segment(s,next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='emulate'))
src=src.replace('def emulate(delta,now,publish):','def sequence(samples):\n delta=0;now=0;publish=False')
src=src.replace('(0x2d1f36c,0x30)', '(0x2d1f36c,0x3c4)')
src=src.replace('W(A+0x1ac,24);W(A+0x244,24)', 'W(A+0x1ac,35);W(A+0x244,35)')
src=src.replace('ACTIVE=[8,9,10,11,14,17,18,19,20,21,23]', 'ACTIVE=[32,33,34]')
src=src.replace('range(24)', 'range(35)')
src=src.replace('  if i==8:B(tr+0x7b,1);W(tr+0x70,1);W(tr+0x68,now-delta);W(tr+0x18,1)\n','')
src=src.replace('  if i!=8:W(tp+8,1);W(tp+0xc,8);B(tp+0x10,1)', '''  if i in ACTIVE:
   deps=[29,30,31] if i in [32,33] else [31]
   W(tp+8,len(deps))
   for j,k in enumerate(deps):W(tp+0xc+j*8,k);B(tp+0x10+j*8,1)''')
src=src.replace('  if i in [2,3,5,8]:B(tr+0x7b,1);W(tr+0x34,1);Q(tr+0x38,ev)', '  Q(VT+0xb0,stub(0x204300+i*8,"enter"))')
src=src.replace("  elif name=='runtrack':", "  elif name=='enter':trace.append(['enter',rw(x1-0x50+0x74)])\n  elif name=='runtrack':")
start=src.index("   if i==8:results")
end=src.index(' u.hook_add',start)
src=src[:start]+"   uc.reg_write(UC_ARM64_REG_PC,0x2d1f39c)\n"+src[end:]
start=src.index(' u.hook_add')
src=src[:start]+''' u.hook_add(UC_HOOK_CODE,hook)
 output=[]
 for sample in samples:
  delta,now,predicates=sample;trace.clear()
  for k,v in predicates.items():results[int(k)]=0x3000100|int(v)
  W(A+0x108,delta);W(A+0x120,1200);W(A+0x148,now);B(A+0x235,1)
  for r,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,A),(UC_ARM64_REG_W1,now),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
  u.emu_start(0x2d26e90,RET,count=100000)
  output.append({'delta':delta,'rootMs':now,'predicates':predicates,'trace':list(trace),'tracks':{str(i):{'current':rw(TRACKS+i*0x100+0x68),'previous':rw(TRACKS+i*0x100+0x6c),'starts':rw(TRACKS+i*0x100+0x70),'active':bool(u.mem_read(TRACKS+i*0x100+0x7b,1)[0]),'finished':bool(u.mem_read(TRACKS+i*0x100+0x7c,1)[0])} for i in ACTIVE}})
 return output
'''
exec(src,globals())
def p(v,hero=True):return {29:True,30:hero,31:v}
fixtures=[{'name':n,'passes':sequence(s)} for n,s in [
 ('late-first-true',[(66,66,p(False)),(66,726,p(True)),(66,792,p(False)),(66,858,p(True))]),
 ('zero-first-true',[(0,0,p(True)),(0,0,p(False)),(17,717,p(False)),(17,734,p(True))]),
 ('split-target-gates',[(30,700,p(True,False)),(30,730,p(True,True)),(30,760,p(True,False)),(30,790,p(True,True))]),
 ('at-root-clamp',[(1,1200,p(True)),(0,1200,p(True))])]]
for f in fixtures:
 print(f['name'],json.dumps(f['passes']))
sha=lambda b:hashlib.sha256(b).hexdigest()
proof={'schemaVersion':1,'authority':'Unchanged original ARM64 conditional Action traversal, condition selector, track start/clock/stop, and complete single Tick runner executed offline in Unicorn. No target calls or writes.','fixtures':fixtures,'code':[{'rva':hex(a),'length':n,'bytesHex':data(a,n).hex(),'sha256':sha(data(a,n))} for a,n in [(0x2d26e90,0x2ac),(0x2d202ec,0x4d0),(0x2d1ffe0,0x168),(0x2d1f36c,0x3c4),(0x2d20180,0x140),(0x2d20bcc,0xa4)]],'limits':['Action108 effective delta and current root148 are supplied, not inferred from wall time. Predicate result table is supplied by host; no movement, filters or distance bodies executed.','Only ordinary enabled tracks, no conditional expression, normal flags, valid handles, dirty result table, no reentrant callbacks and no external StopTrack/Reset are modeled.','Event enter bodies are recorded callbacks. Buff allocation, admission and child startup remain separate.','Prepared track arrays preserve selected direct track condition lists and Tick start0; unrelated tracks are skipped finished slots.']}
graphpath=root/'public/reference/native-combat/skill-damage-types.json'
graph=next(g for g in json.loads(graphpath.read_text())['programs'] if g['key']=='028a0b0570c683ff')
proof['sourceTracks']=[t for t in graph['tracks'] if t['index'] in [29,30,31,32,33,34]]
assert [t['conditions'] for t in proof['sourceTracks'][3:]]==[[{'id':i,'value':True} for i in [29,30,31]],[{'id':i,'value':True} for i in [29,30,31]],[{'id':31,'value':True}]]
proof['dependencies']=[{'url':'/reference/native-combat/skill-damage-types.json','sha256':sha(graphpath.read_bytes())}]
out=root/'public/reference/native-combat/arthur-direct-track-lifecycle.json';out.write_text(json.dumps(proof,indent=2)+'\n')
(root/'src/native-arthur-direct-track-lifecycle-profile.ts').write_text('export const NATIVE_ARTHUR_DIRECT_TRACK_LIFECYCLE_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-direct-track-lifecycle.json','sha256':sha(out.read_bytes())})+' as const;\n')
