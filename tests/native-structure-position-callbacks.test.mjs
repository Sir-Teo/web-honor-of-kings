import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file='public/reference/native-combat/structure-projectile-position-callbacks.json';
const p=JSON.parse(readFileSync(file));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('position callback observation preserves original phase admission and bracketed bytes',()=>{
 const dep=readFileSync('public/reference/native-combat/structure-projectile-shape-observation.json');
 assert.equal(sha(dep),p.dependency['structure-projectile-shape-observation.json']);
 assert.equal(JSON.parse(dep).observation.child.actionCurrent148Ms,462);
 assert.equal(p.stableUsedBytes,true);
 for(const r of p.receipts){assert.equal(sha(Buffer.from(r.bytesHex,'hex')),r.sha256);assert.equal(Buffer.from(r.bytesHex,'hex').length,r.length)}
 assert.ok(p.remainingObligations.some(x=>x.includes('impact-time')));
});
test('actual dispatcher host fixtures reject foreign actor and changed generation without callees',()=>{
 assert.equal(p.hostEmulation.calleeStubs,0);
 assert.equal(p.hostEmulation.fixtures.length,2);
 for(const f of p.hostEmulation.fixtures){assert.equal(f.returnedWithoutAnyCallee,true);assert.equal(f.listenerMaskAfter,1)}
 assert.equal(p.hostEmulation.fixtures[0].eventActor,p.projectile.pointer);
 assert.equal(p.hostEmulation.fixtures[1].eventActor,p.hostEmulation.fixtures[1].listenerActor);
 assert.notEqual(p.hostEmulation.fixtures[1].generation,p.hostEmulation.fixtures[1].listenerGeneration);
});
