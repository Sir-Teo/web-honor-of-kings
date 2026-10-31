import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeManaRegenerationStep,nativeManaRegenerationProperty32Prepared} from '../src/native-mana-regeneration.ts';
import {BROWSER_MANA_REGENERATION_PROFILE as profile} from '../src/browser-mana-regeneration-profile.ts';
const bytes=readFileSync(new URL('../public/reference/native-combat/mana-regeneration.json',import.meta.url));
const proof=JSON.parse(bytes);

test('Magic recovery matches complete original BaseEnergy update ARM executions',()=>{
  for(const f of proof.fixtures)assert.deepEqual(nativeManaRegenerationStep(f.input,true),f.result,JSON.stringify(f.input));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),profile.proofSha256);
  assert.equal(createHash('sha256').update(readFileSync(new URL('../src/native-mana-regeneration.ts',import.meta.url))).digest('hex'),proof.helperSha256);
});

test('Property32 baseline matches original complete function3 getters for all selected hero rows',()=>{
  for(const row of proof.rows)for(const{property32,...input}of row.fixtures)assert.equal(nativeManaRegenerationProperty32Prepared(input,true),property32);
  assert.deepEqual(proof.rows.map(r=>[r.heroId,r.energyType,r.baseRaw,r.growthRaw]),[[142,0,160000,11429],[166,1,0,0],[169,0,150000,10715]]);
  assert.equal(nativeManaRegenerationProperty32Prepared({baseRaw:19999,growthRaw:9999,soulLevel:2},true),1,'truncate base and growth separately');
});

test('source countdown emits once, carries overshoot and retains a nonpositive clock while ineligible',()=>{
  const input={remainingMs:1,actorDeltaMs:5000,intervalMs:1000,controlState:4,forbidRecoveryCount:0,currentMana:100,property32:16};
  const late=nativeManaRegenerationStep(input,true);assert.equal(late.remainingMs,-3999);assert.equal(late.request.desiredMana,103);
  const dead=nativeManaRegenerationStep({...input,remainingMs:late.remainingMs,controlState:1},true);assert.equal(dead.remainingMs,-3999);assert.equal(dead.request,null);
  const resumed=nativeManaRegenerationStep({...input,remainingMs:dead.remainingMs,actorDeltaMs:66},true);assert.equal(resumed.remainingMs,-2999);assert.equal(resumed.request.desiredMana,103);
  assert.throws(()=>nativeManaRegenerationStep({...input,actorDeltaMs:.066},true));
  assert.throws(()=>nativeManaRegenerationProperty32Prepared({baseRaw:150000,growthRaw:10715,soulLevel:0},true));
});
