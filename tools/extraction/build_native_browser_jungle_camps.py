"""Source-backed selected-scene browser camp policy; does not claim native initial membership/history."""
import hashlib,json,math,struct,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(ROOT/'tools/reference'))
from build_native_structure_profile import compose,mul
from native_jungle_registration_fixture import Fixture,data
sha=lambda b:hashlib.sha256(b).hexdigest()
scene_path=REF/'recovered/native-scene-config.json';all_scene=json.loads(scene_path.read_text())
scene=next(s for s in all_scene['scenes']if s['rootSourceKey']=='1cd66375ce632345')
assert sha(scene_path.read_bytes())=='fd28e2f05d4daa7557c42da54cb2a6cd18df8d9378f2ae140cba523e90c8cef9'
deps={
 'currentMap':'public/reference/native-jungle-config/current-map-selection.json',
 'primaryConfigured':'public/reference/native-jungle-config/configured-actors.json',
 'alternateConfigured':'public/reference/native-jungle-config/alternate/configured-actors.json',
 'primaryAssets':'public/reference/native-entities/jungle-assets.json',
 'alternateAssets':'public/reference/native-entities/jungle-alternate-assets.json',
 'registration':'public/reference/native-entities/jungle-registration-entry.json'}
inputs={name:json.loads((ROOT/path).read_text())for name,path in deps.items()}
current=inputs['currentMap'];assert sha((ROOT/deps['currentMap']).read_bytes())=='97c3bb74206318899a7a12799d0ee73827d7389dc27f347a3be3cc12aff486c3'
configured={**inputs['alternateConfigured']['profiles'],**inputs['primaryConfigured']['profiles']}
assets={**inputs['alternateAssets']['cfgDifficulty'],**inputs['primaryAssets']['cfgDifficulty']}
ms={m['path_id']:m for m in scene['monoBehaviours']};gos={g['path_id']:g for g in scene['gameObjects']};trs={t['path_id']:t for t in scene['transforms']};bygo={t['data']['m_GameObject']['m_PathID']:t for t in scene['transforms']};cache={}
def world(pid,stack=()):
 assert pid not in stack
 if pid not in cache:
  t=trs[pid]['data'];parent=t['m_Father']['m_PathID'];local=compose(t);cache[pid]=mul(world(parent,stack+(pid,)),local)if parent!='0'else local
 return cache[pid]
def ancestry(go):
 rows=[];pid=bygo[go]['path_id']
 while pid!='0':
  t=trs[pid];g=gos[t['data']['m_GameObject']['m_PathID']];rows.append(dict(transformPathId=pid,gameObjectPathId=g['path_id'],name=g['data']['m_Name'],activeSelf=bool(g['data']['m_IsActive'])));pid=t['data']['m_Father']['m_PathID']
 return rows
def rounded(v):return math.floor(v*1000+.5)
timer_fields=['StartUpDelay','StartUpDelayRandomRange','SpawnInternval','SpawnInternvalRandomRange','SpawnTimes','SpawnTimesRandomRange','InvalidTime','IsInvalidByGameTime','IntervalRule','EnableProb','bTriggerSpawn','StartUpPreDisplayTime','PreDisplayTime','evolutionTimeMs','DisplayDelayTime','MinDifficulty','MaxDifficulty','RandomCount','RandomCountRandomRange','SpawnStyle','bSequentialMeta','NextGroups','KillCurrentWhenSwitch']
details=[]
def members_for(group):
 members=[];pid=group['source']['componentPathId'];seen=set();chainIndex=0
 while pid!='0':
  assert pid not in seen;seen.add(pid);m=ms[pid];d=m['data'];assert m['scriptName']in['CommonSpawnGroup','CommonSpawnPoint']
  matrix=world(bygo[d['m_GameObject']['m_PathID']]['path_id']);position={a:matrix[i][3]for i,a in enumerate('xyz')};direction=[matrix[i][2]for i in range(3)];norm=math.sqrt(sum(x*x for x in direction));assert norm>0
  source_forward=[x/norm for x in direction]
  posRaw=group['positionRaw']if chainIndex==0 else[rounded(position[a])for a in'xyz']
  forward=group['forwardRaw']if chainIndex==0 else[rounded(v)for v in source_forward]
  chain=ancestry(d['m_GameObject']['m_PathID']);assert d['m_Enabled'] and all(c['activeSelf']for c in chain)
  if 1<=group['index']<=16:assert d['RandomPos']==0 and d['RandomCountRandomRange']==0 and d['SpawnStyle']==0
  for spawnerIndex,s in enumerate(d['SpawnerList']):
   meta=s['TheActorMeta'];assert meta['ActorType']==1 and meta['Difficuty']==0 and meta['ActorCamp']==0 and s['SpawnType']==1
   key=str(meta['ConfigId'])+':1';row=configured[key];asset=assets[key];assert asset['resolved'] and row['actorInfoKey']==asset['actorInfoKey']
   member=dict(id=pid+':'+str(spawnerIndex),pointId=pid,pointScript=m['scriptName'],chainIndex=chainIndex,spawnerIndex=spawnerIndex,
    cfgId=meta['ConfigId'],configuredKey=key,difficulty=1,serializedDifficulty=meta['Difficuty'],
    positionRaw=posRaw,forwardRaw=forward,coordinateAuthority='historical-native-head-corrob'if chainIndex==0 else'authored-TRS-rounded-browser-policy',
    displayDelayMs=d['DisplayDelayTime'],forbidSelectTimeMs=s['ForbidSelectTime'],passiveSkillIds=row['passiveSkillIds'],pursuit=s['Pursuit'],
    localizedName=row['localizedName'],modelId=asset['modelId'],actorInfoKey=row['actorInfoKey'])
   members.append(member);details.append(dict(memberId=member['id'],rawPointComponent=m,rawSpawner=s,sourceWorldPosition=position,sourceWorldForward=source_forward,
    worldMatrix=matrix,ancestry=chain,actorInfoSource=dict(configuredKey=key,sourceRowUrl=row['sourceRowUrl'],sourceRowSha256=row['sourceRowSha256'],actorInfoKey=row['actorInfoKey'])))
  pid=d['NextPoint']['m_PathID'];chainIndex+=1
 return members
groups=[]
for g in current['groups']:
 pid=g['source']['componentPathId'];m=ms[pid];d=m['data'];classification='ordinary-camp'if 1<=g['index']<=16 else'staged-objective'if g['index']in[17,18,19,20,22]else'auxiliary-spawn'
 assert len(d['SpawnerList'])==1 and d['SpawnerList'][0]['TheActorMeta']['ConfigId']==g['cfgId']
 groups.append(dict(id='1cd66375ce632345:'+pid,observedIndex=g['index'],classification=classification,componentPathId=pid,
  authoredUid=d['uid'],pointOrder=d['PointOrder'],startupDelayMs=d['StartUpDelay'],spawnIntervalMs=d['SpawnInternval'],displayDelayMs=d['DisplayDelayTime'],
  invalidTimeMs=d['InvalidTime'],spawnTimes=d['SpawnTimes'],schedulerRaw={k:d[k]for k in timer_fields if k in d},members=members_for(g)))
ordinary=[g for g in groups if g['classification']=='ordinary-camp'];assert len(groups)==23 and len(ordinary)==16 and sum(len(g['members'])for g in ordinary)==20
observed_ids={g['componentPathId']for g in groups};authored_only=[]
authored=[m for m in scene['monoBehaviours']if m['scriptName']=='CommonSpawnGroup'];assert len(authored)==35
for m in authored:
 d=m['data'];assert d['MinDifficulty']==d['MaxDifficulty']==d['EnableProb']==0 and d['m_Enabled']==1
 if m['path_id']in observed_ids:continue
 chain=ancestry(d['m_GameObject']['m_PathID']);cfgs=[s['TheActorMeta']['ConfigId']for s in d['SpawnerList']]
 authored_only.append(dict(componentPathId=m['path_id'],authoredUid=d['uid'],cfgIds=cfgs,
  classification='unobserved-startup1642'if cfgs==[1642]else'authored-inactive',componentEnabled=True,activeInAuthoredHierarchy=all(c['activeSelf']for c in chain),ancestry=chain,
  schedulerRaw={k:d[k]for k in timer_fields if k in d}))
assert len(authored_only)==12 and sum(x['activeInAuthoredHierarchy']for x in authored_only)==10
startup=next(g for g in scene['gameObjects']if g['data']['m_Name']=='Startup');sc=[ms[c['component']['m_PathID']]for c in startup['data']['m_Component']if c['component']['m_PathID']in ms]
params=next(m for m in sc if m['scriptName']=='BlueprintParamConfig');binder=next(m for m in sc if m['scriptName']=='BlueprintBinder')
boundGos={v['_goValue']['m_PathID']for v in params['data']['NamedVariable']};startupGroups=[m for m in authored if m['data']['m_GameObject']['m_PathID']in boundGos]
assert len(startupGroups)==10 and all(m['data']['SpawnerList'][0]['TheActorMeta']['ConfigId']==1642 for m in startupGroups)
# Exact readiness body admits both zero bounds without following a LevelContext pointer.
f=Fixture([(0x36b80e0,0x90)],[]);f.map(0x49afff0,8);f.q(0x49afff0,0);f.run(0x36b80e0,0x200000)
from unicorn.arm64_const import UC_ARM64_REG_W0
assert f.u.reg_read(UC_ARM64_REG_W0)==1
fresh_path=REF/'recovered/arthur-solo/final-fresh-jag-phase1-1029-hm/summary.json';fresh=json.loads(fresh_path.read_text());fg=fresh['mapGroups']
assert fresh['stableUsedBytes'] and fresh['usedMappingsEqual'] and not fresh['changedRanges'] and fg['count']==23
assert [r['spawner']['cfg']for r in fg['actorChains']]==[g['cfgId']for g in current['groups']]
source=dict(sceneKey='1cd66375ce632345',url='/reference/native-jungle-config/browser-fixed-camps.json',policy='chosen16ordinaryGroupsWith20authoredMembers',nativeInitialMembershipEstablished=False,currentMapSourceSha256=sha((ROOT/deps['currentMap']).read_bytes()))
profile=ROOT/'src/native-browser-jungle-camp-profile.ts';text='// Generated source-backed browser camp staging policy; native startup history remains separate.\n'
for name,value in [('NATIVE_BROWSER_JUNGLE_CAMP_SOURCE',source),('NATIVE_BROWSER_JUNGLE_SCENE_GROUPS',groups),('NATIVE_BROWSER_JUNGLE_AUTHORED_ONLY_GROUPS',authored_only)]:text+='export const '+name+' = '+json.dumps(value,indent=2)+' as const;\n'
if profile.exists():assert profile.read_text()==text,'Existing browser camp profile differs; review an addendum'
else:profile.write_text(text)
paths=['src/native-browser-jungle-camps.ts','src/native-browser-jungle-camp-profile.ts','src/native-movement.ts','src/native-layout.ts','tools/reference/build_native_structure_profile.py']
proof=dict(schemaVersion=1,authority='Explicit selected-scene browser staging policy from exact authored groups/member chains and separately observed current group membership. No initial native membership, order or lifecycle claim.',
 source=source,dependencies=[dict(name=name,path=path,sha256=sha((ROOT/path).read_bytes()))for name,path in deps.items()],
 privateScene=dict(path=str(scene_path),sha256=sha(scene_path.read_bytes()),sourceFile=scene['sourceFiles']['1cd66375ce632345']),
 groups=groups,ordinaryObservedIndices=[g['observedIndex']for g in ordinary],ordinaryGroupCount=16,ordinaryMemberCount=20,
 authoredOnlyGroups=authored_only,memberSourceDetails=details,
 readiness=dict(rva='0x36b80e0',length=0x90,sha256=sha(data(0x36b80e0,0x90)),bytesHex=data(0x36b80e0,0x90).hex(),
  authoredAll35MinMaxZero=True,originalHostFixture=dict(min=0,max=0,globalHolderNull=True,result=1),excludesTenStartupGroups=False),
 startupBlueprintSeed=dict(gameObject=startup,binder=binder,params=params,linkedGroupIds=[m['path_id']for m in startupGroups],
  activationConsumerEstablished=False),
 freshComparison=dict(path=str(fresh_path),sha256=sha(fresh_path.read_bytes()),root=fresh['root'],frame=fresh['frame5c'],logical=fresh['logical80'],groupCount=fg['count'],
  cfgSequence=[r['spawner']['cfg']for r in fg['actorChains']],matchesHistoricalCfgSequence=True,componentEnabled29Observed=False,ownerActiveB4Observed=False),
 implementation=[dict(path=path,sha256=sha((ROOT/path).read_bytes()))for path in paths],
 admission=dict(chosenBrowser16CampMembership=True,completeAuthoredLinkedMembers=True,difficultyOneChosenPolicy=True,
  nativeInitialCampSetEstablished=False,nativeInitialOrderEstablished=False,nativeBirthSchedulingEstablished=False,
  nativeTenStartupOmissionExplained=False,targetCalls=0,targetWrites=0,newNativeReads=0,gameEdits=False),
 limits=['All23 observed group definitions remain retained, including5staged-objective groups and2auxiliary groups; only16 ordinary groups are the initial browser policy.',
  '35 authored groups include10 active Startup1642 groups and2inactive groups. All35 zero difficulty bounds pass original readiness; difficulty1 does not explain the missing ten.',
  'Fresh HM data contains generation/vtable/spawner identities but not enabled29/raw-ownerB4, so23 entries do not prove current enabled owners or initial registration history.',
  'Startup BlueprintBinder EndGameCelebration and10namedObject variables exactly reference1642 groups; actual activation/deactivation consumer is not yet bound.',
  'Heads use historical native-corrob raw poses; child poses/headings are deterministic authored TRS rounded*1000 browser inputs, not fresh native child pose observations.',
  'Raw serialized difficulty0 is preserved and chosen configured difficulty1 is explicit. No universal native0→1 remap is claimed.',
  'Startup/display/forbid times, intervals and pursuit fields are source data. Birth/availability/respawn/AI cadence and final presentation remain explicit browser adapters.',
  'Flattened linked-point order is a browser initialization choice; it is not engine visitation, native append order or an emission schedule.'])
out=ROOT/'public/reference/native-jungle-config/browser-fixed-camps.json';text=json.dumps(proof,indent=2)+'\n'
if out.exists():assert out.read_text()==text,'Immutable camp policy proof differs; use an addendum'
else:out.write_text(text)
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),groups=len(groups),ordinaryGroups=16,ordinaryMembers=20)))
