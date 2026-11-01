#!/usr/bin/env python3
"""Preserve whole native actor-target approach fixtures for selected lane skills."""
from pathlib import Path
import hashlib,json,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_approach_fixture import fixture,CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
attackPath=ROOT/'public/reference/native-combat/minion-attack-actions.json';attack=json.loads(attackPath.read_bytes())
fieldPath=ROOT/'public/reference/native-roster/field-offset-validation.json';fields={f['field']:f['tdrOffset']for t in json.loads(fieldPath.read_bytes())['types']if t['type']=='ResSkillCfgInfo'for f in t['fields']}
assert fields['bRangeAppointType']==0xd8 and fields['bSkillTargetRule']==0x121 and fields['bSkillUseRule']==0x120 and fields['iMaxAttackDistance']==0xf4
rows={};fixtures=[]
for key in attack['roots']:
 sid=int(key);r=next(r for r in attack['sourceRows']if r['id']==sid and r['tableKey']=='d98d347e2b0c0ac5');raw=bytes.fromhex(r['bytesHex']);assert sha(raw)==r['sha256']
 appointment,target_rule,use=raw[0xd8],raw[0x121],raw[0x120];distance=struct.unpack_from('<i',raw,0xf4)[0]
 assert appointment==1 and target_rule in [0,1]and use in [0,1]and distance==attack['roots'][key]['skillFields']['iMaxAttackDistance']
 rows[key]=dict(skillId=sid,rowSha256=r['sha256'],bRangeAppointType=appointment,bSkillTargetRule=target_rule,bSkillUseRule=use,configuredRangeRaw=distance)
 for target_type,extent in [(0,400),(0,500),(1,400),(1,500),(2,450),(2,2400)]:
  reach=distance+extent;assert reach%5==0
  for dx,dz in [(0,0),(reach-1,0),(reach,0),(reach+1,0),(0,reach),(reach*3//5,reach*4//5),(reach*3//5,reach*4//5+1)]:
   for dy in [0,23456]:
    f=fixture(sid,raw,dx,dz,extent,target_type,dy);assert f['needsApproach']==(dx*dx+dz*dz>reach*reach);assert f['sourceRefCountAfter']==10 and f['targetRefCountAfter']==11
    fixtures.append(f)
assert len(rows)==9 and len(fixtures)==756
code=[]
for a,n in CODE+[(0x35907c8,0x48),(0x3590a54,0x20),(0x3590aa8,0x20),(0x358ae9c,0xac)]:
 b=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
relocs=source_relocations();cells=[0x4b2a970,0x4b35c98,0x4b35ca8,0x4b36190,0x4ae9ed8,0x4acfa40,0x4ae8a50,0x48ae810+0xf0,0x4b2a3e0]
deps=[attackPath,fieldPath,ROOT/'public/reference/native-minion-behavior/profile.json',ROOT/'public/reference/native-combat/actor-collision-config.json',ROOT/'public/reference/native-combat/attack-search-reach.json',ROOT/'public/reference/native-combat/arthur-basic.json']
assert all(p.exists()for p in deps),[str(p)for p in deps if not p.exists()]
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Static selected-rule dispatch plus complete original actor-target setter, approach predicate and slot/config helpers under explicit prepared producers.756 original ARM64 fixtures; no live app call.',
 dependencies=[dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in deps],fieldOffsets={k:fields[k]for k in ['bRangeAppointType','bSkillTargetRule','bSkillUseRule','iMaxAttackDistance']},skills=rows,code=code,sourceSlots={hex(a):hex(relocs[a][1])for a in cells},fixtures=fixtures,
 contract=dict(context='All selected bRangeAppointType1 rows take3590a54, forwarding targetActor34/slot0 through4ae8a50→2f90864, which stores contextKind5c=1. Allocation/SetSkill success and valid selected target are prepared.',owner='ActorType1 owner, valid controller/skill/slot/base/config/target/controller handles, target state50!=1, no delegation or special target override. Actual selected rows use SkillTargetRule0/1, so special Organ39..47 and targetRule5/param1 paths are not selected.',
  predicate='Complete2d10124 actor-target path2d10508 reads current actor positions; same-cell222c664 signed32 X/Z delta, signed64 sum squares, then needsApproach iff distanceSquared > (signed32 effectiveAttackRange + signed32 targetControllerExtent)^2. Equality and too-close targets do not approach; Y is ignored.',range='Complete36878bc reads current selected cfgF4, under an empty per-slot extension dictionary. Complete35922d8/36877a8 and368c100/2fac3c8 execute the selected slot/base/ordinary-target-rule path.',extent='Target controllerF0→source358ae9c forwards selected physical shape virtualA8. Producer return is prepared per fixture. Game supplies its already explicit configured size.x sphere choice; no current native geometry assignment is claimed.',
  stubs=['Profiling no-op','Empty per-slot range-extension lookup returnsfalse','World actor-ID lookup returns the prepared matching generation handle','Actor/physical position producers return prepared same-cell current points','ControllerF0 returns prepared collision extent'],originalHelpers=[hex(a)for a,n in CODE],targetCalls=0),
 limits=['Target acquisition/ranking/sight/visibility/camp/route filters remain the existing provisional browser policy; this proof does not establish numeric siege priority.','Native SetSkill allocation/acceptance, current inherited method map, controller family and target state must match the prepared path; other contexts, actor kinds and special skill rules are excluded.','Native effective target collision extent may change through installed shapes, scale/buffs or overrides. Game configured sphere inputs remain browser choices.','Game uses the existing ordinary common-frame arithmetic helper under bounded battlefield coordinates, positive configured ranges and nonnegative extents; native extreme signed64 overflow cases are outside this integration.','CanUseSkill, movement engine arrival, pathfinding, abort/preemption and native BT scheduling remain separate. Browser requests an attack when the prepared approach predicate is false and its accepted root is ready.'])
out=ROOT/'public/reference/native-minion-behavior/approach.json';data=(json.dumps(proof,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),skills=len(rows),fixtures=len(fixtures),written=int(changed))))
