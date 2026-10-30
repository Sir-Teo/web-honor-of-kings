import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/native-energy-hud-policy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const proof=JSON.parse(await readFile('public/reference/native-hud-overhead/energy-visibility.json','utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
test('source class vtable slot10 controls HUD visibility independently of cost slot11/nativeE8',async()=>{
 assert.equal(hash(await readFile('public'+api.nativeEnergyHudPolicy.proofUrl)),api.nativeEnergyHudPolicy.proofSha256);
 assert.equal(proof.managedBinding.visibilityCall,'0x5b9fd74 class+0x1d8');
 assert.equal(proof.managedBinding.visibilitySlot,10);assert.equal(proof.managedBinding.costSlot,11);
 for(const type of proof.vtable)assert.equal(type.slots.find(x=>x.slot===10).name,'ShouldShowHud');
 assert.deepEqual(proof.managedBinding.factoryMethodSpec.arguments,['EnergyLogic','EnergyAttribute']);
 assert.equal(proof.managedBinding.fallback.boundCreateType,'EnergyLogic');
 assert.deepEqual(proof.managedBinding.registeredAttributes.map(x=>[x.name,x.classFactoryKey]),[['NoEnergy',1],['Blood',6],['Mass',10],['LixinEnergy',19]]);
});
test('selected native heroes use the proved guard and ordinary configured sprite',()=>{
 for(const id of [142,169]){const p=api.nativeEnergyHudState(id,300,600);assert.equal(p.visible,true);assert.equal(p.fill,.5);assert.equal(p.spriteName,'Battle_blueHp');assert.equal(p.managedClass,'EnergyLogic');}
 const arthur=api.nativeEnergyHudState(166,0,0);assert.equal(arthur.visible,false);assert.equal(arthur.spriteName,undefined);
 assert.equal(api.nativeEnergyHudState(999,1,2),undefined);assert.equal(api.nativeEnergyHudState(142,1,2,false),undefined);
 assert.equal(api.nativeConfiguredEnergyHudVisible(19),undefined);
});
test('source raw refresh ratio, native table state and exact atlas bytes stay explicit',async()=>{
 assert.equal(api.nativeEnergyHudRefreshRatio(5,0),0);assert.equal(api.nativeEnergyHudRefreshRatio(12,10),1.2);
 const magic=proof.spriteStates.find(x=>x.energyConfigKey===0);assert.equal(magic.states[0].spriteName,'Battle_blueHp');assert.equal(magic.states[1].spriteName,'');assert.ok(magic.states.every(x=>x.bType===0));
 const image=proof.ordinarySpritePath.atlas.png;assert.equal(hash(await readFile('public'+image.url)),image.sha256);
 assert.equal(proof.fill.setterClamp,false);
});
