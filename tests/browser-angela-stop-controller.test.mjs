import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-stop-controller.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('source-base C8 is bound to original stop cleanup, independently of a current runtime override',async()=>{
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.pointerJoins['0x48af8c8'],'0x35a8054');assert.equal(proof.pointerJoins['0x4b2bdd8'],'0x35a8008');assert.equal(proof.pointerJoins['0x4b2a1c0'],'0x3587d44');
 assert.equal(proof.pointerJoins['0x4b2a650'],'0x358d3d8');assert.equal(proof.fixtures.length,8);
});
for(const f of proof.fixtures)test('source stop controller: '+f.name,()=>{
 const i=f.input,clears=i.state50!==1||(i.field48!==3&&i.counter268>=1);
 assert.equal(f.result,1);assert.equal(f.after.currentMove,!clears);assert.equal(f.after.secondaryCommand,!clears);assert.equal(f.after.aiStop,!i.staleAI);
 const messages=f.calls.filter(c=>c.kind==='publication');assert.deepEqual(messages.map(c=>c.type),clears?[0x1a4,0x27]:[]);
 if(clears){assert.equal(messages[0].oldMove,true);assert.ok(messages.every(c=>c.payloadActorValid));}
 const transitions=f.calls.filter(c=>c.kind==='movement-fsm-endpoint');assert.deepEqual(transitions,i.state50===2?[{kind:'movement-fsm-endpoint',state:0,args:[0,0,0]}]:[]);
 assert.equal(f.after.field48,i.state50===28?1:i.field48);
 for(const key of ['cachedMoveTag','usedD5','usedD6','counterA4','skillSlots'])assert.deepEqual(f.after[key],f.before[key],key+' under empty publication observers');
 assert.equal(f.after.cachedMoveTag,11);assert.deepEqual(f.after.skillSlots,[2]);
});
