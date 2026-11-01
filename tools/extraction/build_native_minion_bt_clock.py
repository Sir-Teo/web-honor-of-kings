#!/usr/bin/env python3
"""Compose original lane scheduling, gate, completed-step increment and commit."""
from pathlib import Path
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import resolve,source_relocations,ELF
from native_minion_bt_clock_fixture import fixture,CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
paths=['native-minion-behavior/profile.json','native-jungle-combat/ai-update.json']
behavior,_prior=[json.loads((ROOT/'public/reference'/s).read_bytes())for s in paths]
cells=[0x4acf990,0x4a901c8,0x4acfc60,0x4bd6dd0];r=source_relocations();dispatch={hex(c):hex(r[c][1])for c in cells}
assert dispatch=={'0x4acf990':'0x2d1acd4','0x4a901c8':'0x27e06d8','0x4acfc60':'0x2d1cf30','0x4bd6dd0':'0x40a3ffc'}
units={};fixtures=[]
for key,v in behavior['actors'].items():
 row=bytes.fromhex(v['sourceRowBytesHex']);assert len(row)==624
 assert row[0x101]==0 and row[0xcd]==1 and row[0xcf]==1 and row[0xce]in[1,2,3]
 units[key]=dict(sourceRowSha256=sha(row),scheduler101=row[0x101],monsterTypeCD=row[0xcd],soldierTypeCE=row[0xce],attackSpeedTypeCF=row[0xcf],selectedPeriodOffset=0x20)
def add(key='166001:1',actor_id=31,frames=None,**kwargs):
 if frames is None:frames=[dict(frame=i)for i in range(32)]
 f=fixture(bytes.fromhex(behavior['actors'][key]['sourceRowBytesHex']),actor_id,frames,**kwargs)
 f['unitKey']=key
 state=f['initial'].copy();force=False
 for spec,s in zip(frames,f['steps']):
  assert s['before']==state
  force=spec.get('force',force);enabled=not spec.get('disabled',False)and spec.get('enabled',True)
  total=(actor_id+spec['frame'])&0xffffffff;period=f['outerPeriod'];remainder=total%period if period else total
  step=enabled and spec.get('valid',True)and(force or remainder==0)
  expected=[]
  if step:
   for period in f['gatePeriods']:
    admitted=((state['currentD8']-state['lastE4'])&0xffffffff)>=period
    if admitted:state['admitted105']=True
    expected.append(dict(period=period,result=admitted,state=state.copy()))
   state['currentD8']=(state['currentD8']+1)&0xffffffff
  assert s['treeCalls']==int(step)and s['postCalls']==int(enabled)
  assert s['gates']==expected
  assert s['resourceReselections']==int(step and f['treeStatus']!=3)
  if enabled:
   assert s['postEntry']==state
   if state['admitted105']:state['lastE4']=state['currentD8'];state['admitted105']=False
   force=False
  assert s['after']==state and s['forceAfter']==force
 fixtures.append(f)
for i,key in enumerate(units):add(key,actor_id=31+i)
for period in [0,2,3,5,7]:add(frames=[dict(frame=i)for i in range(24)],outer_period=period)
for periods in [(3,3),(3,0,5),(0,1,0xffffffff)]:add(frames=[dict(frame=i)for i in range(16)],gate_periods=periods)
for initial in [(0xfffffffe,0xfffffffc,False),(0,0xffffffff,False),(7,2,True)]:add(frames=[dict(frame=(0xfffffffc+i)&0xffffffff)for i in range(8)],initial=initial,outer_period=3)
for status in [1,2]:add(frames=[dict(frame=i)for i in range(4)],tree_status=status)
add(outer_period=2,frames=[dict(frame=0,disabled=True,force=True),dict(frame=2),dict(frame=3,disabled=True,force=True),dict(frame=4,enabled=False),dict(frame=5,valid=False),dict(frame=6,valid=False,force=True),dict(frame=7),dict(frame=8)],initial=(7,2,True))
add(frames=[dict(frame=0,valid=False,force=True),dict(frame=1,valid=False),dict(frame=2),dict(frame=3)],initial=(7,2,True))
code=[]
for a,n in CODE:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
result=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),
 authority='Complete original ObjAgent update, BaseAgent step, CanUpdateCurFrame and post commit execute in composition. Virtual78 supplies declared gate visits and a prepared status; this is not a full tree execution or current installed scheduler capture.',
 dependencies=[dict(url='/reference/'+s,sha256=sha((ROOT/'public/reference'/s).read_bytes()))for s in paths],dispatch=dispatch,sourceThunk=resolve(0x2d1afe4),gateBinding=behavior['methodBindings']['CanUpdateCurFrame'],code=code,units=units,fixtures=fixtures,
 contract=dict(laneBranch='Prepared valid ActorType1/controller658 carrying the selected source row:101=0,CD=1,CF=1,CE in1/2/3 selects inline root358+46c+20. Its period is still a declared input. Normal/siege tree choice does not change this branch.',
 outer='Unless disabledDC or resourceDD false, force107 is consumed. A valid controller invokes BaseAgent step when forced or uint32(actorID+logicalFrame5c) modulo period20 is0. Period0 uses ARM UDIV0 remainder=wrapped sum. Enabled/resource updates reach post even if tree execution was skipped.',
 clock='CanUpdateCurFrame compares unsigned32(D8-E4)>=period and sets105 on success without clearing it on failure. Complete BaseAgent step incrementsD8 AFTER virtual78 returns (and after the selected resource-reselection call for nonrunning results). Post copies that incrementedD8 toE4 and clears105 if it was set.',
 consequence='With a gate3 visit in each completed BaseAgent step, initial zeros admit at steps4/8/12. Several checks in one virtual78 call share D8/E4 and105; they do not count as separate steps. Node visitation/resumptions still determine when these checks happen.',
 stubs=['Profiling no-op','Virtual78 prepared adapter calls the original gate for each declared period and returns the prepared status; no XML/composite execution is claimed','Nonrunning resource-reselection callback records the request and preserves clock fields as a declared producer policy','Valid source identities and source-row bytes are prepared; full installed controller/row factory is not replayed','Only the selected inline period20 is supplied; different sentinel values in other period slots test the branch selection']),
 limits=['No native period20 initialization/current value, upstream component visitation frequency or frame duration is inferred.','No full BT root/composite/preemption/abort or asynchronous movement/skill behavior is claimed.','Nonrunning resource selection is a recording stub; its native changes to resource/lifecycle state remain separate.','The D8 field can also be assigned by other source consumers. The isolated clock describes these update/gate/post consumers with no concurrent assignment.','Game target retention and decision scheduling are not changed by this authoring checkpoint.'])
path=ROOT/'public/reference/native-minion-behavior/bt-clock.json';data=(json.dumps(result,indent=2)+'\n').encode();changed=not path.exists()or path.read_bytes()!=data
if changed:path.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),bytes=len(data),sessions=len(fixtures),agentUpdates=sum(len(f['steps'])for f in fixtures),treeSteps=sum(s['treeCalls']for f in fixtures for s in f['steps']),gateCalls=sum(len(s['gates'])for f in fixtures for s in f['steps']),written=int(changed))))
