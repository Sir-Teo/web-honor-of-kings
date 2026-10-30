"""Phase-specific original function7 auxiliary gates and negative-duration setter."""
import inspect,ast
from native_hou_yi_16930_receiver_fixtures import *
from native_hou_yi_16930_impact_fixtures import ROOT,raw
s=inspect.getsource(secondary).replace('def secondary(phase,suppressed):','def auxiliary(phase,suppressed,executionValid=True,controllerValid=True):').replace('(source+0xc,13)','(source+0xc,13 if executionValid else 14)').replace('u.hook_add(UC_HOOK_CODE,hook)',"if not controllerValid:Q(target+0x158,0)\n u.hook_add(UC_HOOK_CODE,hook)").replace('dict(phase=phase,suppressed=suppressed,events=events)','dict(phase=phase,suppressed=suppressed,executionValid=executionValid,controllerValid=controllerValid,events=events)')
exec(s,globals())
src=(ROOT/'tools/extraction/build_native_angela_s2_initial_control.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='setduration');s=ast.get_source_segment(src,node).replace('def setduration(value):','def secondary_duration(value):').replace('W(A+0x120,1500)','W(A+0x120,3000)').replace('W(E+0x34,1500)','W(E+0x34,1000)');exec(s,globals())
if __name__=='__main__':
 print([auxiliary(p,True,e,c)for p in[0,2]for e,c in[(True,True),(False,True),(True,False)]]);print(secondary_duration(-1))
