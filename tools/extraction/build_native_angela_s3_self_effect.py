"""Bounded Angela U1 self-effect graph and SuperArmor source bindings.

No production adapter, live native calls, shield arithmetic shortcut, or
universal immunity claim. Whole native duration arithmetic executes offline.
"""
from pathlib import Path
import ast
import hashlib
import json
import struct
import sys
from unicorn import *
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0, str(REF / 'recovered/angela-s3-particle-transform'))
from core_code import data, rel, dis
raw = data
sha = lambda b: hashlib.sha256(b).hexdigest()
graph_path = ROOT / 'public/reference/native-combat/skill-damage-types.json'
graph_bytes = graph_path.read_bytes()
graph = json.loads(graph_bytes)
root = next(p for p in graph['programs'] if p['key'] == 'f095c06a024f39f9')
effect = next(p for p in graph['programs'] if p['key'] == '479aea64355e79eb')
assert root['declaredDurationMs'] == 3750 and effect['declaredDurationMs'] == 1000
for p in [root, effect]:
    assert sha((REF / 'volume-0' / (p['key'] + '.bin')).read_bytes()) == p['sourceSha256']
trigger = next(t for t in root['tracks'] if t['index'] == 5)
assert trigger['eventClass'] == 'AGE::HitTriggerTick' and trigger['kind'] == 0 and not trigger['conditions']
assert {p['name']: p['value'] for p in trigger['events'][0]['properties']} == {'targetId': 0, 'SelfSkillCombineID_1': 142310}
assert effect['tracks'][0]['eventClass'] == 'AGE::SkillFuncDuration'
assert effect['tracks'][3]['eventClass'] == 'AGE::SuperArmorDuration'
assert effect['tracks'][0]['events'][0]['durationMs'] == effect['tracks'][3]['events'][0]['durationMs'] == 1000
assert effect['tracks'][0]['conditions'] == effect['tracks'][3]['conditions'] == []

combines = json.loads((REF / 'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']
table = (REF / 'volume-0' / (combines['sourceKey'] + '.bin')).read_bytes()
assert sha(table) == combines['sourceSha256']
index = next(i for i,r in enumerate(combines['rows']) if r['iCfgID'] == 142310)
row = table[152+index*1048:152+(index+1)*1048]
config = combines['rows'][index]
function = config['astSkillFuncInfo_bytes']['elements'][0]
assert function['nSkillFuncType'] == 27
params = [p['iParam'] for p in function['astSkillFuncParam_bytes']['elements']]
growth = [p['iParam'] for p in function['astSkillFuncGroup_bytes']['elements']]
assert params == [3,850,0,8800]+[0]*15 and growth == [0,450]+[0]*17
assert config['iDuration'] == 3300 and config['bAgeImmeExcute'] == 1

def source_function(path, name, edits=()):
    text = (ROOT/path).read_text()
    node = next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef) and n.name==name)
    source = ast.get_source_segment(text,node)
    for a,b in edits:
        assert a in source
        source=source.replace(a,b)
    exec(source,globals())
    return globals()[name]
duration=source_function(Path('tools/extraction/build_native_angela_s2_initial_control.py'),'duration')
assert duration()==3300
setduration=source_function(Path('tools/extraction/build_native_angela_s2_initial_control.py'),'setduration',
                           [('1500','1000')])
duration_fixture=setduration(3300)
assert duration_fixture==dict(requested=3300,actionLength=3300,eventStart=0,eventDuration=3300)

capture_path=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json'
capture=json.loads(capture_path.read_bytes())
method=next(m for c in capture['classes'] for m in c['methods'] if m['functionType']==27)
assert method['callbackRva']=='0x4134914'
bindings={0x4be02f8:0x4131ed4,0x4be0288:0x412ffa8,0x4be02a0:0x4130dfc,0x4be02a8:0x4130f5c,
          0x49bd658:0x3a0476c,0x4b6f2b0:0x3a046b4,0x49e7550:0x3a77074,
          0x4b7a2d0:0x3a77064,0x4a062f0:0x2dfa60c,
          0x474fd78+0xb0:0x2dfa2ec,0x4ad8af0:0x2df9e10,
          0x474fd78+0xc0:0x2dfa58c,0x4ad8b00:0x2dfa2f8,
          0x474fd78+0xe0:0x2ac8c44,0x4ab2b18:0x2ac8c3c,
          0x4add0b0:0x2e8ea10,0x4add0c0:0x2e8eaac}
for a,v in bindings.items():assert rel[a]==v,(hex(a),hex(v))
assert data(0x10721d2,len(b'AGE::SuperArmorDuration'))==b'AGE::SuperArmorDuration'
assert data(0x2ac8c3c,8)==bytes.fromhex('20008052c0035fd6')

removes=[]
for t in root['tracks']:
    if t['eventClass']!='AGE::RemoveBuffTick':continue
    for e in t['events']:
        for p in e['properties']:
            if p['name']=='buffIds':removes.append(dict(track=t['index'],kind=t['kind'],conditions=t['conditions'],flags=t['flags'],buffIds=p['value']))
assert not any(142310 in r['buffIds'] for r in removes)
regions=[(0x36af39c,0x25c),(0x2d27844,0x314),(0x4134914,12),(0x4131ed4,0x2b4),
         (0x4132370,0x12c),(0x4133b64,0x110),(0x412ffa8,0x6dc),
         (0x2df9d5c,0xa8),(0x3a0476c,12),(0x3a046b4,0xac),(0x3a77064,0x1c),(0x2dfa60c,0x54),
         (0x2dfa2ec,12),(0x2df9e10,0x420),(0x2dfa58c,12),(0x2dfa2f8,0x204),
         (0x2ac8c3c,0x14),(0x2e8ea10,0x12c)]
proof=dict(schemaVersion=1,scope='Angela U1 self142310 source graph, admitted duration and bounded shield/SuperArmor endpoint bindings; no complete shield or stop adapter.',
           dependencies=[dict(path=str(graph_path.relative_to(ROOT)),sha256=sha(graph_bytes))],
           rootTrigger=trigger,effectProgram=effect,
           combine=dict(id=142310,sourceTableKey=combines['sourceKey'],sourceTableSha256=sha(table),rowIndex=index,
                        byteOffset=152+index*1048,rowSha256=sha(row),rowHex=row.hex(),
                        durationMs=config['iDuration'],ageImmediateExecute=config['bAgeImmeExcute'],
                        maintainDepend=config['bMaintainDepend'],clearRule=config['bClearRule'],
                        functionType=27,parameters=params,growth=growth),
           registration=dict(capturePath=str(capture_path),captureSha256=sha(capture_path.read_bytes()),method=method),
           bindings={hex(a):hex(v) for a,v in bindings.items()},baseDurationFixture=3300,durationFixture=duration_fixture,
           rootRemoveBuffAudit=removes,
           findings=['Root U1 unconditional selfHit at0 requests142310; its own named U1E2 program has separate1000ms authored Action length.',
                     'Configured142310 duration3300 and bAgeImmeExcute1; selected row-backed duration calculator returns3300 with neutral source/target modifiers.',
                     'Source ordinary scalable SuperArmor event virtualE0 returns1. Complete original Action.SetDuration fixture rescales0..1000 to0..3300.',
                     'Shield function27 actual registered callback4134914 resolves4be02f8=4131ed4, a multiphase shield context/list consumer, not an unqualified flat setter.',
                     'Its selected row parameters are[3,850,0,8800], growth[0,450]; the actual amount helper412ffa8 builds a common packet and applies additional shield modifiers4130dfc/4130f5c. Do not treat the tuple alone as complete final shield arithmetic.',
                     'SuperArmor named factory/constructor binds vtable474fd78. Enter2df9e10 saves target0 handle then calls controller holder-add2e8ea10 with kind3 and this event reference. Leave2dfa2f8 calls matching holder-remove2e8eaac kind3.',
                     'No root RemoveBuffTick names142310. This bounded negative audit is not proof that arbitrary native root abort/death/controller callbacks cannot remove the child.'],
           code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),instructions=dis(a,n))for a,n in regions],
           emulation=dict(engine='Unicorn ARM64 host only',targetCalls=0,
                          actual=['Complete row-backed Buff base duration calculator','Complete Action.SetDuration arithmetic over prepared scalable event'],
                          stubs=['No duration modifiers/overrides; supplied event identity/start/duration/scalability methods matching declared source SuperArmor classification']),
           unknown=['Final shield amount under learned rank/AP snapshots, amount packet modifiers, overlay/context arbitration and shield-kind3 semantics.',
                    'Shield depletion callbacks and whether they remove the independent Buff/SuperArmor Action.',
                    'Complete control-holder kind3 behavior; do not map SuperArmor directly to universal damage invulnerability.',
                    'Full root force-stop/death/interrupt→Buff dependency/cleanup chain. Root track audit alone does not close those callbacks.'],
           generator=dict(path='tools/extraction/build_native_angela_s3_self_effect.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/angela-s3-self-effect.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),duration=duration_fixture)))
