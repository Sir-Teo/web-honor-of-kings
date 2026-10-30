import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Matrix4,Quaternion,Vector3} from 'three';
import {build} from 'esbuild';
const bundled=await build({entryPoints:['src/native-jungle-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-entities/jungle-profile.json');
const report=JSON.parse(bytes);const digest=b=>createHash('sha256').update(b).digest('hex');
test('exact selected scene contains 22 groups, 9 linked points and 2 triggered monster spawners; flowers stay excluded',()=>{
 assert.equal(api.NATIVE_JUNGLE_SOURCE_PROOF.sha256,digest(bytes));assert.equal(report.provenance.sceneFileKey,'a52159d957e9f607');
 assert.equal(api.NATIVE_JUNGLE_SOURCE_PROFILE.length,33);
 const counts={};for(const p of report.profiles)counts[p.sourceScript]=(counts[p.sourceScript]??0)+1;
 assert.deepEqual(counts,{CommonSpawnGroup:22,SimpleSpawner:2,CommonSpawnPoint:9});assert.equal(report.excludedNonMonsterSpawners.length,6);
 assert.ok(report.excludedNonMonsterSpawners.every(p=>p.actorTypes.every(t=>t===7)));
 assert.equal(new Set(report.profiles.flatMap(p=>p.units.map(u=>u.cfgId))).size,26);
});
test('neutral placements independently compose full TRS and ancestor activation, retaining disabled alternate',()=>{
 for(const d of report.sourceDetails){const m=new Matrix4();for(const n of [...d.transformAncestry].reverse()){
  const p=n.localPosition,q=n.localRotation,s=n.localScale;m.multiply(new Matrix4().compose(new Vector3(p.x,p.y,p.z),new Quaternion(q.x,q.y,q.z,q.w),new Vector3(s.x,s.y,s.z)));
 }const p=report.profiles.find(p=>p.id===d.id);for(let i=0;i<16;i++)assert.ok(Math.abs(m.elements[i]-d.worldMatrixColumnVector[i%4][Math.floor(i/4)])<1e-10);
 assert.deepEqual(p.position,{x:m.elements[12],y:m.elements[13],z:m.elements[14]});assert.equal(p.activeInSerializedHierarchy,d.transformAncestry.every(n=>Boolean(n.activeSelf)));}
 const inactive=report.profiles.find(p=>p.uid===94);assert.equal(inactive.activeSelf,false);assert.equal(inactive.activeInSerializedHierarchy,false);
 const blue=report.profiles.find(p=>p.uid===58);assert.equal(blue.units[0].cfgId,266010);assert.deepEqual(blue.position,{x:-24.520000457763672,y:0,z:2.630000114440918});
});
test('source-linked camp members are exact PPtrs, while difficulty and spawn semantics remain unadmitted',()=>{
 const byid=new Map(report.profiles.map(p=>[p.componentPathId,p]));
 for(const p of report.profiles){let current=p;const chain=[];while(current){assert.ok(!chain.includes(current.componentPathId));chain.push(current.componentPathId);current=current.nextPoint?.m_PathID!=='0'?byid.get(current.nextPoint?.m_PathID):null;}assert.deepEqual(chain,p.orderedLinkedPointIds);
  assert.equal(p.runtimeSpawnAdmitted,false);for(const u of p.units){assert.equal(u.serializedDifficulty,0);assert.equal(u.resolvedRuntimeDifficulty,null);assert.deepEqual(u.availableConfigRows.map(r=>r.difficulty),[1]);}}
 assert.equal(report.profiles.find(p=>p.uid===65).orderedLinkedPointIds.length,3);
 assert.equal(report.profiles.find(p=>p.uid===92).orderedLinkedPointIds.length,2);
 const boss=report.profiles.find(p=>p.uid===83);assert.equal(boss.rawSchedulerFields.StartUpDelay,596000);assert.equal(boss.rawSchedulerFields.SpawnInternval,210000);
});
test('named monster raw baselines and full64 ActorInfo identity stay separate from runtime growth and exported templates',async()=>{
 const sources=JSON.parse(await readFile('public/reference/native-entities/jungle-resource-bindings.json','utf8'));assert.equal(report.provenance.monsterTable.nativeTableId,74);assert.equal(report.provenance.monsterTable.recordSize,624);
 for(const p of report.profiles)for(const u of p.units)for(const r of u.availableConfigRows){const a=sources.actorInfos.find(a=>a.logicalActorInfoPath===r.actorInfoPath);assert.equal(r.actorInfoKey,a.computedFullKey);assert.equal(r.actorInfoResolved,a.resolved);assert.equal(r.templateId,null);if(r.lod4)assert.deepEqual(r.lod4,a.lodSlots.find(l=>l.index===4));}
 const golem=report.profiles.find(p=>p.uid===58).units[0].availableConfigRows[0];assert.deepEqual([golem.baseHpRaw,golem.baseAttackRaw,golem.baseArmorRaw,golem.baseResistanceRaw,golem.baseSpeedRaw,golem.dynamicPropertyCfgId],[6000,190,210,150,3000,17]);assert.equal(golem.localizedName,'Azure Golem');
 const tempest=report.profiles.find(p=>p.uid===92).units[0].availableConfigRows[0];assert.equal(tempest.localizedName,'Tempest Dragon');assert.equal(tempest.baseHpRaw,39200);
});
