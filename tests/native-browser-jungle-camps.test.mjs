import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const raw=await readFile('public/reference/native-jungle-config/browser-fixed-camps.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const built=await build({entryPoints:['src/native-browser-jungle-camps.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const guards={selectedScene1cdAndOrdinarySubset:true,chosenDifficultyOne:true,authoredLinkedMembersAndRoundedChildPoses:true,browserInitializationOrder:true};

test('explicit browser subset has16 ordinary source groups and20 complete linked member identities',()=>{
 assert.deepEqual(p.ordinaryObservedIndices,Array.from({length:16},(_,i)=>i+1));
 assert.equal(api.NATIVE_BROWSER_JUNGLE_SCENE_GROUPS.length,23);assert.equal(api.NATIVE_BROWSER_ORDINARY_JUNGLE_CAMPS.length,16);
 const plan=api.nativeBrowserOrdinaryJungleSpawnPlan(guards);assert.equal(plan.length,20);assert.equal(new Set(plan.map(r=>r.member.id)).size,20);
 assert.deepEqual(plan.filter(r=>r.member.chainIndex>0).map(r=>r.member.configuredKey),['2660081:1','2660521:1','2660081:1','2660531:1']);
 for(const row of plan){assert.equal(row.member.configuredKey,`${row.member.cfgId}:1`);assert.equal(row.member.difficulty,1);assert.equal(row.member.serializedDifficulty,0);
  const detail=p.memberSourceDetails.find(d=>d.memberId===row.member.id);assert.ok(detail);
  assert.equal(detail.rawSpawner.TheActorMeta.ConfigId,row.member.cfgId);assert.deepEqual(detail.rawSpawner.Pursuit,row.member.pursuit);
  assert.equal(detail.rawSpawner.ForbidSelectTime,row.member.forbidSelectTimeMs);assert.equal(detail.rawPointComponent.data.DisplayDelayTime,row.member.displayDelayMs);
 }
 for(const camp of api.NATIVE_BROWSER_ORDINARY_JUNGLE_CAMPS){
  const details=camp.members.map(m=>p.memberSourceDetails.find(d=>d.memberId===m.id));
  details.forEach((d,i)=>assert.equal(d.rawPointComponent.data.NextPoint.m_PathID,details[i+1]?.rawPointComponent.path_id??'0'));
  assert.equal(camp.startupDelayMs,camp.schedulerRaw.StartUpDelay);assert.equal(camp.spawnIntervalMs,camp.schedulerRaw.SpawnInternval);
 }
});

test('head poses retain native corroboration, child poses retain explicit authored rounding, and world conversion preserves physical Y',async()=>{
 const current=JSON.parse(await readFile(p.dependencies.find(d=>d.name==='currentMap').path));
 for(const g of p.groups){assert.deepEqual(g.members[0].positionRaw,current.groups[g.observedIndex].positionRaw);assert.deepEqual(g.members[0].forwardRaw,current.groups[g.observedIndex].forwardRaw);}
 for(const row of api.nativeBrowserOrdinaryJungleSpawnPlan(guards)){
  const r=row.member.positionRaw,f=Math.fround;
  assert.deepEqual(row.positionWorld,{x:f(r[0]*f(.001)),y:f(r[1]*f(.001)),z:f(r[2]*f(.001))});assert.equal(row.nativeElevation,row.positionWorld.y);
  assert.ok(Number.isFinite(row.simulationPosition.x)&&Number.isFinite(row.simulationPosition.y));
  if(row.member.chainIndex>0){const d=p.memberSourceDetails.find(x=>x.memberId===row.member.id);
   assert.deepEqual(row.member.positionRaw,['x','y','z'].map(a=>Math.round(d.sourceWorldPosition[a]*1000)));
   assert.deepEqual(row.member.forwardRaw,d.sourceWorldForward.map(v=>Math.round(v*1000)));
   assert.equal(row.member.coordinateAuthority,'authored-TRS-rounded-browser-policy');
  }
 }
 const raised=api.nativeBrowserOrdinaryJungleSpawnPlan(guards).filter(r=>r.member.positionRaw[1]===1000);assert.equal(raised.length,2);assert.ok(raised.every(r=>r.nativeElevation===1));
});

test('all23 observed groups and12 authored-only groups remain staged rather than redefined as completed scene coverage',()=>{
 assert.equal(p.groups.filter(g=>g.classification==='staged-objective').length,5);assert.equal(p.groups.filter(g=>g.classification==='auxiliary-spawn').length,2);
 assert.equal(p.authoredOnlyGroups.length,12);const startup=p.authoredOnlyGroups.filter(g=>g.classification==='unobserved-startup1642');assert.equal(startup.length,10);
 assert.ok(startup.every(g=>g.activeInAuthoredHierarchy&&g.componentEnabled&&g.cfgIds[0]===1642));
 assert.deepEqual(p.authoredOnlyGroups.filter(g=>!g.activeInAuthoredHierarchy).map(g=>g.authoredUid).sort((a,b)=>a-b),[101,107]);
 assert.equal(p.groups.find(g=>g.observedIndex===22).schedulerRaw.SpawnStyle,1);
 assert.equal(p.readiness.authoredAll35MinMaxZero,true);assert.deepEqual(p.readiness.originalHostFixture,{min:0,max:0,globalHolderNull:true,result:1});assert.equal(p.readiness.excludesTenStartupGroups,false);
 assert.equal(p.startupBlueprintSeed.binder.data.bluePrint[0].bluePrint,'PVP/EndGameCelebration.gl');assert.equal(p.startupBlueprintSeed.linkedGroupIds.length,10);assert.equal(p.startupBlueprintSeed.activationConsumerEstablished,false);
});

test('every selected cfg1 has exact existing configured/model identity and passive rows with source primary precedence',async()=>{
 const get=async name=>JSON.parse(await readFile(p.dependencies.find(d=>d.name===name).path));
 const [primary,alternate,assets,alternateAssets]=await Promise.all(['primaryConfigured','alternateConfigured','primaryAssets','alternateAssets'].map(get));
 for(const camp of p.groups)for(const m of camp.members){const row=primary.profiles[m.configuredKey]??alternate.profiles[m.configuredKey],model=assets.cfgDifficulty[m.configuredKey]??alternateAssets.cfgDifficulty[m.configuredKey];
  assert.ok(row&&model.resolved);assert.equal(m.actorInfoKey,row.actorInfoKey);assert.equal(m.actorInfoKey,model.actorInfoKey);assert.equal(m.modelId,model.modelId);assert.deepEqual(m.passiveSkillIds,row.passiveSkillIds);
 }
});

test('policy admissions reject implicit scene, difficulty, child pose or native-order assumptions',()=>{
 for(const key of Object.keys(guards))assert.throws(()=>api.nativeBrowserOrdinaryJungleSpawnPlan({...guards,[key]:false}),/policy admissions/);
 assert.throws(()=>api.nativeBrowserOrdinaryJungleSpawnPlan({}),/policy admissions/);
 assert.equal(p.admission.chosenBrowser16CampMembership,true);assert.equal(p.admission.completeAuthoredLinkedMembers,true);
 for(const key of ['nativeInitialCampSetEstablished','nativeInitialOrderEstablished','nativeBirthSchedulingEstablished','nativeTenStartupOmissionExplained'])assert.equal(p.admission[key],false);
 assert.equal(p.freshComparison.groupCount,23);assert.equal(p.freshComparison.matchesHistoricalCfgSequence,true);assert.equal(p.freshComparison.componentEnabled29Observed,false);assert.equal(p.freshComparison.ownerActiveB4Observed,false);
});

test('new camp policy pins historical source proofs and isolated helper/profile without Game changes',async()=>{
 assert.equal(sha(raw),'f53a129b307df5aed9b860fc080df8b478e43dfe5558a8192db7b48f510fc5ea');
 for(const d of [...p.dependencies,...p.implementation])assert.equal(sha(await readFile(d.path)),d.sha256,d.name??d.path);
 const b=Buffer.from(p.readiness.bytesHex,'hex');assert.equal(b.length,0x90);assert.equal(sha(b),p.readiness.sha256);
 assert.equal(p.admission.targetCalls,0);assert.equal(p.admission.targetWrites,0);assert.equal(p.admission.newNativeReads,0);assert.equal(p.admission.gameEdits,false);
 assert.equal(api.NATIVE_BROWSER_JUNGLE_CAMP_SOURCE.sceneKey,'1cd66375ce632345');assert.equal(api.NATIVE_BROWSER_JUNGLE_CAMP_SOURCE.nativeInitialMembershipEstablished,false);
});
