#!/usr/bin/env python3
"""Original soul-level wrapper snapshots versus native function58 refresh request.

Reuse the authenticated whole-wrapper fixture with explicit scalar endpoints.
Native callback58 issues the refresh restore; its final receiver remains modeled.
"""
from pathlib import Path
import ast, hashlib, json, struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
level_builder = ROOT/'tools/extraction/build_native_equipment_soul_level_refresh.py'
level_text = level_builder.read_text()
level_ns = {'__file__':str(level_builder)}
exec(compile(level_text.split('\nfixtures=')[0],str(level_builder),'exec'),level_ns)
# Load only the native mana fixture's pure declarations, without regenerating
# its historical proof or running its unrelated source variants.
mana_builder = ROOT/'tools/extraction/build_native_recovery_mana.py'
mana_text = mana_builder.read_text()
mana_ns = dict(level_ns)
mana_ns.update(Uc=Uc,UC_ARCH_ARM64=UC_ARCH_ARM64,UC_MODE_ARM=UC_MODE_ARM,UC_HOOK_CODE=UC_HOOK_CODE)
for node in ast.parse(mana_text).body:
    if (isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id in ['bindings','regions'] for t in node.targets)) or (isinstance(node,ast.FunctionDef) and node.name=='fixture'):
        exec(compile(ast.Module(body=[node],type_ignores=[]),str(mana_builder),'exec'),mana_ns)
assert all(level_ns['rel'][a]==b for a,b in mana_ns['bindings'].items())
level_ns.update(native_mana_fixture=mana_ns['fixture'])
source = ast.get_source_segment(level_text,next(n for n in ast.parse(level_text).body if isinstance(n,ast.FunctionDef) and n.name=='fixture'))
def replace(old,new):
    global source
    assert source.count(old)==1,old
    source=source.replace(old,new)
replace('def fixture(old_level,new_level,growth=True,stop_flag=1):',
        'def fixture(old_level,new_level,current_mana,old_mana_max,new_mana_max,growth=True,stop_flag=1):')
replace('    v = VM()', '''    v = VM()
    timeline=[]; mana_requests=[]; mp_setters=[]
    state={'mana':current_mana}
    def current_max():return old_mana_max if decode(level+0x28)==old_level else new_mana_max
    def scalar_read(name,getter):
        def read(m):
            amount=getter();timeline.append(dict(event=name,amount=amount));m.reg(UC_ARM64_REG_W0,amount)
        return read''')
replace('    v.stub(0x4aeb690,lambda m:m.reg(UC_ARM64_REG_W0,1000))',
        "    v.stub(0x4aeb690,scalar_read('snapshotHp',lambda:1000))")
replace('    v.stub(0x4aeb6c0,lambda m:m.reg(UC_ARM64_REG_W0,2000 if decode(level+0x28)==old_level else 2400))',
        "    v.stub(0x4aeb6c0,scalar_read('readMaxHp',lambda:2000 if decode(level+0x28)==old_level else 2400))")
replace('    for slot in [0x4aeb800,0x4aeb860,0x4ac4b48]:v.stub(slot,lambda m:m.reg(UC_ARM64_REG_W0,0))', '''    v.stub(0x4aeb800,scalar_read('snapshotMana',lambda:state['mana']))
    v.stub(0x4aeb860,scalar_read('snapshotMaxMana',lambda:old_mana_max))
    v.stub(0x4ac4b48,scalar_read('readCurrentMaxMana',current_max))
    def mp_set(m):
        desired=m.u.reg_read(UC_ARM64_REG_W1)
        mp_setters.append(desired)
        timeline.append(dict(event='outerMpSetter',desiredMana=desired,modeledManaBefore=state['mana']))
        state['mana']=min(current_max(),max(0,desired))
    v.stub(0x4aeb810,mp_set)
    def commit_observer(u,address,size,user):
        if address==0x2f7241c:timeline.append(dict(event='soulLevelCommitted',level=decode(level+0x28)))
    v.u.hook_add(UC_HOOK_CODE,commit_observer)''')
level_ns['UC_HOOK_CODE']=UC_HOOK_CODE
replace('    v.stub(0x4aeb6a0,lambda m:pool_requests.append(m.u.reg_read(UC_ARM64_REG_W1)))', '''    def hp_set(m):
        desired=m.u.reg_read(UC_ARM64_REG_W1);pool_requests.append(desired)
        timeline.append(dict(event='outerHpSetter',desiredHp=desired))
    v.stub(0x4aeb6a0,hp_set)''')
replace("        events.append(dict(event='reapply',combineId=m.u.reg_read(UC_ARM64_REG_W3),level=decode(level+0x28),overlay=m.u.reg_read(UC_ARM64_REG_W7)))", '''        ident=m.u.reg_read(UC_ARM64_REG_W3)
        events.append(dict(event='reapply',combineId=ident,level=decode(level+0x28),overlay=m.u.reg_read(UC_ARM64_REG_W7)))
        timeline.append(dict(event='buffReapplyRequest',combineId=ident,level=decode(level+0x28)))
        if ident==914245:
            request=native_mana_fixture(state['mana'],current_max(),0,10,phase=0)
            assert request['callbackAccepted'] and request['request']['desiredMana']==state['mana']+10,request
            mana_requests.append(request)
            timeline.append(dict(event='native58SetterRequest',desiredMana=request['request']['desiredMana'],modeledManaBefore=state['mana']))
            state['mana']=min(current_max(),max(0,request['request']['desiredMana']))''')
replace("    return dict(input=dict(oldSoulLevel=old_level,requestedSoulLevel=new_level,growthAllowed=growth,rowImmediateStop=stop_flag),committedSoulLevel=decode(level+0x28),events=events,hpSetterRequests=pool_requests)", '''    expected_mana=current_mana
    if growth:
        expected_mana=(current_mana*current_max()+old_mana_max//2)//old_mana_max
        assert mp_setters==[expected_mana],mp_setters
        assert [e['event'] for e in timeline].index('outerHpSetter') < [e['event'] for e in timeline].index('outerMpSetter')
    else:assert not mp_setters
    assert state['mana']==min(current_max(),expected_mana)
    assert len(mana_requests)==int(refresh)
    if refresh:
        names=[e['event'] for e in timeline]
        assert names.index('snapshotMana') < names.index('soulLevelCommitted') < names.index('native58SetterRequest') < names.index('outerHpSetter') < names.index('outerMpSetter')
        assert sum(e['event']=='snapshotMana' for e in timeline)==1
    return dict(input=dict(oldSoulLevel=old_level,requestedSoulLevel=new_level,currentMana=current_mana,oldMaxMana=old_mana_max,newMaxManaAfterChange=new_mana_max,growthAllowed=growth,rowImmediateStop=stop_flag),committedSoulLevel=decode(level+0x28),events=events,timeline=timeline,native58Requests=mana_requests,hpSetterRequests=pool_requests,mpSetterRequests=mp_setters,modeledFinalMana=state['mana'])''')
exec(compile(source,str(Path(__file__))+'::adapted_whole_fixture','exec'),level_ns)
fixture=level_ns['fixture']
cases=[(1,2,100,300,360),(2,3,299,300,360),(1,2,0,300,360),(2,3,300,300,360),
       (3,3,100,300,360),(15,16,100,300,360),(1,2,100,300,360,False),
       (1,2,100,300,360,True,0),(3,2,180,360,300)]
fixtures=[fixture(*case) for case in cases]
paths=[level_builder,mana_builder,ROOT/'public/reference/native-equipment/soul-level-refresh.json',
       ROOT/'public/reference/native-equipment/flat-pierce.json',ROOT/'public/reference/native-combat/recovery-mana.json']
# Authenticate selected Arcane main row's literal58 parameters independently of
# the injected endpoint, using the prior row decode and original bytes receipt.
prior=level_ns['prior']
row=next(r for r in prior['selectedRows'] if r['combineId']==914245)
raw_row=bytes.fromhex(row['rowBytesHex'])
assert sha(raw_row)==row['rowSha256']
# ResDT_SkillFunc is176 bytes: type/frequency,19 parameters,
#19 growth parameters and4 extras. Bind the second element to the
# retained typed decoded array and the authenticated full row bytes.
decoded_path=level_ns['ref']/'recovered/boot-effect-rows.json'
decoded=json.loads(decoded_path.read_bytes())['ResSkillCombineCfgInfo']['rows']
decoded_row=next(r for r in decoded if r['iCfgID']==914245)
blob=bytes.fromhex(decoded_row['astSkillFuncInfo_bytes']['hex'])
assert raw_row[0xb8:0xb8+len(blob)]==blob
fn=decoded_row['astSkillFuncInfo_bytes']['elements'][1]
assert fn['nSkillFuncType']==58
parameters=list(struct.unpack_from('<19i',raw_row,0x170))
growth=list(struct.unpack_from('<19i',raw_row,0x1bc))
extra=list(struct.unpack_from('<4i',raw_row,0x208))
assert parameters==[0,10]+[0]*17 and growth==[0]*19 and extra==[0]*4
assert parameters==[p['iParam']for p in fn['astSkillFuncParam_bytes']['elements']]
assert struct.unpack_from('<iI',raw_row,0x168)==(58,5000)
proof=dict(schemaVersion=1,authority='Offline original whole soul-level setter, commit and active-buff refresh path; original native58 request with explicit phase0 literal10; modeled final mana receiver.',
    nativeImage=dict(sourceSha256=level_ns['manifest']['sourceSha256'],derivedSha256=level_ns['manifest']['derivedSha256']),
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in paths],
    sourceManaFunction=dict(combineId=914245,rowSha256=row['rowSha256'],rawFunctionOffset='0x168',functionType=58,frequencyMs=5000,parameters=parameters,growth=growth,extra=extra,decodedCaptureSha256=sha(decoded_path.read_bytes())),
    scalarCallTargets=[dict(slotRva=hex(a),targetRva=hex(level_ns['rel'][a]))for a in [0x4aeb690,0x4aeb6c0,0x4aeb800,0x4aeb860,0x4ac4b48,0x4aeb6a0,0x4aeb810]],
    fixtureAdaptation=dict(sourceBuilder=str(level_builder.relative_to(ROOT)),adaptedFixtureSha256=sha(source.encode()),adaptedFixtureSource=source),
    order=[dict(rva=rva,operation=operation)for rva,operation in [
        ('0x2fcd554','snapshot current HP into saved w23'),('0x2fcd570','snapshot maximum HP into saved w24'),
        ('0x2fcd588','snapshot current MP into saved w20'),('0x2fcd59c','snapshot maximum MP into saved w21'),
        ('0x2fcd5b4','commit level and run changed-level buff refresh before returning'),
        ('0x2fcd5cc','read new maximum HP'),('0x2fcd618','request rounded oldHP multiplied by newMaxHP divided by oldMaxHP'),
        ('0x2fcd630','read Property31 and skip MP rescale if maximum below1'),('0x2fcd648','read Property31 new maximum again'),
        ('0x2fcd658','calculate rounded saved oldMP multiplied by newMaxMP divided by oldMaxMP'),('0x2fcd68c','request rescaled MP after refresh and HP setter')]],
    fixtures=fixtures,
    conclusion='The wrapper does not reread current MP after the refresh callback. A restore requested during refresh is followed by a setter computed from the pre-commit MP snapshot. Under the modeled ordinary scalar receiver, this overwrites the restore.',
    fixtureContract=dict(actual=['Original entire2FCD428/2F72324 and original refresh filter/helper reused from authenticated source fixture.','Original native58 callback/amount/energy-dispatch request path, phase0, resource Magic0, literal10.'],
        endpoints=['Buff replacement acceptance is injected at the reapply request: main914245 invokes isolated original native58; no full AGE scheduler claim.','Current/max HP/MP getters are prepared scalar endpoints; maxima change with committed soul level.','Final mana receiver clamps and stores prepared scalar in Python; both native setter requests are recorded separately.','Other optional observers and notifications remain inert, matching the inherited fixture.']),
    limits=['This establishes source ordering and native setter requests, not live gameplay or full native resource-setter behavior.','BuffContext158 cleared-flag admission and accepted replacement lifecycle remain separate browser policies.','No inference of all observers preserving MP, no Game edits and no new native collection.'])
path=ROOT/'public/reference/native-equipment/mana-level-order.json'
path.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),fixtures=len(fixtures))))
