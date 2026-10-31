import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(readFileSync('public/reference/native-combat/world-circle-projection.json'));
test('concrete world circle projection retains portable original code and current receipts',()=>{
 for(const r of [proof.generator,proof.nativeSource,...proof.dependencies])if(!isAbsolute(r.path)||optionalReferenceInputAvailable(r.path))assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.pointerFixups['0x4bf1418'],'0x4350094');assert.equal(proof.pointerFixups['0x4a46c70'],'0x2288500');
 assert.equal(proof.emulation.geometryOrMathStubs,0);assert.equal(proof.emulation.targetInvocations,0);
 assert.equal(proof.prepared.surfaceQueryResult,false);assert.equal(proof.prepared.modeW4,1);
});
test('native crossing projection is distinct from destination identity and preserves prepared Y',()=>{
 assert.equal(proof.fixtures.length,12);
 const find=(a,b)=>proof.fixtures.find(f=>JSON.stringify(f.current)===JSON.stringify(a)&&JSON.stringify(f.dest)===JSON.stringify(b));
 assert.deepEqual(find([200,0,0],[0,0,0]).point,[99,888,0]);
 assert.deepEqual(find([-200,0,0],[0,0,0]).point,[-99,888,0]);
 assert.deepEqual(find([200,0,200],[0,0,0]).point,[70,888,70]);
 const height=find([200,50,0],[0,100,0]);assert.deepEqual(height.surface,[[99,76,0]]);assert.deepEqual(height.point,[99,888,0]);
 for(const f of proof.fixtures){assert.equal(f.point[1],888);if(f.success)assert.notDeepEqual(f.point,f.dest);}
});
test('native projection failure preserves the full output and does not imply navigation failure',()=>{
 const failures=proof.fixtures.filter(f=>!f.success);assert.equal(failures.length,5);
 for(const f of failures)assert.deepEqual(f.point,proof.prepared.outputBefore);
 assert.ok(failures.some(f=>f.current[0]===100&&f.dest[0]===0));
 assert.ok(failures.some(f=>f.current[0]===200&&f.dest[0]===200));
 assert.match(proof.limits.join(' '),/Does not select any actual refreshed provider/);
 assert.match(proof.limits.join(' '),/Positive surface samples/);
 assert.match(proof.limits.join(' '),/No JavaScript projection adapter/);
 assert.match(proof.limits.join(' '),/physical position commit/);
});
