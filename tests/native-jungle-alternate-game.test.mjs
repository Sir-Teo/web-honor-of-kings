import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {build} from 'esbuild';import * as THREE from 'three';
const p=JSON.parse(await readFile('public/reference/native-jungle-config/alternate/configured-actors.json'));
const sha=b=>createHash('sha256').update(b).digest('hex'),get=url=>readFile('public'+url);
const bundle=await build({stdin:{contents:"export*from'./src/native-jungle-configured';export*from'./src/native-jungle-configured-registry';export*from'./src/native-jungle-hou-yi-16930-eligibility';export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const guards={actualUnmodifiedStaticRowAndDefaultNoOverride:true,actualNormalValuePropertyGetterAndNoPerActorRemap:true,actualDynamicManagerClockMilliseconds:true};

test('27 alternate configuration identities preserve raw624-byte rows, exact fields and unresolved16410',async()=>{
 assert.equal(Object.keys(p.profiles).length,27);assert.equal(Object.keys(p.targetInputs).length,26);
 for(const [key,r] of Object.entries(p.profiles)){
  const b=await get(r.sourceRowUrl);assert.equal(b.length,624);assert.equal(sha(b),r.sourceRowSha256);assert.equal(b.readInt32LE(0),r.cfgId);assert.equal(b.readInt32LE(4),r.difficulty);
  for(const [name,value] of Object.entries(r.raw)){const o=p.monsterTable.fieldOffsets[name];assert.equal(name.startsWith('b')?b.readUInt8(o):name.startsWith('w')?b.readUInt16LE(o):name.startsWith('dw')?b.readUInt32LE(o):b.readInt32LE(o),value,key+'/'+name);}
  assert.equal(b[204],3);assert.equal(b[205],2);
  if(!r.configuredShape){assert.equal(key,'16410:1');continue;}
  const xml=await get(r.configuredShape.actorInfoUrl);assert.equal(sha(xml),r.configuredShape.actorInfoSha256);assert.equal(Number(xml.toString().match(/<iBulletHeight>(-?\d+)<\/iBulletHeight>/)[1]),p.targetInputs[key].bulletHeightRaw);
  assert.equal(p.renderInputs[key].hudHeightWorld,Math.fround(Math.fround(p.renderInputs[key].hudHeightRaw)*Math.fround(.001)));
 }
 for(const d of Object.values(p.dependencies))assert.equal(sha(await get(d.url)),d.sha256);
});

test('additional exact identities use their own stats, target height, geometry and category',()=>{
 for(const key of ['1642:1','16411:1','164101:1','266023:1','2660142:1','266060:1','266061:1']){
  const row=p.profiles[key],stats=api.nativeJungleConfiguredStatsPrepared(key,0,guards),category=api.nativeJungleCategoryForKey(key);
  assert.ok(stats.maxHp>=row.raw.iBaseHP);assert.equal(stats.dynamicPropertyId,row.raw.dwDynamicPropertyCfg);
  assert.equal(api.NATIVE_JUNGLE_TARGET_INPUTS[key].bulletHeightRaw,p.targetInputs[key].bulletHeightRaw);
  assert.equal(category.category,'advanced-monster');assert.equal(category.flightCategoryEligible,false);assert.equal(category.burstCategoryEligible,true);assert.equal(category.controlAggregateEligible,false);
  const shape=api.nativeJungleConfiguredSpherePrepared(key,{x:-10000,y:0,z:3000},{chosenConfiguredSizeXSphereAndUnchangedShape:true,actualCurrentPhysicalPoseInCommonFrameZero:true});
  assert.deepEqual(shape.sphereCenterRaw,{x:-10000,y:200,z:3000});assert.equal(shape.effectiveSphereRadiusRaw,row.configuredShape.sizeRaw[0]);
  assert.equal(api.nativeJungleConfiguredActor(row.cfgId,0,5),undefined);
 }
 assert.equal(api.NATIVE_JUNGLE_TARGET_INPUTS['266023:1'].bulletHeightRaw,600);assert.equal(api.NATIVE_JUNGLE_TARGET_INPUTS['164101:1'].bulletHeightRaw,1100);
});

test('Game recognizes alternate LizardStop for burst damage and independent slow without hero-only flight collision',()=>{
 const g=new api.Game('hou-yi'),player=g.player;g.units=[player];player.pos=api.sourceToSimulation({x:-20,z:-20});player.skillRanks=[1,1,1];player.mana=player.maxMana=10000;
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const hero=g.createUnit('hero','red',api.sourceToSimulation({x:-14,z:-20}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 const stats=api.nativeJungleConfiguredStatsPrepared('266023:1',0,guards),monster=g.createUnit('monster','neutral',api.sourceToSimulation({x:-15,z:-19}),{nativeJungleKey:'266023:1',nativeConfigId:266023,hp:stats.maxHp,...stats});
 assert.deepEqual(g.basicTargetInputs(monster),{collisionSizeXRaw:500,bulletHeightRaw:600});assert.equal(g.arthurMarkActor(monster.id).category,'advanced-monster');
 g.setInput({move:{x:0,y:0},aim:{x:hero.pos.x-player.pos.x,y:hero.pos.y-player.pos.y},pointerWorld:hero.pos,attack:false});assert.equal(g.castSkill(2),true);
 for(let i=0;i<10;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}
 let s=g.renderState().houYiUltimate;assert.equal(s.appliedHurts,2);assert.equal(g.isStunned(monster),false);assert.ok(monster.hp<stats.maxHp);assert.ok(s.slowContributions.some(c=>c.targetId===monster.id));assert.deepEqual(s.outsideCandidateSubsetIds,[]);
 for(let i=0;i<20;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}
 s=g.renderState().houYiUltimate;assert.equal(s.slowContributions.length,0);assert.equal(s.appliedHurts,2);
});

test('prepared LizardStop camp keeps the native one-metre altitude in combat geometry',()=>{
 const g=new api.Game('hou-yi');
 const monster=g.createUnit('monster','neutral',api.sourceToSimulation({x:-38.6,z:3.9}),{nativeJungleKey:'266023:1',nativeConfigId:266023,nativeElevation:1});
 const physical=g.arthurUltimateRawPosition(monster);assert.deepEqual(physical,{x:-38600,y:1000,z:3900});
 const shape=api.nativeJungleConfiguredSpherePrepared('266023:1',physical,{chosenConfiguredSizeXSphereAndUnchangedShape:true,actualCurrentPhysicalPoseInCommonFrameZero:true});
 assert.deepEqual(shape.sphereCenterRaw,{x:-38600,y:1200,z:3900});assert.equal(shape.effectiveSphereRadiusRaw,500);
 assert.equal(g.houYiUltimatePose(monster).positionRaw.y,1000);
});

test('five additional models load all8 exported skins and53 source clips through the production loader',async()=>{
 const built=await build({entryPoints:['src/native-jungle.ts'],bundle:true,write:false,format:'esm',platform:'node',packages:'external'});
 let code=built.outputFiles[0].text;code=code.replaceAll('from "three"','from '+JSON.stringify(pathToFileURL(resolve('node_modules/three/build/three.module.js')).href)).replace(/from "three\/addons\/([^"\n]+)"/g,(_,x)=>'from '+JSON.stringify(pathToFileURL(resolve('node_modules/three/examples/jsm',x)).href));
 const assets=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')),oldFetch=globalThis.fetch,oldTexture=THREE.TextureLoader.prototype.loadAsync;
 globalThis.fetch=async url=>{try{const b=await get(new URL(String(url),'https://native.invalid').pathname);return{ok:true,status:200,json:async()=>JSON.parse(b),text:async()=>b.toString()};}catch{return{ok:false,status:404};}};THREE.TextureLoader.prototype.loadAsync=async()=>new THREE.Texture();
 const manifest=JSON.parse(await get('/assets/native/jungle-alternate/manifest.json'));let pieces=0,clips=0;
 try{for(const [id,m]of Object.entries(manifest.models)){if(m.sourceNamespace!=='jungle-alternate')continue;
  const row=Object.values(assets.NATIVE_JUNGLE_ALTERNATE_BY_CFG_DIFFICULTY).find(r=>r.modelId===id),entity=await assets.loadNativeJungleEntity(row.cfgId,row.difficulty);
  assert.equal(entity.modelId,id);assert.equal(entity.pieces.length,m.rendererCount);pieces+=entity.pieces.length;clips+=entity.animations.manifest.clips.length;
  const animator=new assets.NativeJungleAnimator(entity,{idleClip:'Idle',movingClip:'Run'});assert.equal(animator.play('Bornidle'),true);animator.update(1/30,{animationSequence:0,animationName:''},false);animator.dispose();assets.disposeNativeJungleEntity(entity);
 }}finally{globalThis.fetch=oldFetch;THREE.TextureLoader.prototype.loadAsync=oldTexture;}
 assert.equal(pieces,8);assert.equal(clips,53);assert.equal(assets.nativeJungleModelForCfg(16410,1),undefined);
});
