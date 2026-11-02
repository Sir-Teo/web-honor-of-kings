import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-common-cache.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const tick=f=>f.trace.find(t=>t.operation==='default Tick');
const row=(id,plan)=>proof.fixtures.find(f=>f.skillId===id&&f.plan===plan);
test('ordinary common cache policy binds original callback, native defaults and source dependencies',async()=>{
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256,c.name);}
 assert.equal(proof.pointerJoins['0x4b2bc98'],'0x35a6ea8');assert.equal(proof.pointerJoins['0x4b2a2c0'],'0x3589be0');assert.equal(proof.pointerJoins['0x4ac7458'],'0x2c5fd2c');assert.equal(proof.pointerJoins['0x4b2a830'],'0x358f348');assert.equal(proof.fixtures.length,26);
 const defaults=JSON.parse(await readFile('public/reference/native-combat/angela-cache-tick-defaults.json','utf8'));
 assert.equal(defaults.defaults.excuteCommonAtk,false);
});
for(const f of proof.fixtures)test(`original common cache ${f.skillId}: ${f.plan}`,()=>{
 const first=tick(f),common=first.calls.filter(c=>c.kind==='common-replay-endpoint'),ready=first.calls.filter(c=>c.kind==='skill-readiness');
 assert.deepEqual(first.calls.find(c=>c.kind==='cache-use').flags,[0,1,0,0,0]);
 assert.equal(common.length,Number(f.expectedFirstSelection==='common'));assert.equal(ready.length,Number(f.expectedFirstSelection==='skill'));
 if(common.length){assert.equal(common[0].frameKind,132);assert.equal(first.after.commonPayload,null);assert.equal(first.after.commonAC,false);assert.deepEqual(first.after.slots,[]);assert.equal(first.after.noPendingD4,true);}
 if(ready.length){assert.equal(ready[0].slot,2);assert.ok(!first.after.slots.includes(2));assert.equal(first.calls.some(c=>c.kind==='skill-replay'),f.plan!=='unready-skill-then-common');}
 for(const step of f.trace.filter(s=>/^common[12]$/.test(s.operation))){
  assert.deepEqual(step.calls.filter(c=>c.kind==='mask-query').map(c=>c.reason),f.plan==='common-not-ready'?[]:[0]);assert.ok(step.calls.some(c=>c.kind==='common-producer'));
  assert.equal(step.after.commonAC,f.plan!=='closed-common');
  assert.equal(step.after.preserveSkillsFC,false);assert.equal(step.after.forceA5,0);
 }
 assert.equal(first.after.ignoredEC,false);assert.equal(first.after.commonAttackIgnoredUntil,f.plan==='closed-common'&&f.skillId===14210?416:0);
 const second=f.trace.at(-1).calls.filter(c=>c.kind==='common-replay-endpoint');assert.equal(second.length,Number(first.after.commonAC));
});
test('Q ignore flag changes common-versus-skill priority rather than rejecting an otherwise sole common frame',()=>{
 const only=row(14210,'common-only');assert.equal(only.trace.find(t=>t.operation==='common1').after.ignoredEC,true);assert.equal(only.expectedFirstSelection,'common');
 assert.equal(row(14210,'skill-then-common').expectedFirstSelection,'skill');assert.equal(row(14220,'skill-then-common').expectedFirstSelection,'common');
 assert.equal(row(14210,'before-ignore-boundary').expectedFirstSelection,'skill');assert.equal(row(14210,'at-ignore-boundary').expectedFirstSelection,'common');assert.equal(row(14210,'after-ignore-boundary').expectedFirstSelection,'common');
 const sticky=row(14210,'sticky-ignore');assert.equal(sticky.trace.find(t=>t.operation==='common2').after.ignoredEC,true);assert.equal(tick(sticky).after.commonPayload,2);
});
test('later admitted skill input clears common even when the skill list is full; early duplicate rejection preserves it',()=>{
 for(const id of [14210,14220])assert.equal(row(id,'common-then-skill').trace.find(t=>t.operation==='store skill2').after.commonPayload,null);
 const full=row(14210,'full-list-skill-after-common'),step=full.trace.find(t=>t.operation==='full list skill2 attempt');assert.deepEqual(step.after.slots,[2,3]);assert.equal(step.after.commonPayload,null);
 const duplicate=row(14210,'duplicate-skill-after-common');assert.equal(duplicate.trace.find(t=>t.operation==='duplicate skill2 attempt').after.commonPayload,1);assert.equal(tick(duplicate).after.commonAC,true);
});
test('a common controller rejection still clears pending common work, while exact5000 is eligible and5001 expires',()=>{
 for(const id of [14210,14220]){
  assert.equal(row(id,'common-rejected').expectedFirstSelection,'common');assert.equal(tick(row(id,'common-rejected')).after.commonPayload,null);
  assert.equal(row(id,'expiry-exact').expectedFirstSelection,'common');assert.equal(row(id,'expiry-cross').expectedFirstSelection,'empty');assert.equal(tick(row(id,'expiry-cross')).after.commonPayload,null);
 }
});
