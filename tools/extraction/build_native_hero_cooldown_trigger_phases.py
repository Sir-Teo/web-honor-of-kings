"""Six ordinary hero root cooldown events, separated from Angela R stop-only."""
from pathlib import Path
import ast,hashlib,json,struct,sys,collections
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,p
sha=lambda b:hashlib.sha256(b).hexdigest()
def extract(path,name,new):
 text=(ROOT/path).read_text();node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef)and n.name==name);src=ast.get_source_segment(text,node).replace('def '+name+'(','def '+new+'(',1);exec(src,globals());return globals()[new]
runner=extract('tools/extraction/build_native_hou_yi_passive_zero_startup.py','fixture','runner')
trigger=extract('tools/extraction/build_native_arthur_u1_cd_trigger.py','fixture','trigger')
graphp=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphp.read_bytes());programs={p['key']:p for p in graph['programs']};adj=collections.defaultdict(list)
for e in graph['edges']:adj[e['from']].append(e)
roots=[]
for r in graph['roots']:
 if r['skillId']not in[14210,14220,16610,16620,16910,16920]:continue
 pr=programs[r['programKey']];cd=[t for t in pr['tracks']if t['eventClass']=='AGE::SkillCDTriggerTick'];assert len(cd)==1
 t=cd[0];assert t['eventFlags9']==0 and t['conditions']==[] and t['events'][0]['startMs']==0
 q=[('program:'+pr['key'],[])];seen=set();nested=[]
 while q:
  node,path=q.pop(0)
  if node in seen:continue
  seen.add(node)
  if node.startswith('program:')and node[8:]in programs:
   sub=programs[node[8:]]
   for st in sub['tracks']:
    if st['eventClass']=='AGE::SkillCDTriggerTick':nested.append(dict(programKey=sub['key'],logicalPath=sub['logicalPath'],track=st,path=path))
  for e in adj[node]:q.append((e['to'],path+[e]))
 roots.append(dict(skillId=r['skillId'],programKey=pr['key'],sourceSha256=pr['sourceSha256'],declaredDurationMs=pr['declaredDurationMs'],cooldownTrack=t,reachableCooldownEvents=nested,phase='first-positive-eligible-root-Action-pass',contextSlot=(r['skillId']%100)//10,runnerFixtures=[runner(False,c,0,0,pr['declaredDurationMs'])for c in[0,1,16,66]],contextFixtures=[trigger((r['skillId']%100)//10,*args)for args in[(True,True,True),(True,True,False),(False,True,True),(True,False,True)]]))
R=programs['f095c06a024f39f9'];recast=programs['616fe78993627dd2']
paths=[graphp]+[ROOT/'public/reference/native-combat'/n for n in['arthur-u1-actual-track-start.json','arthur-u1-cd-trigger.json','hou-yi-passive-zero-startup.json','hou-yi-s1-lifetime.json','hou-yi-s1.json']]
regions=[(0x2d25e6c,0x80),(0x2d1f39c,0x394),(0x2e2c8b0,0x268),(0x2e2cb24,0x524),(0x28e4264,0x90)]
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in paths],fixtureGenerators=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in['tools/extraction/build_native_hou_yi_passive_zero_startup.py','tools/extraction/build_native_arthur_u1_cd_trigger.py']],roots=roots,angelaRExcluded=dict(root=R['key'],cooldownTracks=[t for t in R['tracks']if t['eventClass']=='AGE::SkillCDTriggerTick'],changeSkillTracks=[t for t in R['tracks']if t['eventClass']=='AGE::ChangeSkillTriggerTick'],recastProgram=recast),code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],contract=['Six ordinary root tracks enabled, no conditions,flags9/AB0, literal target0 and omittedremainingdefaults. ActionStart enables ordinary tracks; complete runner waitsatfreshprevious0/current0 and entersatpositive1/16/66.','Constructor defaults useSlotTypefalse,ratios/overrides0/repeatedfalse. Valid current SkillUseContext+c8 selects actualslot; requeststarts preparedcachedCD. Readyfalse doesnotveto default repeatedfalse.','This is Action-entry timing, not proof that user input or acceptance triggers positive root updateinline. Any synchronouspositive/reentrantActionpass wouldcountasfirsteligiblepass; no arbitraryone-render-framewait/native66 is introduced.','ArthurQ rootchangesbasic16603 beforeCDtrack3; nestedA4/basicCD events belongtotheir own actualcontexts andmustnotresetQslot1 byrootinheritance.','HouYiQ16910 CDtrack0 precedes selfeffect/replacement; function55 snapshotsCURRENT replacementCD onleave, preservesremaining/total throughmode0 whilecachedCDrecalculates. Native source lifetimeproof retainsactualsnapshot/rebuild joins. No staleaccept-timeCDsnapshot.','AngelaR14230 excluded: itsCDtrack37 hasflags9=1,useSlotTypetrue,slot3 andnoordinaryentry. U11recastordinaryCDtrack0 precedesrestoreChangeSkilltrack1. Separate stop/recover/carry closure needed.'],limits=['Eventrunner andcontextrequestfixtures compose actualoriginalinstructions buteventcallbacksandCDStartare record-only endpoints. Wholecommandacceptance/rootbirth,immediate/reentrantcaller,slotcachegeneration andobservermutations remainexplicit.','Reachability edges retain conditions and replacement descriptors, not evidence every reachable child executes percast.','NoActorcountdown lifecycle orGame/frozenproof changes.'])
out=ROOT/'public/reference/native-combat/hero-cooldown-trigger-phases.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),roots=len(roots)))
