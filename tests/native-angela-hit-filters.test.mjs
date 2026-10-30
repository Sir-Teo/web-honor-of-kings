import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=await readFile('public/reference/native-combat/angela-s1-hit-filters.json','utf8'),p=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
const b=await build({entryPoints:['src/native-angela-hit-filter-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});const{NATIVE_ANGELA_HIT_FILTER_PROFILE:profile}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const instructions=name=>p.code.find(c=>c.name===name).assembly;
test('all ten selected S1 Duration tracks exclude normal organs with explicit flag and proved omitted defaults',async()=>{
 assert.equal(hash(raw),profile.proofSha256);assert.equal(profile.excludeNormalOrgans,true);assert.equal(profile.normalOrganActorType,2);
 assert.equal(hash(await readFile('public'+p.source.url)),p.source.sha256);assert.equal(p.source.tracks.length,10);assert.equal(new Set(p.source.tracks.map(t=>t.childKey)).size,5);
 for(const t of p.source.tracks){assert.equal(t.bFileterOrgan,true);assert.equal(t.properties.bFileterOrgan,true);assert.equal(t.properties.TargetSkillCombine_1,142100);assert.equal(t.organFlagPropertyIndex,28);assert.equal(t.omittedOrganMaskPropertyIndex,29);assert.equal(t.omittedEnemyOrganExceptionPropertyIndex,30);}
 assert.equal(p.normalOrganExclusion.mask.value,-1);assert.equal(p.normalOrganExclusion.enemyOrganException.value,false);
 const q=Buffer.from(p.captures['template-default-q3'].bytesHex,'hex');assert.deepEqual([0,4,8,12].map(i=>q.readInt32LE(i)),[0,0,-1,5]);
 const ctor=instructions('template default loads and clear interval');for(const line of['3512b34: movi v0.2d, #0000000000000000','3512b70: ldr q3, [x10, #0x970]','3512be8: stp q2, q3, [x19, #0x140]','3512c94: add x9, x19, #0x254','3512ca8: str q0, [x9]'])assert.ok(ctor.includes(line),line);
});
test('initialized category switch and actual bool consumers prove true is rejection before hit application',()=>{
 for(const c of Object.values(p.captures)){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(hash(bytes),c.receipt.sha256);assert.equal(bytes.length,c.receipt.length);assert.equal(c.receipt.pid,3236);}
 for(const c of[...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.bytesSha256);
 assert.equal(p.metadata.constants.find(x=>x.name==='ACTOR_TYPE_ORGAN').value,2);
 assert.deepEqual(p.slots,{'0x4ae5048':'0x2f4b534','0x4ae5068':'0x2f4b7a0','0x4ae5078':'0x2f4c2c0'});
 const table=Buffer.from(p.captures['actor-kind-jump-table'].bytesHex,'hex');assert.equal(0x2f4c300+table.readUInt16LE(4)*4,0x2f4c338);
 assert.ok(instructions('actor-category dispatch and hero/monster/organ cases').includes('2f4c3f4: add x0, x0, #0x262'));
 assert.ok(instructions('organ mask negative bypass').includes('2f4c60c: tbnz w8, #0x1f, #0x2f4c6b4'));
 assert.ok(instructions('category bool consumer skip').includes('2f4bb30: tbz w0, #0, #0x2f4bb4c'));
 assert.ok(instructions('filter cascade true propagation').includes('2f4b554: tbnz w0, #0, #0x2f4b608'));
 assert.ok(instructions('hit dispatcher rejects filter true').includes('2f499e4: tbnz w0, #0, #0x2f49cf4'));
 assert.ok(instructions('rejected hit dispatcher returns zero').includes('2f49cf4: mov w19, wzr'));
});
test('collision limit is per-component target-ID accepted-dispatch accounting, with explicit remaining gaps',()=>{
 const check=instructions('per-target collide-limit dictionary consumer');for(const line of['2f4cef0: add x0, x19, #0x1d0','2f4cf00: add x1, x8, #0x34','2f4cf88: cmp w20, w8','2f4cf8c: b.ge #0x2f4ce70'])assert.ok(check.includes(line));
 const count=instructions('accepted-hit per-target counter update');assert.ok(count.includes('2f5187c: add w10, w10, #1'));assert.ok(count.includes('2f51908: mov w11, #1'));
 assert.ok(p.runtimeCode[0].assembly.includes('2c3560c: str wzr, [x0, #0x1c]'));
 assert.ok(p.limits.some(s=>s.includes('full trigger/collision dedupe interaction')));assert.ok(p.limits.some(s=>s.includes('not necessarily a positive HP change')));
});
