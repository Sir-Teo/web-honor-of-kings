import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-strengthened-selection.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const b=await build({entryPoints:['src/native-hou-yi-strengthened-selection.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
test('original source mask query and pair selection fixtures match guarded helper',()=>{
 for(const f of p.fixtures){
  const strengthened=f.alternatePresent&&api.nativeHouYiStrengthenedBulletPrepared(f.storedFunction113Masks,f.requestedSlot);
  assert.deepEqual(f.selectedPair,strengthened?[333,444]:[111,222]);
 }
 assert.equal(api.nativeHouYiOrdinaryBulletActionPrepared([1]).split('/').at(-1),'a1b10');
 assert.equal(api.nativeHouYiOrdinaryBulletActionPrepared([]).split('/').at(-1),'a1b1');
 assert.equal(api.nativeHouYiStrengthenedBulletPrepared([-1],31),false,'native B.GT signed mask test does not accept bit31');
 assert.throws(()=>api.nativeHouYiStrengthenedBulletPrepared([1.5],0));
 assert.throws(()=>api.nativeHouYiStrengthenedBulletPrepared([1],32));
});
test('source dependency and byte pins stay independent of historical passive gaps',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_STRENGTHENED_SELECTION_PROOF.sha256);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(p.captures['strengthen-query-1558'].targetRva,'0x3d80bcc');
 for(const s of p.ordinaryConfiguredSteps){assert.equal(s.releaseOrHitWindows[0].properties.bStrengthenBullet,true);assert.ok(s.releaseOrHitWindows[0].properties.StrengthenActionName.endsWith('/a1b10'));}
 assert.ok(p.selection.specialActionDistinct.includes('No SkillUseContextea write'));
});
