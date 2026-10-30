import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public/reference/native-combat/structure-projectile-leave-callbacks.json'));
test('selected native relation event dispatch skips a null view handle without callees',()=>{assert.equal(p.relation.fixture.event,37);assert.equal(p.relation.fixture.calleeStubs,0);assert.equal(p.relation.fixture.returnedBeforeAnyCallee,true);assert.equal(p.relation.fixture.bridgeObject40,0)});
test('cleanup ledger preserves distinct property route, source receipts and qualification',()=>{assert.deepEqual(p.unregister.propertyIds,[4116,4117]);for(const r of p.receipts)assert.equal(sha(Buffer.from(r.bytesHex,'hex')),r.sha256);for(const [n,h]of Object.entries(p.dependencies))assert.equal(sha(readFileSync('public/reference/native-combat/'+n)),h);assert.ok(p.limits.some(x=>x.includes('No allfutureframe')))});
test('poststep retirement stops at exact actor identity guard and supplies no impact receipt',()=>{const r=JSON.parse(readFileSync('public/reference/native-combat/structure-projectile-retirement-observation.json'));assert.equal(r.after.samePointerGeneration,0);assert.equal(r.before.generation,2212);assert.ok(r.limits.some(x=>x.includes('does not prove successful hit')));for(const x of r.receipts)assert.equal(sha(Buffer.from(x.bytesHex,'hex')),x.sha256)});
