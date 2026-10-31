import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {optionalReferenceInputAvailable as existsSync} from './helpers/optional-reference-input.mjs';
import {createHash} from 'node:crypto';
const p=JSON.parse(readFileSync('public/reference/native-combat/flash-projection.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('Flash teleport consumer receipts retain distinct optimized resolver and direct physical commit',()=>{
 assert.equal(sha(readFileSync(p.generator.path)),p.generator.sha256);
 if(existsSync(p.source.path))assert.equal(sha(readFileSync(p.source.path)),p.source.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.deepEqual(p.schemaFields,{teleport:'0x150',keepY:'0x152',IgnoreCollision:'0x153',bUseFlushMoveOptimization:'0x16a'});
 assert.equal(p.pointerFixups['0x4b4ae98'],'0x380fbb0');
 assert.equal(p.pointerFixups['0x4a54cd0'],'0x2388cfc');
 assert.equal(p.pointerFixups['0x4a54ba0'],'0x238096c');
 assert.equal(p.pointerFixups['0x4bddf18'],'0x41017d0');
 assert.equal(p.pointerFixups['0x4a54c40'],'0x23854ec');
 const worker=p.code.find(c=>c.rva==='0x380fbb0').instructions;
 assert.ok(worker.includes('38102ec: str w8, [sp, #0x3c]'));
 assert.ok(worker.includes('38104d4: ldr x8, [x8, #0x138]'));
});
test('original teleport return seam applies keepY after explicit geometry providers and forwards direct virtual138 request',()=>{
 assert.equal(p.fixtures.length,2);
 for(const f of p.fixtures){
  assert.deepEqual(f.current,[100,70,200]);assert.deepEqual(f.resolverOutput,[4100,900,200]);assert.deepEqual(f.postprocessorOutput,[3990,850,180]);
  const expected=[3990,f.keepY?70:850,180];assert.deepEqual(f.finalCandidate,expected);
  assert.deepEqual(f.calls.map(c=>c.provider),['optimized resolver stub','postprocessor stub','physical virtual138 recorder']);
  const [resolve,post,commit]=f.calls;
  assert.equal(resolve.owner,true);assert.deepEqual(resolve.displacement,[4000,0,0]);assert.deepEqual(resolve.current,f.current);
  assert.equal(resolve.optimization,1);assert.equal(resolve.searchRadius,777);assert.equal(resolve.arg6,0);
  assert.deepEqual(post.input,f.resolverOutput);assert.deepEqual(post.current,f.current);assert.equal(post.ignoreAreaLimit,0);
  assert.deepEqual(commit.candidate,expected);assert.equal(commit.arg2,0);
 }
 assert.equal(p.fixtureBoundary.targetInvocations,0);assert.equal(p.fixtureBoundary.originalInstructions,true);
 assert.equal(p.fixtureBoundary.entireTeleportWorkerExecuted,false);assert.equal(p.fixtureBoundary.physicalStorageExecuted,false);assert.equal(p.fixtureBoundary.navGeometryExecuted,false);
 assert.deepEqual(p.fixtureBoundary.executedSegments,[['0x3810078','0x38102f0'],['0x381048c','0x38104dc']]);
 assert.match(p.fixtureBoundary.bridge,/skipped intervening/);
 assert.match(p.limits.join(' '),/keepY changes candidate after postprocessing/);
});
