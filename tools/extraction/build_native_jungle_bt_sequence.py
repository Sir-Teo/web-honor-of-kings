#!/usr/bin/env python3
"""Exact selected XML Loop/LoopUntil/Sequence kernels with original ARM fixtures."""
from pathlib import Path
import json,hashlib,sys,itertools
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
from native_jungle_bt_sequence_fixture import decorator,sequence
sha=lambda b:hashlib.sha256(b).hexdigest()
cap=REF/'recovered/arthur-solo/current-ai-lifecycle-constants-1029-gl';summary=json.loads((cap/'summary.json').read_bytes());assert summary['stableUsedBytes']
# Capture receipt file names are checked by source address, never inferred from nearby strings.
strings=[]
for r in summary['receipts']:
 if r['name'].endswith('-end'):continue
 if int(r['address'],16)-int(summary['bias'],16)not in[0x102e989,0x105f236,0x10d0e94]:continue
 p=cap/(r['name']+'.bin');b=p.read_bytes();assert b==(cap/(r['name']+'-end.bin')).read_bytes();name=b.split(b'\0')[0].decode();strings.append(dict(rva=hex(int(r['address'],16)-int(summary['bias'],16)),bytesHex=b.hex(),sha256=sha(b),text=name))
assert {s['text']for s in strings}=={'DecorateWhenChildEnds','Count','DoneWithinFrame'}
code=[]
for label,a,n in [('generic-decorator',0x2666378,0x5c),('until-decorate',0x2667d60,0x4c),('outer-update',0x2668754,0xe4),('outer-decorate',0x2668844,0x34),('sequence-kernel',0x26701f4,0xc0),('sequence-onenter',0x2669a74,0x10),('task-exec',0x2662a44,0x150),('task-onenter',0x2662ff8,0x54),('selector-loop-update',0x266a328,0x1b4),('decorate-when-child-ends-load',0x2679844,0xa8),('count-load',0x267b754,0xb4),('done-within-frame-load',0x267cc58,0xd4),('until-load',0x267c18c,0xe0),('sequence-endcondition-check',0x266e91c,0x30)]:
 b=read(a,n);code.append(dict(label=label,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
r=source_relocations();slots={hex(a):hex(r[a][1])for a in[0x49c0cb8,0x49ee210,0x4a1c8b0,0x49c0c38,0x49ee110,0x4a1c7b0,0x49c0b68,0x49edf70,0x4a1c610,0x49c0b58,0x49edf50,0x4a1c5f0,0x4a78f48,0x4a791e0,0x4a7a088,0x4a7a098,0x4a78ce8]}
vtables={}
for name,vt in[('until',0x461a5d0),('outer',0x461a888),('sequence',0x461aec0),('selectorLoop',0x461b240)]:vtables[name]=dict(rva=hex(vt),methods={hex(o):resolve(r[vt+o][1])for o in[0x98,0xb0]if vt+o in r})
deps=[ROOT/'public/reference/native-jungle-combat/alternate/behaviors.json',ROOT/'public/reference/native-jungle-combat/ai-skill-methods.json',ROOT/'src/native-jungle-bt-sequence.ts']
p=dict(schemaVersion=1,authority='Selected ordinary infinite LoopUntil(true), non-same-frame infinite outer Loop, and prepared Sequence kernels. No complete native AI/target/use/manager adapter.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],capture=dict(path=str(cap/'summary.json'),sha256=sha((cap/'summary.json').read_bytes())),propertyLiterals=strings,sourceSlots=slots,sourceVtables=vtables,code=code,decoratorFixtures=[decorator(k,i,c)for k,i,c in itertools.product(['until','outer'],[1,2,3],[1,2,3])],sequenceFixtures=[sequence(i,incoming,list(children))for i,incoming,children in itertools.product([0,1,2],[1,2,3],itertools.product([1,2,3],repeat=3))],emulation=dict(targetCalls=0,originalKernels=True,calleeStubs=['prepared child result only'],sequenceEndCondition='Original266e91c withnodeA0null'),admission=dict(selectedKernelArithmetic=True,preparedChildResults=True,fullSelectorPreconditions=False,fullCombatCycle=False),limits=['Sequence requires source nodeA0 absent/invalid; a valid dynamic end-condition callback rejects in helper.','Exact Jaguar authored Count−1/Untiltrue/DecorateWhenChildEndstrue/DoneWithinFramefalse are required; other branch combinations are not aliased.','Sequence advances successful children in one explicit tree update, holds running index, and returns failure unchanged.','Task executor only calls onenter for previousstatus!=3; Sequenceonenter resetsindex80=0. Source caller/virtualmethods retained; no general custom enter/exit callbacks simulated.','SelectorLoop full source update is retained but not yet emulated; current precondition/interrupt/target search results remain caller admissions.','No fixed-millisecond repeat timer or accepted-cast bypass is created. Action lifecycle, cache execution and source manager phase order remain separate.'])
out=ROOT/'public/reference/native-jungle-combat/ai-bt-sequence.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(p['sequenceFixtures']))
