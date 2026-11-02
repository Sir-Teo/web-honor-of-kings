import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,createBrowserArthurChargedRoot,advanceBrowserArthurChargedRoot,requestBrowserArthurChargedStop,stopBrowserArthurChargedRoot,SimulationSession}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./browser-arthur-charged-root';export{SimulationSession}from'../tools/interaction/simulation-session';");
const point=x=>sourceToSimulation({x:-20+x/1000,z:-20});
function fixture(distance=5000,attack=true){
 const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=10000;p.armor=0;p.attack=333;g.preparedHeroAttackSpeedRaw=()=>0;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(distance),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:10000,maxHp:10000});incoming.skillRanks[2]=1;
 assert.equal(g.castSkill(0),true);const self=g.arthurSelf.get(p);self.advance(1);if(attack)g.basicAttack(p,victim);return{g,p,victim,incoming,self,root:g.arthurChargedRoots[0]?.root};
}
const frame=(f,ms)=>f.g.updateProjectiles(ms/1000,ms);
const delayed=f=>f.g.houYiUltimate.requestReceiver({sourceId:f.incoming.id,targetId:f.p.id,combineId:169390,currentFrameDeltaMs:66},f.g.houYiUltimateHost(66));

test('16603 exact row and both delay windows join retained byte lifecycle and original post-pass stop order',async()=>{
 const p=JSON.parse(await readFile('public/reference/native-combat/arthur-charged-interruption.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 const row=Buffer.from(p.skillRow.bytesHex,'hex');assert.equal(sha(row),p.skillRow.rowSha256);assert.equal(row.readInt32LE(),16603);assert.equal(row[0x60],0);
 assert.deepEqual(p.forbidTracks.map(t=>[t.index,t.events[0].startMs,t.events[0].durationMs]),[[4,0,330],[5,330,170]]);
 for(const t of p.forbidTracks)assert.equal(t.events[0].properties.find(p=>p.name==='delaySkillAbort').value,true);
 assert.deepEqual(p.fixture.calls.filter(c=>c.phase==='active-action-updates').map(c=>c.track),[4,5]);assert.equal(p.fixture.finalExecutionDepth,0);assert.equal(p.fixture.remainingStopQueue,0);
 assert.ok(p.fixture.events.some(e=>e.kind==='manager-removal-endpoint'&&e.phase==='post-action-drain'));
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});

test('delayed first-window request waits at330, queues on331, and preserves the rest of that pass until drain',()=>{
 const r=createBrowserArthurChargedRoot(2,0);advanceBrowserArthurChargedRoot(r,100);assert.equal(r.delayAD,true);assert.equal(requestBrowserArthurChargedStop(r,true),'deferred');
 advanceBrowserArthurChargedRoot(r,230);assert.equal(r.pendingAC,true);assert.equal(r.stopQueued,false);assert.equal(r.delayWindows[1].entered,false);
 advanceBrowserArthurChargedRoot(r,0);assert.equal(r.pendingAC,true);advanceBrowserArthurChargedRoot(r,1);assert.equal(r.pendingAC,false);assert.equal(r.stopQueued,true);assert.equal(r.ended,false);assert.equal(r.delayAD,true);assert.equal(r.delayWindows[1].entered,true);
 stopBrowserArthurChargedRoot(r);assert.equal(r.ended,true);assert.equal(r.delayAD,false);assert.equal(r.delayWindows[1].left,true);assert.equal(requestBrowserArthurChargedStop(r,false),'inactive');
});

test('a new second-window request waits through500; immediate and before-entry requests bypass delay',()=>{
 const r=createBrowserArthurChargedRoot(2,0);advanceBrowserArthurChargedRoot(r,331);assert.equal(requestBrowserArthurChargedStop(r,true),'deferred');advanceBrowserArthurChargedRoot(r,169);assert.equal(r.pendingAC,true);assert.equal(r.stopQueued,false);advanceBrowserArthurChargedRoot(r,1);assert.equal(r.stopQueued,true);assert.equal(r.delayAD,false);
 for(const entered of [false,true]){const root=createBrowserArthurChargedRoot(2,0);if(entered)advanceBrowserArthurChargedRoot(root,100);assert.equal(requestBrowserArthurChargedStop(root,false),'requested');stopBrowserArthurChargedRoot(root);assert.equal(root.delayAD,false);}
 const fresh=createBrowserArthurChargedRoot(2,0);assert.equal(requestBrowserArthurChargedStop(fresh,true),'requested');
});

test('Game delayed control preserves root/CD/replacement until matching leave, then stops once and preserves newer Stun',()=>{
 const f=fixture();frame(f,100);const cd={...f.g.basicCooldowns.get(f.p)},replacement=f.g.arthurChargeReplacements.get(f.p);delayed(f);const sequence=f.p.animationSequence;
 assert.equal(f.root.pendingAC,true);assert.equal(f.root.ended,false);assert.equal(f.g.renderState().arthurCharged.deferredStopRequests,1);assert.equal(f.p.animationName,'Stun');
 frame(f,230);assert.equal(f.root.rootMs,330);assert.equal(f.root.ended,false);frame(f,1);assert.equal(f.root.ended,true);assert.equal(f.g.renderState().arthurCharged.interruptedRoots,1);assert.equal(f.p.animationName,'Stun');assert.equal(f.p.animationSequence,sequence);assert.equal(f.self.presentation().externalChargedRoots,0);
 assert.deepEqual(f.g.basicCooldowns.get(f.p),cd);assert.equal(f.g.arthurChargeReplacements.get(f.p),replacement);frame(f,66);assert.equal(f.g.renderState().arthurCharged.interruptedRoots,1);
});

test('immediate basic/spin reaction stops through AD and cannot invent unexecuted self-removal ticks',()=>{
 for(const mode of ['basic','spin']){const f=fixture();frame(f,1);assert.equal(f.self.movementPercentBasisPoints(),3000);
  if(mode==='basic')f.g.enterArthurBasicControl(f.p,66,166000,777);else f.g.enterArthurSpinControl(f.p,66);
  assert.equal(f.root.ended,true);assert.equal(f.root.delayAD,false);assert.equal(f.g.renderState().arthurCharged.interruptedRoots,1);assert.equal(f.p.animationName,'Hit');assert.equal(f.self.presentation().externalChargedRoots,0);
  frame(f,300);assert.equal(f.self.movementPercentBasisPoints(),3000);assert.equal(f.g.renderState().arthurCharged.pendingRoots,0);
 }
});

test('Cinder delays, immunity retains the root, and death prevents an old dash resuming after immediate revival',()=>{
 const c=fixture();frame(c,1);c.g.enterCinderControl(c.incoming,c.p,66);assert.equal(c.root.pendingAC,true);assert.equal(c.root.ended,false);
 const immune=fixture();frame(immune,1);immune.p.immune=10;delayed(immune);assert.equal(immune.root.pendingAC,false);assert.equal(immune.root.ended,false);
 const dead=fixture();dead.g.killUnit(dead.incoming,dead.p);assert.equal(dead.root.ended,true);dead.p.dead=false;dead.p.hp=10000;const pos={...dead.p.pos};frame(dead,300);assert.deepEqual(dead.p.pos,pos);assert.equal(dead.self.presentation().externalChargedRoots,0);
});

test('accepted charged hurt commands survive immediate parent stop with the same original victim',()=>{
 const f=fixture(1000);f.g.updateArthurChargedRoots(100);const before=f.g.renderState().arthurCharged;assert.ok(before.pendingCommands>0);assert.equal(f.victim.hp,10000);f.g.enterArthurSpinControl(f.p,66);for(let i=0;i<10;i++)frame(f,66);assert.equal(f.root.ended,true);assert.ok(f.victim.hp<10000);assert.equal(f.g.renderState().arthurCharged.interruptedRoots,1);
});

test('an actual incoming Arthur ultimate records pending while the charged root lock prevents flight, then leaves at its boundary',()=>{
 const f=fixture(1000,false);assert.equal(f.g.castSkillFor(f.incoming,2,f.p.pos),true);
 const step=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};for(let i=0;i<5;i++)step();f.g.basicAttack(f.p,f.victim);const live=f.g.arthurChargedRoots[0].root;for(let i=0;i<3;i++)step();
 assert.equal(live.pendingAC,true);assert.equal(live.ended,false);assert.equal(f.g.renderState().arthurCharged.interruptedRoots,0);assert.ok(f.g.renderState().arthurUltimate.physicalFlightUnavailable>0);assert.equal(f.p.animationName,'Stun');for(let i=0;i<4;i++)step();assert.equal(live.ended,true);assert.equal(f.g.renderState().arthurCharged.interruptedRoots,1);
});


test('a pending old root cannot clear a newer accepted basic owner or its pose',()=>{
 const f=fixture();frame(f,100);f.g.interruptAttackCommands(f.p,true);assert.equal(f.root.pendingAC,true);f.g.basicAttack(f.p,f.victim);const next=f.g.heroBasicOwners.get(f.p);assert.ok(next);assert.notEqual(next.root,f.root);const sequence=f.p.animationSequence;frame(f,231);assert.equal(f.root.ended,true);assert.equal(f.g.heroBasicOwners.get(f.p),next);assert.equal(f.p.animationSequence,sequence);assert.equal(next.root.ended,false);
});


test('replay fingerprints omit absent additions but include real charged pending and stop state',()=>{
 const s=new SimulationSession({scenario:'world',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});assert.equal('interruptedRoots' in JSON.parse(s.fingerprint()).charged,false);assert.equal('playerDelayAbort' in JSON.parse(s.fingerprint()).charged,false);
 const f=fixture();s.game=f.g;frame(f,100);delayed(f);const pending=JSON.parse(s.fingerprint()).charged;assert.equal(pending.playerDelayAbort[0].AC,true);assert.equal(pending.deferredStopRequests,1);frame(f,231);assert.equal(JSON.parse(s.fingerprint()).charged.interruptedRoots,1);
});
