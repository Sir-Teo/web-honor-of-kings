import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const proof=JSON.parse(await readFile('public/reference/native-entities/hero-revive-resources.json'));
const bundle=await build({entryPoints:['src/native-hero-revive.ts'],bundle:true,platform:'node',format:'esm',write:false});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const admission={unmodifiedRestorationGettersAndObservers:true,ordinaryHpSetterAccepted:true};
const restore=api.nativeHeroReviveResourcesPrepared;

test('prepared ratio-mode restoration matches original controller/initializer and Magic setter/store cases',()=>{
  assert.equal(proof.fixtures.length,16);
  for(const f of proof.fixtures){
    assert.ok(f.originalControllerStageAndInitializer&&f.originalManaRatioSetterAndStore);
    assert.equal(f.recoveryCountdownAfter,f.recoveryCountdownBefore);
    const i=f.input;if(!i.ratioMode||!i.validEnergy||i.manaValue!==10000)continue;
    assert.deepEqual(restore({maximumHP:i.maximumHP,maximumMana:i.maximumMana,currentMana:i.currentMana,
      healthRatio:i.healthValue,resourceKind:i.resourceKind},admission),
      {health:Math.min(i.maximumHP,Math.max(0,f.requestedHP)),mana:i.resourceKind===1?null:f.storedMana});
  }
});
test('HP signed64 return and Magic low32 product stay distinct; NoEnergy skips mana restoration',()=>{
  const input={maximumHP:214749,maximumMana:214749,currentMana:75,healthRatio:10000,resourceKind:0};
  assert.deepEqual(restore(input,admission),{health:214749,mana:0});
  assert.deepEqual(restore({...input,resourceKind:1},admission),{health:214749,mana:null});
  const flat=proof.fixtures.find(f=>!f.input.ratioMode);
  assert.equal(flat.requestedHP,99);assert.equal(flat.storedMana,99,'source flat mode double-truncates; helper admits only ordinary ratio mode');
  assert.equal(api.NATIVE_HERO_REVIVE_MANA_RATIO,10000);assert.equal(proof.defaults.healthRatio,null);
  for(const f of proof.fixtures)assert.ok(f.manaNotifications.every(n=>n.notify===0));
});
test('resource proof retains unchanged dependencies, code and actual dispatch identities',async()=>{
  const sha=b=>createHash('sha256').update(b).digest('hex');
  for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
  for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
  for(const[slot,target]of[['0x4b2b100','0x3598998'],['0x4aeb9a0','0x2fcdbac'],['0x4ae7370','0x2f754c8'],['0x4ae73e8','0x2f75898']])
    assert.ok(proof.relocationSlots.some(r=>r.slotRva===slot&&r.targetRva===target));
});
test('restoration rejects unresolved inputs, unsupported classes and values outside native words',()=>{
  const input={maximumHP:1000,maximumMana:640,currentMana:10,healthRatio:10000,resourceKind:0};
  assert.throws(()=>restore(input,{}),RangeError);
  for(const key of Object.keys(input))for(const value of [NaN,Infinity,.5,-2147483649,2147483648])assert.throws(()=>restore({...input,[key]:value},admission),RangeError);
  for(const key of ['maximumHP','maximumMana','currentMana'])assert.throws(()=>restore({...input,[key]:-1},admission),RangeError);
  assert.throws(()=>restore({...input,resourceKind:2},admission),RangeError);
});
