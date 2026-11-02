"""Join selected reaction flags to original stop requests and ordinary teardown."""
from pathlib import Path
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_reaction_stop_fixture import fixture
from build_native_angela_s2_slow import data
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
names=['skill-damage-types','arthur-s1-combat','arthur-s2-combat','angela-s2-initial-control','minion-attack-actions','arthur-delayed-stop-teardown','arthur-knockup-delayed-stop']
paths=[ROOT/'public/reference/native-combat'/(n+'.json')for n in names]+[ROOT/'public/reference/native-minion-behavior/forbid-admission.json']
proofs={p.stem:json.loads(p.read_bytes())for p in paths};profiles={}
params=lambda t:[(p['name'],p['value'],p['nativeType'],p['nativeFieldOffset'])for p in t['events'][0]['properties']]
cinder=proofs['angela-s2-initial-control']['program'];baseline=next(t for t in cinder['tracks']if t['eventClass']=='AGE::ForbidAbilityDuration')
for family,source,key in [('ordinary','skill-damage-types','33974310816dcd1a'),('charged','arthur-s1-combat','6160ac68d3b099a2'),('spin','arthur-s2-combat','22056719d050c9bb'),('cinder','angela-s2-initial-control',cinder['key'])]:
 program=cinder if family=='cinder'else next(p for p in proofs[source]['programs']if p['key']==key)
 stop=next(t for t in program['tracks']if t['eventClass']=='AGE::SetBehaviourModeTick');control=next(t for t in program['tracks']if t['eventClass']=='AGE::ForbidAbilityDuration')
 assert stop['index']<control['index']and stop['events'][0]['startMs']==0 and control['events'][0]['startMs']==0
 assert control['typeHash']==baseline['typeHash']and params(control)==params(baseline)
 fields={p['name']:p['value']for p in stop['events'][0]['properties']};assert fields['targetId']==1
 immediate=bool(fields.get('stopCurSkill',False));delayed=bool(fields.get('delayStopCurSkill',False));clear=bool(fields.get('clearMove',False))
 assert immediate==(family!='cinder')and delayed==(family=='cinder')and clear==(family in ['ordinary','spin'])
 profiles[family]=dict(programKey=key,programSha256=program['sourceSha256'],stopTrack=stop,forbidTrack=control,stopMove=True,clearMove=clear,stopSkill=immediate,delayedStop=delayed,immediateMask=0,delayedMask=0)
root_controls=[]
for p in proofs['minion-attack-actions']['programs']:
 for t in p['tracks']:
  if t.get('eventClass')!='AGE::ForbidAbilityDuration':continue
  fields={v['name']:v['value']for e in t['events']for v in e['properties']};assert fields['forbidSkillAbort']is True and not fields.get('delaySkillAbort',False)
  root_controls.append(dict(programKey=p['key'],programSha256=p['sourceSha256'],track=t))
assert len(root_controls)==7
fixtures=[]
def add(family,**settings):
 p=profiles[family];r=fixture(stop_move=p['stopMove'],clear_move=p['clearMove'],stop_skill=p['stopSkill'],delayed_stop=p['delayedStop'],**settings);r['family']=family;fixtures.append(r)
for family in profiles:
 for depth in [0,1]:
  for delay in [False,True]:
   for actor,ctrl,active,context,action in [(True,True,True,True,True),(False,True,True,True,True),(True,False,True,True,True),(True,True,False,True,True),(True,True,True,False,True),(True,True,True,True,False)]:
    add(family,depth=depth,delay_flag=delay,actor_valid=actor,controller_valid=ctrl,active_valid=active,context_valid=context,action_valid=action)
for family in ['ordinary','cinder']:
 for slot in [0,1,3,31,32]:
  for mask in [0,1,2,0x80000000,-1]:add(family,active_slot=slot,**({'mask':mask}if family=='ordinary'else{'delayed_mask':mask}))
for f in fixtures:
 s=f['input'];events=f['afterRequest']['events'];valid=s['actorValid']and s['controllerValid'];mask=s['mask']if s['stopSkill']else s['delayedMask']
 selected=valid and s['activeValid']and not(mask>0 and mask<0x80000000 and(mask>>(s['activeSlot']&31))&1)
 # ARM signed comparison treats the high-bit mask as negative, bypassing filtering.
 assert ('stop-move'in events)==valid and('clear-move'in events)==(valid and s['clearMove'])
 assert any(e in events for e in ['stop-skill-request','delay-stop-skill-request'])==selected
 deferred=selected and s['delayedStop']and s['delayFlag'];queued=selected and not deferred and s['contextValid']and s['actionValid']
 assert('queued'in events)==queued and f['afterRequest']['pendingAC']==deferred
 assert f['afterRequest']['action231']==queued
 assert('event-leave'in f['afterDrain']['events'])==(queued and s['depth']==0)
 assert bytes.fromhex(f['defaultTemplate48Hex'])==bytes.fromhex('ffffffff00000000000000000100000000000000000000000000')
ranges=[(0x28e29ec,0x94),(0x2a7a520,0x718),(0x35946f8,0x3c),(0x3594734,0x3c),(0x3686920,0x5c),(0x368697c,0x84),(0x2faa134,0x1ec),(0x2d29268,0xa0),(0x2d26068,0x544),(0x3504510,0x98),(0x3502c18,0x8c),(0x2d20180,0x140)]
for a,n in ranges:assert data(a,n)==read(a,n)
rel=source_relocations();cells=[0x4b2ab10,0x4b2ab20,0x4b35b68,0x4b35b78,0x4ae9d28,0x473c810,0x4ad05c8,0x4ad0370,0x4b240a0,0x4acfe50]
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Original full SetBehaviourModeTick consumer composes with immediate/delayed skill stop and prepared ordinary context/Action queue/drain; actual actor/motion/auxiliary endpoints remain declared.',dependencies=[dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in paths],profiles=profiles,minionRootForbidTracks=root_controls,dispatch={hex(c):hex(rel[c][1])for c in cells},code=[dict(rva=hex(a),length=n,bytesHex=read(a,n).hex(),sha256=sha(read(a,n)),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(read(a,n),a)])for a,n in ranges],fixtures=fixtures,
 contract=dict(order='Default constructor28e29ec supplies stopMove=true, clearMove=false and both masks0. Selected reaction Tick executes stopMove, optional clearMove, then immediate/delayed stop before its following Forbid track enters.',immediate='Full2a7a520→35946f8→3686920 requests reason13 on valid activeSkill; no slotAD check. Positive immediate mask excludes selected bits using W32 shift; masks0/negative bypass filtering.',delayed='142291 authors delayStopCurSkill=true, default delayed mask0. Full consumer→3594734→368697c requires valid active/current slots; ADfalse requests the same stop, ADtrue marks AC pending. Root forbidSkillAbort is separate; these consumers do not query it. All seven selected root Forbid programs omit delaySkillAbort.',teardown='Admitted ordinary context473c798.virtual78 runs2d29268→ActionStop; request marks231/237 and enqueues, clearing contextAction before duration Leave. Original enabled manager drains to active track Leave at depth0; positive execution depth defers teardown.',game='Selected Game basic-root ownership supplies the current slot0 context under ordinary/no-external-delay admission. Entry stops that root and pending destination once. Released projectile/hurt children and installed skill replacements remain independent; no claim of complete native subclass factory or global Action ordering.'),
 producers=['Tick base/profiling are no-ops. Dynamic property flags are constructor defaults; authored literal properties are installed exactly.','Action actor lookup supplies a declared generation handle; movement stop and clearMove endpoints record requests rather than execute native navigation/cache cleanup.','Optional auxiliary event context lookup is empty; final direct controller stop still executes. No callback/reentrant mutation is admitted.','Ordinary context virtual78 is the pinned473c798 base route, with prepared Action/manager/track. Context subclasses/current native selection remain unobserved. Queue POD append, list cleanup and Leave/removal endpoints reuse the declared old harness.'],
 limits=['Source declaration identity/constructor and consumer stages are joined here; no full native event factory/world bootstrap or live effect is captured.','Generic control/resource changes, hero-specific cancellation, BuffContext overrides, complete stopMove/clearMove cache semantics and cross-family native manager order remain open.','ADfalse is the selected Game minion admission; external ADtrue/AC lifecycles are counterfactual source fixtures and are not silently treated as immediate stop in the generic model.','A stopped root cannot emit later release/change ticks. This does not cancel independently accepted children or undo earlier ChangeSkill installation.'])
out=ROOT/'public/reference/native-minion-behavior/reaction-stop.json';encoded=(json.dumps(proof,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
print(json.dumps(dict(fixtures=len(fixtures),sha256=sha(encoded),bytes=len(encoded),written=int(changed))))
