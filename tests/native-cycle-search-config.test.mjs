import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/cycle-search-config.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-cycle-search-config.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('all seven actualbase/alternate rows pin independent ID/hash/offset/range bytes',async()=>{
 assert.equal(sha(raw),api.NATIVE_CYCLE_SEARCH_CONFIG_PROOF.sha256);assert.equal(sha(await readFile(p.dependency.path)),p.dependency.sha256);
 assert.equal(p.sourceTable.recordSize,1088);assert.equal(p.rows.length,7);
 for(const r of p.rows){
  const b=Buffer.from(r.rowHex,'hex');assert.equal(sha(b),r.rowSha256);assert.equal(b.readInt32LE(0),r.skillId);
  assert.equal(r.sourceByteOffset,152+r.sourceRowIndex*1088);
  assert.deepEqual(api.NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG[r.skillId],{configuredSearchRangeRaw:b.readInt32LE(0xf4),greaterAttackDistanceRaw:b.readInt32LE(0xf8)});
 }
});
test('every cyclealternate hasitsownverifiedmatchingbase fields; unknownID receivesnofallback',()=>{
 for(const [ids,want]of [[[14200,14201,14202],[6500,8500]],[[16600,16601],[2800,4000]],[[16900,16901],[8250,9450]]])
  for(const id of ids)assert.deepEqual(Object.values(api.NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG[id]),want);
 assert.equal(api.NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG[99999],undefined);
});
test('charged16603 search is independently6000, never inherited frombase2800',async()=>{
 const rawCharge=await readFile('public/reference/native-combat/arthur-charge-search-config.json'),c=JSON.parse(rawCharge),row=Buffer.from(c.row.hex,'hex');
 const chargeBundle=await build({entryPoints:['src/native-arthur-charge-search-config.ts'],bundle:true,write:false,format:'esm',platform:'node'});
 const charge=(await import(`data:text/javascript;base64,${Buffer.from(chargeBundle.outputFiles[0].text).toString('base64')}`)).NATIVE_ARTHUR_CHARGE_SEARCH_CONFIG;
 assert.equal(sha(rawCharge),charge.proof.sha256);assert.equal(sha(row),c.row.sha256);assert.equal(row.readInt32LE(0),16603);
 assert.equal(row.readInt32LE(244),6000);assert.equal(row.readInt32LE(248),7200);assert.equal(charge.configuredSearchRangeRaw,6000);
 assert.equal(sha(await readFile(c.dependency.path)),c.dependency.sha256);
 assert.equal(api.NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG[16603],undefined,'ordinary cycle map remains unchanged');
});
