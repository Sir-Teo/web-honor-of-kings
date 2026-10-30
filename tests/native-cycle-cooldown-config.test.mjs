import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/cycle-cooldown-config.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-cycle-cooldown-config.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('all eight actual rows pin source CD/AS flag/kind/growth without base fallback',async()=>{
 assert.equal(sha(raw),api.NATIVE_CYCLE_COOLDOWN_CONFIG_PROOF.sha256);for(const [path,d]of Object.entries(p.dependencies))assert.equal(sha(await readFile(path)),d);
 assert.equal(p.rows.length,8);assert.deepEqual(p.registeredOffsets,{iCoolDown:192,iCoolDownGrowthWithLevel:336,iCoolDownGrowth:340,bAtkSpeedNoInfluenceCD:345});
 for(const r of p.rows){const b=Buffer.from(r.hex,'hex');assert.equal(sha(b),r.sha256);assert.equal(b.readInt32LE(0),r.skillId);
  assert.deepEqual(api.NATIVE_CYCLE_BASIC_ATTACK_COOLDOWN_CONFIG[r.skillId],{baseCooldownMs:b.readInt32LE(192),coolDownGrowthWithLevelRaw:b.readInt32LE(336),coolDownGrowthRaw:b.readInt32LE(340),bAtkSpeedNoInfluenceCD:b.readUInt8(345),rawSkillConfigKindByte60:b.readUInt8(96)});
 }
});
test('alternate and charge configs retain full AS influence and zero authored CD growth',()=>{
 for(const id of [14200,14201,14202,16600,16601,16603,16900,16901]){
  const v=api.NATIVE_CYCLE_BASIC_ATTACK_COOLDOWN_CONFIG[id];assert.equal(v.baseCooldownMs,[16900,16901].includes(id)?950:1000);
  assert.deepEqual([v.coolDownGrowthWithLevelRaw,v.coolDownGrowthRaw,v.bAtkSpeedNoInfluenceCD,v.rawSkillConfigKindByte60],[0,0,0,0]);
 }
 assert.equal(api.NATIVE_CYCLE_BASIC_ATTACK_COOLDOWN_CONFIG[99999],undefined);
});
