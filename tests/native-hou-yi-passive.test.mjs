import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-passive.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-passive.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('actual passive rows/programs and property4 handler are pinned without inferring live700',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_PASSIVE_PROOF.sha256);
 for(const [path,d]of Object.entries(p.dependencies))assert.equal(sha(await readFile(path)),d);
 for(const r of p.rows){const b=Buffer.from(r.rowHex,'hex');assert.equal(sha(b),r.rowSha256);assert.equal(b.readInt32LE(0),r.combineId);}
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(p.attackSpeedContribution.accumulator,'flat58');assert.equal(p.attackSpeedContribution.property,18);
 assert.equal(p.rows.find(r=>r.combineId===169920).fields.bAgeImmeStop,1);
});
test('original own-overlay reader and type4 handler produce200/400/600 flat basis, never6percent perlayer',()=>{
 for(const f of p.parameterFixtures.filter(f=>f.readerMode===1))assert.equal(api.nativeHouYiPassiveFlatAttackSpeedRaw(f.ownOverlayLayers),f.resultRaw);
 assert.equal(api.nativeHouYiPassiveFlatAttackSpeedRaw(0),0);
 for(const f of p.handlerFixtures)assert.deepEqual(f.genericArguments,[18,1,0,0,0]);
 assert.throws(()=>api.nativeHouYiPassiveFlatAttackSpeedRaw(4));
});
test('original rule4 admission replaces previous context and caps fresh incoming layers at3',()=>{
 for(const f of p.overlayFixtures){assert.equal(api.nativeHouYiPassiveNextOverlay(f.preparedExistingOverlay),f.events.at(-1).value);assert.equal(f.admitted,true);
  if(f.preparedExistingOverlay>0){assert.equal(f.events[0].operation,'remove');assert.equal(f.events[0].combineId,169920);}
 }
 assert.deepEqual(p.overlayFixtures.map(f=>f.events.at(-1).value),[1,2,3,3]);
});
test('mechanical/auxiliary durations and disabled producer remain distinct',()=>{
 assert.equal(p.duration.rowMs,3000);assert.equal(p.duration.authoredP2E1Ms,1000);
 assert.equal(p.rows.find(r=>r.combineId===169900).fields.iDuration,3000);
 assert.equal(p.rows.find(r=>r.combineId===169901).fields.iDuration,-1);
 assert.ok(p.strengthenedSource.disabledProducerExcluded.includes('enabledfalse'));
 assert.ok(p.remaining.some(s=>s.includes('113')));
});
