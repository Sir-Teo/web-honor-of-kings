"""Selected R self-hit entry, immediate Buff initialization and child entry.

Execute retained original runners and Buff tail in separate prepared machines.
This composes their boundaries; it does not emulate allocation or HitTrigger.
"""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,p
sha=lambda b:hashlib.sha256(b).hexdigest()
def extract(path,name,new,edits=()):
    text=(ROOT/path).read_text()
    node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef) and n.name==name)
    source=ast.get_source_segment(text,node).replace('def '+name+'(','def '+new+'(',1)
    for old,replacement in edits:
        assert old in source;source=source.replace(old,replacement)
    exec(source,globals());return globals()[new]
runner=extract('tools/extraction/build_native_hou_yi_passive_zero_startup.py','fixture','runner',
               [('W(action+0x120,actionLength if duration else 1000)','W(action+0x120,actionLength)')])
buff=extract('tools/extraction/build_native_buff_context_startup.py','fixture','buff')
paths=['public/reference/native-combat/angela-s3-self-effect.json','public/reference/native-combat/buff-context-startup.json',
       'public/reference/native-combat/hou-yi-passive-zero-startup.json']
deps=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in paths]
assert deps[0]['sha256']=='82802be40c8ba605260bd8302e85a42c3b1148e3bc40eaaf908ee8f26d3d8ad0'
assert deps[1]['sha256']=='f0c9dba3303aea5cc8fa6064f1f7980aea9a4810219fd60e0222b9aeb0a31bf0'
base=json.loads((ROOT/paths[0]).read_bytes());trigger=base['rootTrigger'];effect=base['effectProgram'];combine=base['combine']
assert trigger['enabled'] and trigger['kind']==0 and trigger['conditions']==[]
assert trigger['eventFlags9']==trigger['eventFlagsAB']==0 and trigger['events'][0]['startMs']==0
assert combine['id']==142310 and combine['ageImmediateExecute']==1 and combine['durationMs']==3300
assert base['durationFixture']['eventDuration']==3300
durationTracks=[t for t in effect['tracks']if t['eventClass']in ['AGE::SkillFuncDuration','AGE::SuperArmorDuration']]
assert len(durationTracks)==2 and all(t['enabled'] and t['kind']==0 and t['eventFlags9']==t['eventFlagsAB']==0 and not t['conditions'] and t['events'][0]['startMs']==0 for t in durationTracks)
fixtures=[]
for rootTime,frame,valid,d73 in [(0,66,True,0),(0,0,True,0),(1,66,True,0),(16,66,True,0),(66,16,True,0),
                                (66,0,True,0),(66,1,True,0),(66,66,True,0),(66,66,True,1),(66,66,True,2),
                                (66,66,False,0),(1000,66,True,0)]:
    parent=runner(False,rootTime,0,0,3750);entered=bool(parent['events'])
    startup=buff(1,0,d73,frame,valid)if entered else None
    calls=[c for c in startup['calls']if c['operation']=='initial-update']if startup else []
    child=runner(True,calls[0]['delta'],0,3300,3300)if calls else None
    fixtures.append(dict(freshRootCurrentMs=rootTime,fullFrameDeltaMs=frame,validBuffActionHandle=valid,levelD73Byte=d73,
                         parentActionLengthMs=3750,childActionLengthMs=3300,parentRunner=parent,buffInitializer=startup,childDurationRunner=child,
                         expected=dict(selfHitEntered=entered,effectContextRequested=entered,initialUpdate=bool(calls),
                                       initialDeltaMs=calls[0]['delta']if calls else 0,
                                       initialStartZeroEventsEntered=bool(child and child['events']))))
for f in fixtures:
    e=f['expected'];assert e['selfHitEntered']==(f['freshRootCurrentMs']>0)
    assert e['initialUpdate']==(e['selfHitEntered']and f['validBuffActionHandle'])
    assert e['initialStartZeroEventsEntered']==(e['initialUpdate']and f['fullFrameDeltaMs']>0)
regions=[(0x2d1f39c,0x394),(0x36ad6d0,0x10),(0x36acc54,0x94),(0x36a6de4,0x10)]
doc=dict(schemaVersion=1,scope='Prepared fresh ordinary R track5 and independently initialized self142310 Action entry; no allocation, shield amount or full-manager simulation',
 dependencies=deps,nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),rootTrigger=trigger,combine=combine,
 durationTracks=durationTracks,sourceDurationMs=3300,fixtures=fixtures,
 fixtureGenerators=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in ['tools/extraction/build_native_hou_yi_passive_zero_startup.py','tools/extraction/build_native_buff_context_startup.py']],
 code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],
 observations=['Root ordinary unconditional HitTriggerTick track5 has local time0/self142310. In the selected fresh previous0 runner, current0 does not enter; positive1/16/66/1000 enters.',
  'After separately admitted successful combine allocation, row immediate1 writes owner60 and the actual valid-Action Buff tail requests Action.Update with whole FrameSynchr58. D73 does not veto row1.',
  'The initial child interval is the frame input, not root current time or parent event overshoot. Root1/frame66 and root66/frame16 retain66 and16 respectively.',
  'A requested child initial update of0 does not enter its fresh start0 Duration events. Positive frame input enters and updates the prepared3300-duration event at that relative time.',
  'Invalid child Action generation prevents the post-duration/update requests even after parent entry. Context request, successful Action update and effect-event entry are distinct boundaries.'],
 hostExecution=dict(engine='Unicorn ARM64 host only',targetCalls=0,composition='Separate original parent runner, row flag producer/complete Buff tail, child runner; event Enter/Update and post-duration are nonmutating recorders.',
                    fixturePreparation='Shared runner harness writes the supplied Action length for both families:3750 for parent Tick,3300 for child Duration. Original native runner instructions are unchanged.',
                    excluded=['Actual HitTrigger consumer/candidate dispatch','Buff allocation/admission and dynamic row replacement','Whole Action rate/track installation and manager snapshot iteration','Shield amount/installation and control callback effects']),
 limits=['This does not prove acceptance synchronously updates the native root, nor impose a render-frame delay. Any eligible positive inline root update counts as entry.',
  'Fresh previous0, unchanged enabled tracks, unit rate, valid source/target/selected142310 and nonmutating callbacks are explicit prepared admissions.',
  'No complete child birth/manager traversal or double-tick exclusion is inferred. Later normal Action visits require their own manager snapshot evidence.',
  'Game acceptance-time self-effect birth remains provisional at77a6dbf. This source addendum and typed helper are staged and do not change Game.',
  'Shield amount, successful installation, depletion, immunity and complete cancellation/death cleanup remain separate.'],
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/angela-r-self-effect-startup.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen source proof; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content),fixtures=len(fixtures))))
