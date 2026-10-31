import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {isAbsolute} from 'node:path';
import {optionalReferenceInputAvailable as available} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-source.json'));
const root=p.roots[0],program=p.programs.find(p=>p.key===root.rootProgramKey),props=e=>Object.fromEntries(e.properties.filter(p=>p.name).map(p=>[p.name,p.value]));
test('Flash source graph retains exact bytes, registered properties and current generator receipts',()=>{
 for(const r of [p.generator,...p.dependencies,...p.schemaSources,p.classNameSource])if(!isAbsolute(r.path)||available(r.path))assert.equal(sha(readFileSync(r.path)),r.sha256);
 for(const program of p.programs){
  const b=Buffer.from(program.bytesHex,'hex');assert.equal(sha(b),program.sourceSha256);
  for(const t of program.tracks)for(const e of t.events)for(const f of e.properties){
   const raw=Buffer.from(f.rawHex,'hex');assert.equal(b.readUInt8(f.sourceByteOffset),f.propertyIndex);assert.equal(b.readUInt32LE(f.sourceByteOffset+1),raw.length);assert.deepEqual(b.subarray(f.sourceByteOffset+5,f.sourceByteOffset+5+raw.length),raw);
  }
 }
 const cd=JSON.parse(readFileSync('public/reference/native-combat/flash-cooldown.json'));
 assert.equal(root.source.rowSha256,cd.sourceRow.sha256);assert.equal(root.source.stride,1088);
});
test('Flash80115 binds120000 configured cooldown and13-track200ms root independently of a native active slot',()=>{
 assert.equal(p.roots.length,1);assert.equal(root.skillId,80115);assert.equal(root.configuredCooldownMs,120000);
 assert.equal(program.key,'909a81a9c2b2056b');assert.equal(program.logicalPath,'Prefab_Characters/Prefab_Hero/KeySpell/S15');assert.equal(program.declaredMs,200);assert.equal(program.tracks.length,13);
 assert.deepEqual(program.parameters,[{name:'self',value:0},{name:'target',value:1},{name:'bullet',value:2}]);
 assert.deepEqual(program.referenceParameters.map(p=>[p.name,p.type,p.value]),[['targetdir','VInt3',[0,0,0]],['_TargetDir','VInt3',[0,0,0]]]);
 const cd=program.tracks.find(t=>t.eventClass==='AGE::SkillCDTriggerTick');assert.deepEqual(cd.events.map(e=>[e.startMs,e.durationMs]),[[0,0]]);assert.deepEqual(props(cd.events[0]),{targetId:0});
 assert.match(p.limits.join(' '),/does not establish an active native slot/);
});
test('Flash ordinary and conditional-height movement tracks retain exact native inputs and complementary conditions',()=>{
 const filter=program.tracks[5];assert.deepEqual(props(filter.events[0]),{targetId:0,bFilterBufferLayers:true,buffId:545150,operatorType:4});
 const a=program.tracks[6],b=program.tracks[7];assert.equal(a.eventClass,'AGE::MoveActorDuration');assert.equal(b.eventClass,a.eventClass);
 assert.deepEqual(a.conditions,[{id:5,value:false}]);assert.deepEqual(b.conditions,[{id:5,value:true}]);
 assert.deepEqual(a.events.map(e=>[e.startMs,e.durationMs]),[[0,100]]);assert.deepEqual(b.events.map(e=>[e.startMs,e.durationMs]),[[0,100]]);
 const expected={moveType:2,actorId:0,bUseSkillDir:true,moveDistance:4000,moveSpeed:1000000,teleport:true,IgnoreCollision:true,bRecordFlashDir:true,bUseFlushMoveOptimization:true};
 assert.deepEqual(props(a.events[0]),expected);assert.deepEqual(props(b.events[0]),{...expected,keepY:true});
 const child=p.combines[0];assert.equal(child.combineId,545150);assert.equal(p.programs.find(p=>p.key===child.programKey).logicalPath,'Prefab_Characters/Prefab_Hero/545_LuoQi/skill/S1E5');
});
test('Flash appearance branch and delayed particle timing remain distinct from movement',()=>{
 for(const i of [2,3,8,9])assert.equal(program.tracks[i].eventClass,'AGE::TriggerParticleTick');
 assert.deepEqual([2,3,8,9].map(i=>program.tracks[i].events[0].startMs),[0,0,50,50]);
 assert.deepEqual([2,3,8,9].map(i=>program.tracks[i].conditions),[[{id:0,value:false}],[{id:0,value:true}],[{id:0,value:false}],[{id:0,value:true}]]);
 for(const i of [2,3,8,9])assert.equal(props(program.tracks[i].events[0]).applyActionSpeedToParticle,false);
 assert.match(p.limits.join(' '),/no playback or native rendering parity/);
});
