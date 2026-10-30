import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{BrowserArthurS1Self}from'./src/browser-arthur-s1-self';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {BrowserArthurS1Self}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-external-self-root\n').toString('base64'));
function chargedSelf(){const self=new BrowserArthurS1Self();self.acceptSkill();self.advance(1);return self;}

test('externally driven A4 never gets a second internal unit-rate clock',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();
  self.advance(250);assert.equal(self.presentation().movementActionMs,251);assert.equal(self.presentation().indicatorPresent,true);assert.equal(self.movementPercentBasisPoints(),3000);
  const at250=self.sampleChargedRoot(token,250,250);assert.deepEqual(at250,{status:'sampled',consumed:{indicator:true,movement:false},complete:false});
  assert.equal(self.presentation().indicatorPresent,false);assert.equal(self.movementPercentBasisPoints(),3000);
  assert.equal(self.sampleChargedRoot(token,251,1).complete,true);assert.equal(self.movementPercentBasisPoints(),0);assert.equal(self.movementLeaves,1);
});

test('external AS-scaled age does not advance the independent self-effect age',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();self.advance(33);
  self.sampleChargedRoot(token,66,33);assert.equal(self.presentation().movementActionMs,34,'full frame is not applied to effect clock a second time');
  self.advance(93);assert.equal(self.presentation().movementActionMs,127);
  self.sampleChargedRoot(token,252,93);assert.equal(self.movementPercentBasisPoints(),0,'absolute AS-scaled root age crosses250 independently of127ms effect age');
});

test('positive root age with zero immediate full-frame child keeps both eligible removals retryable',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();
  assert.deepEqual(self.sampleChargedRoot(token,251,0),{status:'sampled',consumed:{indicator:false,movement:false},complete:false});
  assert.equal(self.presentation().indicatorPresent,true);assert.equal(self.movementPercentBasisPoints(),3000);
  assert.deepEqual(self.sampleChargedRoot(token,251,1),{status:'sampled',consumed:{indicator:true,movement:true},complete:true});
  assert.equal(self.presentation().indicatorPresent,false);assert.equal(self.movementPercentBasisPoints(),0);
  self.sampleChargedRoot(token,251,1);assert.equal(self.indicatorLeaves,1);assert.equal(self.movementLeaves,1);
});

test('zero root age still waits even with a positive full frame; exact250 cannot consume movement removal',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();
  assert.deepEqual(self.sampleChargedRoot(token,0,66).consumed,{indicator:false,movement:false});assert.equal(self.presentation().indicatorPresent,true);
  self.sampleChargedRoot(token,1,0);assert.equal(self.presentation().indicatorPresent,true);
  self.sampleChargedRoot(token,1,66);assert.equal(self.presentation().indicatorPresent,false);
  assert.equal(self.sampleChargedRoot(token,250,66).consumed.movement,false);assert.equal(self.movementPercentBasisPoints(),3000);
  assert.equal(self.sampleChargedRoot(token,251,0).consumed.movement,false);assert.equal(self.movementPercentBasisPoints(),3000);
  assert.equal(self.sampleChargedRoot(token,251,66).consumed.movement,true);assert.equal(self.movementPercentBasisPoints(),0);
});

test('each root token has independent consumed flags and an interrupted old root cannot alter a fresh accepted root',()=>{
  const self=chargedSelf(),old=self.acceptChargedRoot();self.sampleChargedRoot(old,100,1);assert.equal(self.presentation().indicatorPresent,false);
  assert.equal(self.cancelChargedRoot(old),true);self.acceptSkill();self.advance(1);const fresh=self.acceptChargedRoot();assert.notEqual(old,fresh);assert.notEqual(old.id,fresh.id);
  assert.deepEqual(self.sampleChargedRoot(old,1200,66),{status:'inactive',complete:false});assert.equal(self.presentation().indicatorPresent,true);assert.equal(self.movementPercentBasisPoints(),3000);
  assert.deepEqual(self.sampleChargedRoot(fresh,0,0).consumed,{indicator:false,movement:false});self.sampleChargedRoot(fresh,250,1);
  assert.equal(self.presentation().indicatorPresent,false);assert.equal(self.movementPercentBasisPoints(),3000);self.sampleChargedRoot(fresh,251,1);assert.equal(self.movementPercentBasisPoints(),0);
});

test('cancel and release only invalidate root ownership; no unexecuted removal or reverse buff is invented',()=>{
  const self=chargedSelf(),unstarted=self.acceptChargedRoot();assert.equal(self.cancelChargedRoot(unstarted),true);assert.equal(self.presentation().indicatorPresent,true);assert.equal(self.movementPercentBasisPoints(),3000);
  const partial=self.acceptChargedRoot();self.sampleChargedRoot(partial,1,1);assert.equal(self.presentation().indicatorPresent,false);assert.equal(self.releaseChargedRoot(partial),true);assert.equal(self.movementPercentBasisPoints(),3000);
  assert.equal(self.releaseChargedRoot(partial),false);assert.equal(self.cancelChargedRoot(unstarted),false);
  self.advance(3000);assert.equal(self.movementPercentBasisPoints(),0);assert.equal(self.indicatorLeaves,1);assert.equal(self.movementLeaves,1);
});

test('completed token remains owner-releasable until actual root cleanup',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();self.sampleChargedRoot(token,251,1);
  assert.equal(self.presentation().externalChargedRoots,1);assert.equal(self.presentation().pendingRoots,0);
  self.sampleChargedRoot(token,1200,66);assert.equal(self.presentation().externalChargedRoots,1);assert.equal(self.releaseChargedRoot(token),true);assert.equal(self.presentation().externalChargedRoots,0);
});

test('reset invalidates every token so stale callbacks cannot remove newly installed self effects',()=>{
  const self=chargedSelf(),a=self.acceptChargedRoot(),b=self.acceptChargedRoot();self.reset();assert.equal(self.presentation().externalChargedRoots,0);
  self.acceptSkill();self.advance(1);assert.deepEqual(self.sampleChargedRoot(a,251,1),{status:'inactive',complete:false});assert.deepEqual(self.sampleChargedRoot(b,1200,66),{status:'inactive',complete:false});
  assert.equal(self.movementPercentBasisPoints(),3000);assert.equal(self.presentation().indicatorPresent,true);
  const fresh=self.acceptChargedRoot();assert.ok(fresh.id>b.id);assert.equal(self.sampleChargedRoot(fresh,0,0).status,'sampled');
});

test('foreign tokens cannot drive a different self context',()=>{
  const first=chargedSelf(),second=chargedSelf(),token=first.acceptChargedRoot();
  assert.deepEqual(second.sampleChargedRoot(token,251,66),{status:'inactive',complete:false});assert.equal(second.movementPercentBasisPoints(),3000);assert.equal(second.presentation().indicatorPresent,true);
});

test('external age is monotonic/clamped and invalid samples do not consume pending movement',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();self.sampleChargedRoot(token,250,1);
  for(const [ms,dt]of [[249,1],[-1,1],[1201,1],[250.5,1],[NaN,1],[250,-1],[250,.5],[250,NaN],[250,2147483648]])assert.throws(()=>self.sampleChargedRoot(token,ms,dt),RangeError);
  assert.equal(self.movementPercentBasisPoints(),3000);assert.equal(self.movementLeaves,0);
  assert.equal(self.sampleChargedRoot(token,250,1).consumed.movement,false);self.sampleChargedRoot(token,251,1);assert.equal(self.movementLeaves,1);
});

test('natural self expiry remains independent when an external root is never sampled',()=>{
  const self=chargedSelf(),token=self.acceptChargedRoot();self.advance(2999);assert.equal(self.movementPercentBasisPoints(),3000);
  self.advance(1);assert.equal(self.movementPercentBasisPoints(),0);assert.equal(self.movementLeaves,1);assert.equal(self.indicatorLeaves,1);
  self.sampleChargedRoot(token,251,66);assert.equal(self.movementLeaves,1);assert.equal(self.indicatorLeaves,1);
});

test('legacy acceptChargedAttack keeps its existing internally advanced unit-rate behavior',()=>{
  const self=chargedSelf();self.acceptChargedAttack();self.advance(250);assert.equal(self.presentation().indicatorPresent,false);assert.equal(self.movementPercentBasisPoints(),3000);
  self.advance(1);assert.equal(self.movementPercentBasisPoints(),0);assert.equal(self.presentation().externalChargedRoots,0);
});
