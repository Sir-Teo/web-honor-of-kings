import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import {build} from 'esbuild';
const built=await build({stdin:{contents:"export*from'./src/browser-angela-movement';export*from'./src/browser-angela-movement-profile';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {BrowserAngelaMovement:Movement,BROWSER_ANGELA_MOVEMENT_SOURCE:source}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
test('prepared movement profile authenticates original own-layer and ordinary additive initializer evidence',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const r of [...source.dependencies,source.generator])assert.equal(sha(readFileSync(r.path)),r.sha256);
 const before=readFileSync('src/browser-angela-movement-profile.ts'),run=spawnSync('python3',[source.generator.path],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.deepEqual(readFileSync('src/browser-angela-movement-profile.ts'),before);
 const p=JSON.parse(readFileSync(source.dependencies[0].path));
 for(const fixture of p.amountFixtures){const c=new Movement('actor@1');for(let i=0;i<fixture.ownBuffOverlay;i++)c.apply(1);assert.equal(c.movementPercentBasisPoints(),fixture.nextPercent64);assert.equal(c.inspect().effect.savedApplied114,fixture.saved114);}
});
test('immediate zero waits for positive Duration entry and receives one full supplied frame',()=>{
 const c=new Movement('actor@1');c.apply(0);assert.equal(c.movementPercentBasisPoints(),0);assert.equal(c.inspect().effect.currentMs,0);c.advance(0);assert.equal(c.inspect().entries,0);
 c.advance(66);assert.equal(c.movementPercentBasisPoints(),200);assert.equal(c.inspect().effect.currentMs,66);c.advance(66);assert.equal(c.inspect().entries,1);
 const fresh=new Movement('actor@1');fresh.apply(66);assert.equal(fresh.inspect().effect.currentMs,66);assert.equal(fresh.movementPercentBasisPoints(),200);
});
test('rule4 replaces at cap, preserves own10 layers and refreshes the whole effect lifetime',()=>{
 const c=new Movement('actor@1');for(let i=0;i<10;i++)c.apply(1);c.advance(2999);assert.equal(c.inspect().effect.currentMs,3000);assert.equal(c.movementPercentBasisPoints(),2000);
 c.apply(66);assert.equal(c.inspect().effect.ownLayers,10);assert.equal(c.inspect().effect.currentMs,66);assert.equal(c.inspect().entries,11);assert.equal(c.inspect().leaves,10);assert.equal(c.movementPercentBasisPoints(),2000);
 c.advance(2934);assert.equal(c.movementPercentBasisPoints(),2000);c.advance(1);assert.equal(c.movementPercentBasisPoints(),0);assert.equal(c.inspect().leaves,11);
 c.apply(1);assert.equal(c.inspect().effect.ownLayers,1);
});
test('unentered eligible replacements increment own layers without removing an unapplied contribution',()=>{
 const c=new Movement('actor@1');c.apply(0);c.apply(0);assert.equal(c.inspect().effect.ownLayers,2);assert.equal(c.inspect().leaves,0);c.advance(1);assert.equal(c.movementPercentBasisPoints(),400);c.stop();c.stop();assert.equal(c.inspect().leaves,1);
});
test('fresh whole skip enters and leaves once, whereas exact3000 stays active',()=>{
 const exact=new Movement('actor@1');exact.apply(3000);assert.equal(exact.movementPercentBasisPoints(),200);exact.advance(0);assert.equal(exact.inspect().leaves,0);exact.advance(1);assert.equal(exact.inspect().leaves,1);
 const skip=new Movement('actor@1');skip.apply(3001);assert.equal(skip.movementPercentBasisPoints(),0);assert.equal(skip.inspect().entries,1);assert.equal(skip.inspect().leaves,1);assert.equal(skip.inspect().effect,null);
});
test('ambiguous owner or unbounded Action deltas are rejected before changing state',()=>{
 assert.throws(()=>new Movement(''),RangeError);const c=new Movement('actor@1');c.apply(1);const before=c.inspect();
 for(const ms of [-1,.5,NaN,Infinity,2147480648]){assert.throws(()=>c.advance(ms),RangeError);assert.throws(()=>c.apply(ms),RangeError);assert.deepEqual(c.inspect(),before);}
});
