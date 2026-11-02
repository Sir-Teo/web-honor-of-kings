import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile}from'node:fs/promises';
import {createHash}from'node:crypto';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-move-cache.json','utf8'));
test('movement cache fixtures bind source generators, native bodies and the named Tick route',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256,f.path);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256,c.name);}
 assert.equal(Buffer.from(proof.eventClassBinding.nameBytesHex,'hex').toString(),'AGE::SkillUseCacheTick');assert.equal(proof.eventClassBinding.templateConstructorDefaultsEstablished,false);
 assert.equal(proof.pointerJoins['0x46e3388'],'0x2a6c89c');assert.equal(proof.pointerJoins['0x46e3420'],'0x2a6caac');assert.equal(proof.pointerJoins['0x4aaec58'],'0x2a6c8a8');
 assert.equal(proof.pointerJoins['0x4ac7528'],'0x2c61b04');
 assert.deepEqual(proof.schemaSource.selected.properties.map(p=>[p.name,p.nativeFieldOffset]),[['targetId',0x48],['useSkillFlag',0x4c],['excuteRotation',0x50],['excuteMoveCmd',0x51],['excuteCommonAtk',0x52],['onlyExecImmediateSkill',0x53],['useChargingCache',0x54]]);
});
test('ordinary movement windows retain their exact source timing and selected flags',()=>{
 assert.equal(proof.roots.length,2);
 for(const {skillId,moveTrack:t}of proof.roots){assert.equal(t.index,4);assert.equal(t.eventClass,'AGE::SkillInputCacheDuration');assert.equal(t.enabled,true);assert.equal(t.events[0].startMs,skillId===14210?250:200);assert.equal(t.events[0].durationMs,100);assert.deepEqual(t.events[0].properties.map(p=>[p.name,p.value]),[['targetId',0],['cacheMove',true]]);}
});
for(const [i,f]of proof.fixtures.entries())test(`original movement cache trace ${i+1}: root${f.skillId}`,()=>{
 const flags=f.preparedFlags,at=name=>f.trace.find(t=>t.operation===name);
 const before=at('before movement Duration');assert.equal(before.result,1);assert.equal(before.after.counter,0);assert.equal(before.after.frameTag,null);assert.ok(before.calls.some(c=>c.kind==='native-move-store'&&c.counter===0));
 assert.equal(at('movement Duration enter').after.counter,1);assert.equal(at('first stored move').after.frameTag,2);assert.equal(at('replacement stored move').after.frameTag,3);
 const left=at('movement Duration leave');assert.equal(left.after.counter,0);assert.equal(left.after.frameTag,3);
 const closed=at('closed storage ignores new frame');assert.equal(closed.result,1);assert.equal(closed.after.frameTag,3);
 const used=at('prepared cache Tick'),calls=used.calls;assert.equal(used.after.frameTag,3);assert.equal(used.after.usedD5,true);assert.equal(used.after.usedD6,false);assert.deepEqual(calls[0],{kind:'native-cache-use',flags:[0,Number(flags.move),Number(flags.rotate),0,0]});
 const moves=calls.filter(c=>c.kind==='movement-state-endpoint'),rotations=calls.filter(c=>c.kind==='rotation-endpoint');
 assert.equal(moves.length,Number(flags.move&&flags.abortAllowed&&!flags.queuedSkill));assert.equal(rotations.length,Number(flags.rotate));
 if(moves.length)assert.deepEqual(moves[0].args,[2,0,0,0]);
 if(rotations.length){assert.deepEqual(rotations[0].vector,[1000,0,0]);assert.deepEqual(rotations[0].flags,[1,0]);assert.equal(calls.find(c=>c.kind==='direction-provider-endpoint').angle,103);}
 if(flags.queuedSkill){assert.deepEqual(used.after.skillSlots,[]);assert.equal(calls.filter(c=>c.kind==='native-slot-readiness').length,1);assert.equal(calls.filter(c=>c.kind==='skill-replay').length,Number(flags.slotReady));assert.equal(moves.length,0,'main skill attempt suppresses move even when unready or controller rejects');assert.ok(calls.findIndex(c=>c.kind==='native-slot-readiness')<calls.findIndex(c=>c.kind==='rotation-endpoint'));}
 const repeated=at('same retained frame is not used twice');assert.equal(repeated.after.frameTag,3);assert.equal(repeated.after.usedD5,true);assert.equal(repeated.calls.some(c=>['direction-provider-endpoint','rotation-endpoint','movement-state-endpoint'].includes(c.kind)),false);
 const fresh=at('new frame resets used markers');assert.equal(fresh.after.frameTag,5);assert.equal(fresh.after.usedD5,false);assert.equal(fresh.after.usedD6,false);
 const next=at('new frame has one new visit');assert.equal(next.after.frameTag,5);assert.equal(next.after.usedD5,true);assert.equal(next.calls.filter(c=>c.kind==='movement-state-endpoint').length,Number(flags.move));
});
