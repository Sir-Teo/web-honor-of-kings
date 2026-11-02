"""Source-row slot0 CD calculation and complete ordinary readiness composition."""
from pathlib import Path
import hashlib,json,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_readiness_fixture import fixture,CODE
from native_minion_cd_fixture import fixture as cd_fixture
from native_minion_forbid_fixture import CODE as FORBID_CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
source=ROOT/'public/reference/native-combat/minion-attack-actions.json';profile=json.loads(source.read_bytes())
rows={r['id']:bytes.fromhex(r['bytesHex'])for r in profile['sourceRows']if len(bytes.fromhex(r['bytesHex']))==1088};assert set(map(str,rows))==set(profile['roots'])
for sid,row in rows.items():assert row[0x60]==row[0x89]==row[0xc7]==0 and struct.unpack_from('<i',row,192)[0]==struct.unpack_from('<i',row,336)[0]==struct.unpack_from('<i',row,340)[0]==0
cooldowns=[]
for sid,row in rows.items():
 for rank in [1,3,15]:
  for speed in [-5000,0,5000,10000]:
   r=cd_fixture(row,rank=rank,speed=speed);assert r['nativeCalculatedMs']==0;cooldowns.append(r)
for frame,base in [(50,None),(66,1000)]:
 r=cd_fixture(rows[10010],speed=5000,frame_ms=frame,base_override=base);assert r['nativeCalculatedMs']==(50 if frame==50 else 666);cooldowns.append(r)
sessions=[]
def add(sid=10010,**settings):
 f=fixture(rows[sid],['enter','enter','leave','leave'],**settings);f['skillId']=sid;sessions.append(f)
for sid in rows:
 for active,allow,valid in [(False,False,True),(True,False,True),(True,True,True),(True,False,False)]:add(sid,active=active,allow_abort=allow,active_valid=valid)
for ready in [False,True]:
 for rank in [0,1,15]:
  for unlearned in [False,True]:
   for rule in [False,True]:add(ready=ready,rank=rank,unlearned=unlearned,rule=rule)
for mode in [1,6]:
 for slot_valid in [False,True]:add(mode=mode,slot_valid=slot_valid)
for valid in [False,True]:add(100121,preferred_row=rows[10022],preferred_valid=valid)
add(active=True,allow_abort=False,ignore_active_override=1)
add(cooldown_ms=50)
for f in sessions:
 g=f['readinessInitialization'];own_active=g['active']and g['activeValid']
 for s in f['steps']:
  enabled=g['slotValid']and g['ready']and(g['rank']>0 or g['unlearned'])and g['battleRule']and g['mode']!=1
  accepted=s['skillCounter']==0 and enabled and(not own_active or g['allowAbort']or g['ignoreActiveOverride']==1)
  assert s['canUseSkill']==(1 if accepted else 2),(f['skillId'],g,s)
 returns=[c for c in g['calls']if isinstance(c,dict)];assert len(returns)==5 and all(c['slotRefs']==3 for c in returns)
deps=[source,ROOT/'public/reference/native-minion-behavior/forbid-admission.json',ROOT/'public/reference/native-minion-behavior/reaction-stop.json']
deps.extend(ROOT/'public/reference/native-combat'/(n+'.json')for n in ['basic-attack-cooldown','basic-attack-cd-state','skill-cdr','frame-synchr-schedule'])
for p in deps:assert p.exists(),p
ranges=list(dict.fromkeys(FORBID_CODE+CODE+[(0x2c48304,0x5a0),(0x2c488b0,0x60),(0x2fd12a4,0x4c)]))
rel=source_relocations();cells=[0x4b2a940,0x4b35998,0x4b35b38,0x4b35b18,0x4ae9e98,0x4a49ea0,0x4ae9dc8,0x4ac6250,0x4ac62b0]
out=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Whole original slot0 GetCD plus source rows; complete ObjAgent/SkillComponent/slot/abort readiness and native ready setter compose under declared ordinary producers. No current native factory or whole battle claim.',dependencies=[dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in deps],sourceRows=[dict(skillId=sid,bytesHex=row.hex(),sha256=sha(row),kind60=row[0x60],ignoreActive89=row[0x89],deadAllowedC7=row[0xc7],baseCooldownMs=0,growthWithLevel=0,growth=0)for sid,row in rows.items()],cooldownFixtures=cooldowns,readinessFixtures=sessions,dispatch={hex(c):hex(rel[c][1])for c in cells},code=[dict(rva=hex(a),length=n,bytesHex=read(a,n).hex(),sha256=sha(read(a,n)),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(read(a,n),a)])for a,n in ranges],
 contract=dict(cooldown='Full2c48304 reads selected raw row and effective property18 producer, then original2c488b0 frame adjustment. All9 rows yield0 across ranks1/3/15 and speed−5000/0/5000/10000 at66ms. Counterfactual frame50 yields50, and base1000/speed5000/frame66 yields666; zero is not a universal raw-row-only rule.',readiness='Complete2d0ecb4→3592204→3686688 and36863fc execute with original forbidden query36853d0. Positive slot counters reject first. A valid active skill queries2fac28c→22c3084; abort permissionfalse rejects unless primary row89 override is nonzero. Complete2faad1c then requires ready35, positive rank10 or flag36, admitted battle-rule virtual10 and the selected alive mode.',readyState='Original slot initialization positive write stage2fa697c..698c sets35true. Original ordinary total/remaining setters2c48d58→2c48b70 set remaining andready35;0 stays ready. Slot notification owner is neutral only during this scalar setter, restored to the declared live owner before the full query.',game='In the selected66ms/unmodified/learned/live/rule-allowed profile, no separate positive CD timer is introduced. A live ordinary root with closed slot0 abort permission denies another attack; after its ordinary teardown handoff and external restrictions leave, readiness permits the next request. Game keeps its existing root/restriction gates. The active-handle/abort-mask handoff is an explicit boundary, not a freshly observed native callback chain.'),
 producers=['Effective property18 is supplied at the exact owner480 getter using original call arguments1/0; its installation/whole cache is not replayed. Other owner/CD modifiers are neutral.','The selected frame interval58 is prepared as66, consistent with Game and its separately retained source scheduler. Current native overrides remain unobserved.','Learned positive rank, live owner, valid slot/config handles, neutral408mask/BT-only exemption and allowed battle-rule result are explicit default admissions. Counterfactuals verify their separate gates.','Active-skill handle and current-context abort permission are prepared; root startup/Forbid enter/leave and current native factory do not execute here. Original mask reset22c3024 supplies each declared bit state.','Global owner520 battle-rule virtual10 is a boolean recorder. Profiling, counter notifications and ready notifications are nonmutating. No global bootstrap/current rule implementation is inferred.'],
 limits=['No complete native minion slot factory, post-stop callback/active-handle publication, dynamic priority/AD state or positive modified cooldown lifecycle is claimed.','Source alternate/current configuration and rank/ready/rule changes outside this prepared baseline require their own actual producers; Game defaults are not generalized to them.','The current minimum-root/restriction proxy is justified only within these admissions. Actor/BT visitation and accepted attack/child lifetimes remain separate proofs.'])
path=ROOT/'public/reference/native-minion-behavior/readiness.json';encoded=(json.dumps(out,indent=2)+'\n').encode();changed=not path.exists()or path.read_bytes()!=encoded
if changed:path.write_bytes(encoded)
print(json.dumps(dict(cooldowns=len(cooldowns),sessions=len(sessions),observations=sum(len(s['steps'])for s in sessions),bytes=len(encoded),sha256=sha(encoded),written=int(changed))))
