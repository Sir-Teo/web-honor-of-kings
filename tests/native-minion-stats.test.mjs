import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
const result=await build({entryPoints:['src/native-minion-stats.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeMinionStats}=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const source=JSON.parse(await readFile('public/reference/native-entities/minion-stat-profile.json','utf8'));

test('all 31 selected minion actors resolve ordinary initial source properties',()=>{
  assert.equal(Object.keys(source.units).length,31);
  for(const [key,unit] of Object.entries(source.units)){
    const stat=nativeMinionStats(key,0),raw=unit.raw;
    const initialHP=raw.dwDynamicPropertyCfg===516?11000:8800;
    assert.equal(stat.maxHp,Math.trunc(raw.iBaseHP*initialHP/10000),key);
    assert.equal(stat.armor,raw.iBaseDEF,key);assert.equal(stat.magicArmor,raw.iBaseRES,key);
    assert.equal(raw.iBaseHPAdd,0,key);
  }
});

test('live minion values use global clock and strict source thresholds',()=>{
  assert.equal(nativeMinionStats('166000:1',60000).maxHp,2046);
  assert.equal(nativeMinionStats('166000:1',60001).maxHp,2119);
  assert.equal(nativeMinionStats('166000:1',60001).attack,101);
  assert.throws(()=>nativeMinionStats('missing',0),/Unresolved/);
  assert.throws(()=>nativeMinionStats('166000:1',NaN),/milliseconds/);
});
