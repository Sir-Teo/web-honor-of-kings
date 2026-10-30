import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Matrix4,Quaternion,Vector3} from 'three';
import {build} from 'esbuild';
const compiled=await build({stdin:{contents:"export * from './src/native-structure-profile'; export {SOURCE_CRYSTALS} from './src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const reference=JSON.parse(await readFile('public/reference/native-entities/structure-profile.json','utf8'));
const bindings=JSON.parse(await readFile('public/reference/native-entities/entity-bindings.json','utf8'));
const source=bindings.scenes.find(s=>s.sourceKey===reference.provenance.sceneFileKey);
const digest=b=>createHash('sha256').update(b).digest('hex');
// Independent source coordinates, ordered outside/middle/inside. Names play no role.
const fixtures={
 blue:{top:[[1690,-51.79999923706055,21.18000030517578],[1691,-51.09809875488281,-7.1315999031066895],[1696,-49.939998626708984,-27.666000366210938]],mid:[[1690,-11.848699569702148,-9.015199661254883],[1691,-19.95680046081543,-22.637300491333008],[1697,-34.588199615478516,-34.58649826049805]],bottom:[[1690,26,-50.31999969482422],[1691,-2.799999952316284,-49.79999923706055],[1698,-27.666099548339844,-49.939998626708984]]},
 red:{top:[[1693,-21.18000030517578,51.79999923706055],[1694,2.799999952316284,49.79999923706055],[1699,27.600000381469727,49.900001525878906]],mid:[[1693,11.848699569702148,9.015199661254883],[1694,19.95680046081543,22.637300491333008],[16100,34.588199615478516,34.58649826049805]],bottom:[[1693,50.31999969482422,-26],[1694,51.09809875488281,7.1315999031066895],[16101,49.95000076293945,27.666000366210938]]}
};
test('all eighteen lane towers use exact authored ActorConfig coordinates and enum tier/lane tags',()=>{
 assert.equal(api.NATIVE_STRUCTURE_PROFILE.length,24);assert.equal(api.NATIVE_TOWER_PROFILES.length,18);assert.equal(api.NATIVE_BASE_PROFILES.length,2);
 assert.deepEqual(api.NATIVE_STRUCTURE_PROFILE,reference.profiles);
 for(const[team,lanes]of Object.entries(fixtures))for(const[lane,tiers]of Object.entries(lanes))for(let index=0;index<3;index++){
  const profile=api.NATIVE_TOWER_PROFILES.find(p=>p.team===team&&p.lane===lane&&p.nativeOrganPosition===index),[cfg,x,z]=tiers[index];
  assert.ok(profile);assert.equal(profile.cfgId,cfg);assert.deepEqual(profile.position,{x,y:0,z});assert.equal(profile.nativeOrganBranch,{top:1,mid:2,bottom:3}[lane]);assert.equal(profile.protectionOrderForCurrentSimulator,2-index);assert.equal(profile.templateId,'tower-'+team);
 }
 for(const base of api.NATIVE_BASE_PROFILES){assert.equal(base.cfgId,base.team==='blue'?92:95);assert.equal(base.nativeOrganType,2);assert.equal(base.nativeOrganPosition,3);assert.equal(base.lane,null);assert.equal(base.position.x,api.SOURCE_CRYSTALS[base.team].x);assert.equal(base.position.z,api.SOURCE_CRYSTALS[base.team].z);}
});
test('all twenty-four world placements independently compose their serialized Transform ancestry',()=>{
 for(const detail of reference.sourceDetails){
  const matrix=new Matrix4();for(const node of [...detail.transformAncestry].reverse()){
   const p=node.localPosition,q=node.localRotation,s=node.localScale;matrix.multiply(new Matrix4().compose(new Vector3(p.x,p.y,p.z),new Quaternion(q.x,q.y,q.z,q.w),new Vector3(s.x,s.y,s.z)));
  }
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)assert.ok(Math.abs(matrix.elements[col*4+row]-detail.worldMatrixColumnVector[row][col])<1e-10);
  const p=reference.profiles.find(p=>p.id===detail.profileId);assert.equal(p.position.x,matrix.elements[12]);assert.equal(p.position.y,matrix.elements[13]);assert.equal(p.position.z,matrix.elements[14]);assert.equal(p.cfgId,detail.rawActorConfig.ConfigID);assert.equal(p.nativeBattleOrder,detail.rawActorConfig.BattleOrder);assert.deepEqual(p.nativeBattleOrderDepend,detail.rawActorConfig.BattleOrderDepend);
 }
});
test('render roots are full resource-identity joins; unexported spring helpers stay explicit',async()=>{
 for(const p of api.NATIVE_STRUCTURE_PROFILE){
  const actor=source.actors.find(a=>a.componentPathId===p.sourceProof.componentPathId),row=actor.organRows.find(r=>r.difficulty===p.difficulty),lod=row.exactRenderTemplate.lodSlots.find(l=>l.index===4);
  assert.equal(p.nativeOrganType,row.organType);assert.deepEqual(p.rootPPtr,{fileKey:lod.fileKey,gameObjectPathId:lod.rootGameObjectPathId});assert.equal(p.sourceProof.actorInfoKey,row.exactRenderTemplate.actorInfoKey);
  if(p.templateId){assert.equal(p.templateId,lod.template.templateId);assert.ok(p.manifest.startsWith('/assets/native/entities/'));const manifest=JSON.parse(await readFile('public'+p.manifest,'utf8'));assert.equal(manifest.schema,1);assert.ok(manifest.objects.length>0);}
 }
 const helpers=api.NATIVE_STRUCTURE_PROFILE.filter(p=>p.kind==='spring'||p.kind==='spring-tower');assert.equal(helpers.length,4);assert.ok(helpers.every(p=>p.templateId===null));
 assert.equal(helpers.find(p=>p.cfgId===21).kind,'spring'); // Its localized 'Blue Base' label must not reclassify it as the crystal.
 assert.equal(helpers.find(p=>p.cfgId===44).packageObjectAvailable,true);
});
test('native reflected field types prove OrganPos/OrganBranch associations and source enum values',async()=>{
 const schema=JSON.parse(await readFile('public/reference/native-entities/structure-actorconfig-schema.json','utf8'));
 const fields=schema.classes.find(c=>c.name==='ActorConfig').members;
 for(const field of fields){assert.equal(Buffer.from(field.rawMemberBytesHex,'hex').readInt32LE(76),field.nativeFieldOffset);assert.equal(Buffer.from(field.nameBytesHex,'hex').toString('utf8'),field.name);}
 assert.equal(fields.find(f=>f.name==='theOrganPos').nativeValueTypeName,'OrganPos');assert.equal(fields.find(f=>f.name==='theOrganBranch').nativeValueTypeName,'OrganBranch');
 assert.deepEqual(reference.provenance.enumBindings.OrganPos,{OutSide:0,Middle:1,InSide:2,Base:3});assert.deepEqual(reference.provenance.enumBindings.OrganBranch,{Null:0,Up:1,Mid:2,Down:3,Mid2:4});
});
test('structure profile input hashes bind the exact scene, metadata and exported asset snapshots',async()=>{
 for(const[path,hash]of Object.entries(reference.provenance.inputs))assert.equal(digest(await readFile(path)),hash,path);
 for(const input of Object.values(reference.provenance.externalInputs))assert.equal(digest(await readFile(input.path)),input.sha256,input.path);
});
