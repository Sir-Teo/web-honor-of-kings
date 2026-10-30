import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{createBrowserArthurChargedRoot,advanceBrowserArthurChargedRoot}from'./src/browser-arthur-charged-root';export{createNativeHeroRig}from'./src/native-hero';export{NativeHeroAnimator}from'./src/native-animation';export{MeshBasicMaterial}from'three';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-charged-root\n').toString('base64'));
function fixture(kind='hero',offset=5000){
 const g=new m.Game('arthur'),p=g.player;g.units=[p];p.pos=m.sourceToSimulation({x:-20,z:-20});p.nativeElevation=0;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const raw=g.movementRawPosition(p.pos),point=(x,z=0)=>m.sourceToSimulation({x:(raw.x+x)/1000,z:(raw.z+z)/1000});
 const t=g.createUnit(kind,'red',point(offset),{...(kind==='hero'?{heroId:'angela'}:{nativeUnitKey:'166000:1'}),hp:50000,maxHp:50000,armor:0,magicArmor:0});
 assert.equal(g.castSkill(0),true);const self=g.arthurSelf.get(p);self.advance(1);return{g,p,t,self};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);

test('charged root waits at0, enters animation once onpositive, and retains its own1200ms endpoint',()=>{
 const r=m.createBrowserArthurChargedRoot(2,0);assert.deepEqual(m.advanceBrowserArthurChargedRoot(r,0),{firstPositive:false,animationRequested:false,movementForbidden:false});
 assert.equal(m.advanceBrowserArthurChargedRoot(r,1).animationRequested,true);assert.equal(m.advanceBrowserArthurChargedRoot(r,999).animationRequested,false);
 m.advanceBrowserArthurChargedRoot(r,200);assert.equal(r.rootMs,1200);assert.equal(r.ended,false);m.advanceBrowserArthurChargedRoot(r,0);assert.equal(r.ended,false);
 m.advanceBrowserArthurChargedRoot(r,1);assert.equal(r.rootMs,1200);assert.equal(r.ended,true);assert.equal(m.advanceBrowserArthurChargedRoot(r,1).animationRequested,false);
});

test('root AS integer step discards fractional milliseconds each pass and does not use CD or global carry',()=>{
 const r=m.createBrowserArthurChargedRoot(2,5000);for(let i=0;i<100;i++)m.advanceBrowserArthurChargedRoot(r,1);assert.equal(r.rootMs,100);
 const s=m.createBrowserArthurChargedRoot(2,5000);m.advanceBrowserArthurChargedRoot(s,100);assert.equal(s.rootMs,150);
 assert.deepEqual(r.rate,{numerator:15000n,denominator:10000n});assert.equal(r.animation.speed,Math.fround(1.5));
});

test('adjoining root movement tracks remain active at330 and500, then release strictly after500',()=>{
 const r=m.createBrowserArthurChargedRoot(2,10000);assert.equal(m.advanceBrowserArthurChargedRoot(r,165).movementForbidden,true);assert.equal(r.rootMs,330);
 assert.equal(m.advanceBrowserArthurChargedRoot(r,85).movementForbidden,true);assert.equal(r.rootMs,500);assert.equal(m.advanceBrowserArthurChargedRoot(r,1).movementForbidden,false);assert.equal(r.rootMs,502);
});

test('Game accepted charged root has no zero-time teleport, animation or physical request',()=>{
 const q=fixture(),pos={...q.p.pos},sequence=q.p.animationSequence;q.g.basicAttack(q.p,q.t);assert.equal(q.p.animationSequence,sequence);assert.deepEqual(q.p.pos,pos);assert.equal(q.p.basicAnimation,undefined);
 frame(q.g,0);assert.deepEqual(q.p.pos,pos);assert.equal(q.t.hp,50000);assert.equal(q.self.presentation().indicatorPresent,true);assert.equal(q.g.renderState().arthurCharged.admitted,0);
 frame(q.g,1);assert.notDeepEqual(q.p.pos,pos);assert.equal(q.p.animationName,'Spell1');assert.equal(q.p.animationSequence,sequence+1);assert.equal(q.p.basicAnimation.skillId,16603);assert.equal(q.self.presentation().indicatorPresent,false);assert.equal(q.g.renderState().arthurCharged.rootAnimationRequests,1);
 frame(q.g,1);assert.equal(q.p.animationSequence,sequence+1);assert.equal(q.g.renderState().arthurCharged.rootAnimationRequests,1);
});

test('Game root snapshots effective AS and later equipment changes only future roots',()=>{
 const q=fixture();q.p.itemAttackSpeedRaw=5000;q.g.basicAttack(q.p,q.t);const old=q.g.arthurChargedRoots[0].root;
 q.p.itemAttackSpeedRaw=20000;frame(q.g,100);assert.equal(old.rootMs,150);assert.equal(q.p.basicAnimation.speed,Math.fround(1.5));
 q.p.cooldowns[0]=0;q.g.castSkill(0);q.g.basicAttack(q.p,q.t);const fresh=q.g.arthurChargedRoots[1].root;frame(q.g,1);assert.equal(old.rootMs,151);assert.equal(fresh.rootMs,3);assert.equal(q.p.basicAnimation.speed,3);
});

test('self removal consumes the actual AS-scaled root age while effect expiry remains unit-rate',()=>{
 const q=fixture('minion');q.p.itemAttackSpeedRaw=5000;q.g.basicAttack(q.p,q.t);q.self.advance(166);const effectAge=q.self.presentation().movementActionMs;
 frame(q.g,166);assert.equal(q.g.renderState().arthurCharged.playerRootMs,249);assert.equal(q.self.presentation().movementActionMs,effectAge);assert.equal(q.self.movementPercentBasisPoints(),3000);assert.equal(q.self.presentation().indicatorPresent,false);
 frame(q.g,1);assert.equal(q.g.renderState().arthurCharged.playerRootMs,250);assert.equal(q.self.movementPercentBasisPoints(),3000);frame(q.g,1);assert.equal(q.g.renderState().arthurCharged.playerRootMs,251);assert.equal(q.self.movementPercentBasisPoints(),0);
});

test('Game walking restriction is separate from self speed and releases after its500 root endpoint',()=>{
 const q=fixture('minion');q.g.basicAttack(q.p,q.t);const boosted=q.g.moveSpeed(q.p);assert.ok(boosted>0);frame(q.g,1);assert.equal(q.g.moveSpeed(q.p),0);
 frame(q.g,329);assert.equal(q.g.renderState().arthurCharged.playerRootMs,330);assert.equal(q.g.moveSpeed(q.p),0);frame(q.g,170);assert.equal(q.g.moveSpeed(q.p),0);
 frame(q.g,1);assert.equal(q.self.movementPercentBasisPoints(),0);assert.equal(q.g.moveSpeed(q.p),q.p.speed);
});

test('victim death after entry cannot cancel unconditional movement-buff removal; root token releases at own end',()=>{
 const q=fixture();q.g.basicAttack(q.p,q.t);frame(q.g,1);q.g.killUnit(q.p,q.t);frame(q.g,250);assert.equal(q.self.movementPercentBasisPoints(),0);
 assert.equal(q.self.presentation().externalChargedRoots,1);frame(q.g,949);assert.equal(q.g.renderState().arthurCharged.playerRootMs,1200);assert.equal(q.self.presentation().externalChargedRoots,1);
 frame(q.g,1);assert.equal(q.g.renderState().arthurCharged.pendingRoots,0);assert.equal(q.self.presentation().externalChargedRoots,0);assert.equal(q.g.renderState().arthurCharged.completedRoots,1);
});

test('chosen pre-entry cancellation preserves no invented null-target move or unexecuted buff removal',()=>{
 for(const who of ['source','target']){const q=fixture();q.g.basicAttack(q.p,q.t);q.g.killUnit(who==='source'?q.t:q.p,who==='source'?q.p:q.t);frame(q.g,1);
  assert.equal(q.g.renderState().arthurCharged.pendingRoots,0);assert.equal(q.g.renderState().arthurCharged.rootAnimationRequests,0);assert.equal(q.self.movementPercentBasisPoints(),3000);assert.equal(q.self.presentation().externalChargedRoots,0);
 }
});

test('pause freezes charged root and independent self clocks; respawn invalidates old root ownership',()=>{
 const q=fixture();q.g.basicAttack(q.p,q.t);frame(q.g,1);const age=q.g.renderState().arthurCharged.playerRootMs,own=q.self.presentation();q.g.paused=true;q.g.update(.04);
 assert.equal(q.g.renderState().arthurCharged.playerRootMs,age);assert.deepEqual(q.self.presentation(),own);q.g.paused=false;q.p.dead=true;q.p.respawn=0;q.g.update(.001);assert.equal(q.g.renderState().arthurCharged.pendingRoots,0);assert.equal(q.self.presentation().externalChargedRoots,0);
});

test('actual sampled Arthur Spell1 export accepts prepared nonlegacy speed in the renderer',async()=>{
 const manifest=JSON.parse(await readFile('public/assets/native/heroes/animations/manifest.json','utf8')),row=manifest.heroes.arthur.clips.find(c=>c.name==='Spell1');
 assert.equal(row.source.sha256,'7256826dd232b96ae0529a6bac7371293659ee71c6278b07e3bcdaf019f56bf0');const raw=await readFile('public/assets/native/heroes/animations/'+row.file);
 assert.equal(createHash('sha256').update(raw).digest('hex'),'8544481ab302d38a4b335efbc731cb6119eef76763ff0423c631f9583e6f57e7');
 const rig=JSON.parse(await readFile('public/assets/native/heroes/arthur.rig.json','utf8')),root=m.createNativeHeroRig(rig,new m.MeshBasicMaterial());
 const animator=new m.NativeHeroAnimator(root,{clips:[JSON.parse(raw)]}),r=m.createBrowserArthurChargedRoot(2,1400);
 animator.update(.1,{animationSequence:1,animationName:'Spell1',heroId:'arthur',stun:0,channel:0,basicAnimation:r.animation},false);
 assert.equal(animator.active.getClip().name,'Spell1');assert.equal(animator.active.getEffectiveTimeScale(),Math.fround(1.14));assert.ok(Math.abs(animator.active.time-.1*Math.fround(1.14))<1e-10);
 animator.mixer.stopAllAction();animator.mixer.uncacheRoot(root);
});

test('invalid clocks and target inputs fail without mutating root ownership',()=>{
 const r=m.createBrowserArthurChargedRoot(2,0);for(const dt of [-1,0.1,NaN,1001])assert.throws(()=>m.advanceBrowserArthurChargedRoot(r,dt),RangeError);assert.equal(r.rootMs,0);assert.equal(r.entered,false);
 assert.throws(()=>m.createBrowserArthurChargedRoot(0,0),RangeError);assert.throws(()=>m.createBrowserArthurChargedRoot(2,NaN),RangeError);
});
