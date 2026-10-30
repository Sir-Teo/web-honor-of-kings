"""Original full FilterTargetType monster→hero aggregate and native condition routing."""
from pathlib import Path
import inspect,ast,struct
import build_native_hou_yi_passive_gate as old
s=inspect.getsource(old.fixture).replace('def fixture(layers,same=True,aggregate=False):','def buff_fixture(layers,buffId=915118):\n same,aggregate=False,True')
s=s.replace('B(t+0x113,1);B(t+0x120,1);W(t+0xc0,169920);W(t+0xc4,5);W(t+0xc8,3)','B(c+0x2e,1);B(t+0x113,0);B(t+0x120,1);W(t+0xc0,buffId);W(t+0xc4,3);W(t+0xc8,1)')
s=s.replace('(0x300000,0x10000)', '(0x300000,0x10000),(0x49b0000,4096)')
s=s.replace('Q(0x4ad0920,0x207000)', 'Q(0x4ad0920,0x207000);Q(0x49b0448,0x207100);Q(0x207100,0x207200)')
s=s.replace('W(context+0x10,169920);','W(context+0x10,buffId);')
s=s.replace('if not same:W(actor+0x80c,7)', 'if not same:\n  W(actor+0x80c,7);W(actor+0x58,1);W(actor+0x858,0);Q(actor+0xa00,buff);W(actor+0xa08,7)')
s=s.replace("return {'preparedSelfAndCandidateSame':same,'matching169920Layers':layers,'selfStageResult':equality,'selectedStagesResult':bool(u.mem_read(c+0x2e,1)[0])}","return dict(layers=layers,buffId=buffId,sourceActorType=1,targetActorType=0,result=bool(u.mem_read(c+0x2e,1)[0]))")
s=s.replace('u.emu_start(0x2c559c4',"u.hook_add(UC_HOOK_MEM_INVALID,lambda c,access,address,size,value,user:print('HOST READ',hex(c.reg_read(UC_ARM64_REG_PC)),hex(address))or False)\n u.emu_start(0x2c559c4")
ns=dict(vars(old));exec(s,ns);buff_fixture=ns['buff_fixture']
# Whole original Action forward traversal and conditional checker. Child execution is recorded, not executed.
src=(Path(__file__).parent/'build_native_angela_s2_conditional_lifecycle.py').read_text();tree=ast.parse(src);f=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='emulate');s=ast.get_source_segment(src,f)
s=s.replace('def emulate(delta,now,publish):','def conditions_fixture(values,sentinel=False):\n delta,now,publish=1,1,False')
s=s.replace('ACTIVE=[8,9,10,11,14,17,18,19,20,21,23];results={8:0x3000100}', 'ACTIVE=[8,9];results={8:0x3000100,**{i:0x3000100|int(v)for i,v in enumerate(values)}}')
s=s.replace('if i==8:B(tr+0x7b,1);W(tr+0x70,1);W(tr+0x68,now-delta);W(tr+0x18,1)', 'if False:pass')
s=s.replace('if i!=8:W(tp+8,1);W(tp+0xc,8);B(tp+0x10,1)', "if i in[8,9]:\n   W(tp+8,len(values)+int(sentinel));B(tp+0x6e,int(i==9))\n   for j in range(len(values)):W(tp+0xc+j*8,j);B(tp+0x10+j*8,int(i==9))\n   if sentinel:W(tp+0xc+len(values)*8,-1);B(tp+0x10+len(values)*8,int(i==9))")
s=s.replace('Q(A+0x190,ARR)', 'B(A+0x235,1);Q(A+0x190,ARR)')
s=s.replace('if i in [8,14,17,18]:B(tp+0x6c,1)','if False:pass')
s=s.replace('if i in [2,3,5,8]:','if False:')
s=s.replace("if i==8:results[8]=0x3000100|int(publish);B(A+0x235,1)", 'if False:pass')
s=s.replace("'dependencyPublished':publish", "'preparedResults':values")
# Load only definitions/source relocation inputs; do not run historical generator.
ns={};exec(src[:src.index('def emulate')],ns);ns['rs']={a:t for a,t in ns['rs'].items()if any(p<=a<p+4096 for p in[0x4acf000,0x4ad0000,0x4a4e000,0x4a58000,0x4baa000,0x4bc9000,0x4a96000])};exec(s,ns);_conditions=ns['conditions_fixture']
def conditions_fixture(values,sentinel=False):
 r=_conditions(values,sentinel);return dict(results=values,sentinel=sentinel,selectedTracks=[v[1]for v in r['trace']if v[0]=='update'])
