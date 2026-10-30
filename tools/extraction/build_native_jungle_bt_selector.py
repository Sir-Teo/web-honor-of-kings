#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,itertools,sys
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
from native_jungle_bt_selector_fixture import selector
sha=lambda b:hashlib.sha256(b).hexdigest()
code=[]
for label,a,n in [('selector-update',0x266a328,0x1b4),('precondition-child',0x266a09c,8),('action-child',0x266a0a4,12),('onenter',0x266a2f0,0x20)]:
 b=read(a,n);code.append(dict(label=label,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
r=source_relocations();deps=[ROOT/'src/native-jungle-bt-selector.ts',ROOT/'public/reference/native-jungle-combat/ai-bt-sequence.json',ROOT/'public/reference/native-jungle-combat/alternate/behaviors.json']
p=dict(schemaVersion=1,authority='Whole original SelectorLoop kernel with prepared child execution; not a full jungle AI scheduler.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],code=code,slots={hex(x):resolve(r[x][1])for x in [0x4a79818,0x4a79828,0x4a78b58,0x4a78b78]},fixtures=[selector(a,i,list(p),list(c))for a,i,p,c in itertools.product([-1,0,1,2],[1,2,3],itertools.product([1,2,3],repeat=3),itertools.product([1,2,3],repeat=3))],emulation=dict(targetCalls=0,originalWholeUpdate=True,originalChildGetters=True,stubs=['Prepared generic child execution result','Abort recorded without lifecycle execution']),admission=dict(preparedKernel=True,fullCombatCycle=False),limits=['Fixture branch statuses start at zero; outputs report writes from this update, not arbitrary persisted task bytes.','Old active branch abort is only reported; its recursive abort callbacks, side effects, and reentrancy require separate admission.','Incoming success returns directly. Incoming failure scans after stored active; running reevaluates from first precondition.','Success returns without another action this step; outer infinite loop remains running and fresh onenter resets active to -1 on next tree update.','Target selection, skill acceptance, actor-state/endurance branches, native tree installation and controller phase order remain explicit callers.'])
out=ROOT/'public/reference/native-jungle-combat/ai-bt-selector.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(p['fixtures']))
