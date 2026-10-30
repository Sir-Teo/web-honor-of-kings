import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({entryPoints:['src/native-basic-attack-cooldown.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeBasicSkillCooldownMs:cd,nativeBasicAttackCooldownFixtures:fixtures,nativeBasicAttackCooldownSource:source}=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const proofBytes=await readFile('public/reference/native-combat/basic-attack-cooldown.json');
const proof=JSON.parse(proofBytes);const hash=b=>createHash('sha256').update(b).digest('hex');

test('basic source fixtures retain exact raw cooldowns, property18 inputs and current proof hashes',async()=>{
  assert.deepEqual(Object.values(fixtures).map(r=>[r.skillId,r.baseCooldownMs,r.rawHeroBaseAttackSpeed]),[[14200,1000,500],[16600,1000,0],[16900,950,1000]]);
  assert.equal(source.proofSha256,hash(proofBytes));
  assert.equal(source.clockProofSha256,hash(await readFile('public/reference/native-combat/fixed-clock.json')));
  assert.equal(proof.sourceRelocationBindings['0x4ac6250'],'0x2c488b0');
  assert.equal(proof.sourceRelocationBindings['0x4ac6240'],'0x2c48304');
  assert.deepEqual(Object.values(fixtures).map(r=>r.rawHeroAttackSpeedGrowth),[1500000,1000000,2000000]);
  assert.equal(proof.sourceRelocationBindings['0x4ae9a28'],'0x2fa68b4');
  assert.equal(proof.sourceRelocationBindings['0x4b3c2a0'],'0x37286c4');
  assert.equal(proof.sourceRelocationBindings['0x4ad0730'],'0x2d2b558');
  assert.equal(proof.sourceRelocationBindings['0x4aebaf0'],'0x2fcefb0');
  assert.equal(proof.sourceRelocationBindings['0x4aebaf8'],'0x2fcf014');
  assert.equal(proof.sourceRelocationBindings['0x4aebb00'],'0x2fcf17c');
});

test('native signed integer division preserves the three unmodified raw-input examples at explicit66ms',()=>{
  assert.equal(cd(1000,500,0,66),952);
  assert.equal(cd(1000,0,0,66),1000);
  assert.equal(cd(950,1000,0,66),863);
  assert.equal(cd(1000,-2500,0,66),1333);
});

test('source influence byte and explicit frame quantization remain separate',()=>{
  assert.equal(cd(1000,0,0,33),1089);
  assert.equal(cd(1000,500,0,33),1023);
  assert.equal(cd(950,1000,0,33),957);
  assert.equal(cd(1000,10000,1,33),1000,'byte1 skips the entire attack-speed/frame stage');
  assert.equal(cd(1000,10000,2,66),980,'byte2 means2percent influence, not booleantrue');
  assert.equal(cd(0,0,0,33),33,'zero input is a stage result, not proof of minion cadence');
  assert.equal(cd(2147483647,0,0,66),0,'native mulw wrap precedes negative clamp');
});

test('helper requires an explicit ordinary-domain frame period and does not invent invalid factors',()=>{
  assert.throws(()=>cd(1000,0,0,undefined));
  assert.throws(()=>cd(1000,0,0,0));
  assert.throws(()=>cd(1000,-10000,0,66));
  assert.throws(()=>cd(-1,0,0,66));
  assert.throws(()=>cd(1000,0,256,66));
});
