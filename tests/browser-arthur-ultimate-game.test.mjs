import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(distance=6000){const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks[2]=1;
 const point=x=>sourceToSimulation({x:-20+x/1000,z:-20}),t=g.createUnit('hero','red',point(distance),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 g.setInput({move:{x:0,y:0},aim:{x:t.pos.x-p.pos.x,y:t.pos.y-p.pos.y},pointerWorld:t.pos,attack:false});assert.equal(g.castSkill(2),true);
 return{g,p,t,point,frame:ms=>g.updateProjectiles(ms/1000,ms),state:()=>g.renderState().arthurUltimate};}
test('Game ultimate waits strict150, moves at native25k, applies Leave before distance and defers its16% magical impact',()=>{
 const f=fixture(),initial={...f.p.pos};f.frame(66);f.frame(66);assert.deepEqual(f.p.pos,initial);assert.equal(f.t.hp,50000);
 f.frame(66);assert.equal(f.g.movementRawPosition(f.p.pos).x,-18800);assert.equal(f.state().playerRootMs,198);assert.equal(f.t.hp,50000);
 f.frame(66);f.frame(66);assert.equal(f.g.movementRawPosition(f.p.pos).x,-15500);assert.equal(f.state().directRequests,0);
 f.frame(66);assert.equal(f.g.movementRawPosition(f.p.pos).x,-15000);assert.equal(f.state().directRequests,2);assert.equal(f.state().motionLeaves,1);assert.equal(f.t.hp,50000);
 f.frame(66);assert.equal(f.t.hp,42000);assert.equal(f.state().appliedImpactHurts,1);assert.equal(f.state().unsupportedMotion,0);
 assert.equal(f.p.animationName,'Spell3');assert.equal(f.p.basicAnimation.skillId,16630);
});
test('configured hero targeting uses inclusive native XZ7600 reach, not the old simulation radius or targetY',()=>{
 for(const[dx,dz,accepted]of[[7600,0,true],[7601,0,false],[0,7600,true],[0,7601,false],[-7600,0,true],[0,-7600,true]]){
  const f=fixture();f.g.arthurUltimateRoots=[];f.t.pos=sourceToSimulation({x:-20+dx/1000,z:-20+dz/1000});f.t.radius=999999;f.t.nativeElevation=90;
  f.g.setInput({move:{x:0,y:0},aim:{x:f.t.pos.x-f.p.pos.x,y:f.t.pos.y-f.p.pos.y},pointerWorld:f.t.pos,attack:false});
  assert.equal(f.g.castSkill(2),accepted,`${dx}/${dz}`);assert.equal(f.state().pendingRoots,accepted?1:0);assert.equal(f.p.cooldowns[2],0,'positive root7 still owns CD start');
 }
});
test('targeted ultimate rejects allied heroes and unknown target families before creating a root',()=>{
 const f=fixture();f.g.arthurUltimateRoots=[];f.t.team='blue';
 f.g.createUnit('minion','red',f.point(2000),{nativeUnitKey:'166000:1'});
 f.g.createUnit('monster','neutral',f.point(1000),{hp:50000,maxHp:50000});
 assert.equal(f.g.castSkill(2),false);assert.equal(f.state().pendingRoots,0);assert.equal(f.p.cooldowns[2],0);
});
test('field is a separate deferred grounded birth with knockup and repeated flat magical damage',()=>{
 const f=fixture();for(let i=0;i<6;i++)f.frame(66);assert.equal(f.state().pendingFields,1);assert.equal(f.state().fieldBirths,0);assert.equal(f.g.isStunned(f.t),false);
 f.frame(66);assert.equal(f.state().fieldBirths,1);assert.equal(f.state().fieldQueries,2);assert.equal(f.state().knockupRequests,1);assert.equal(f.state().appliedFieldHurts,0);assert.equal(f.g.isStunned(f.t),false);
 const birth=f.state().fieldSectors[0];assert.equal(birth.positionRaw.y,0);assert.equal(birth.radiusRaw,3500);
 f.frame(66);assert.equal(f.state().appliedFieldHurts,1);assert.equal(f.t.hp,41915);assert.equal(f.g.isStunned(f.t),true);assert.equal(f.state().controlEntries,1);
 // Field pose/history remain independent of the source's later position.
 f.p.pos=sourceToSimulation({x:-30,z:-30});f.frame(66);assert.deepEqual(f.state().fieldSectors[0],birth);
 for(let i=0;i<90;i++)f.frame(66);
 assert.equal(f.state().appliedFieldHurts,5);assert.equal(f.t.hp,41575);assert.equal(f.state().pendingFields,0);assert.equal(f.state().knockupRequests,1);
 assert.equal(f.g.isStunned(f.t),false);assert.equal(f.state().controlLeaves,1);assert.equal(f.state().unsupportedFields,0);
});
test('first false direct distance stays consumed; later closeness permits field damage without repairing impact',()=>{
 const f=fixture();for(let i=0;i<5;i++)f.frame(66);f.t.pos=f.point(18000);f.frame(66);
 assert.equal(f.state().directPublications,1);assert.equal(f.g.arthurUltimateRoots[0].root.direct.publishedDistance10,false);assert.equal(f.state().directRequests,0);
 f.t.pos=f.point(6000);for(let i=0;i<4;i++)f.frame(66);
 assert.equal(f.state().appliedImpactHurts,0);assert.equal(f.state().directRequests,0);assert.equal(f.state().appliedFieldHurts,1);assert.equal(f.t.hp,49915);
});
test('zero-XZ Enter completes without physical movement, while direct damage still waits for its child pass',()=>{
 const f=fixture(0),initial={...f.p.pos};f.frame(150);assert.equal(f.state().motionSteps,0);f.frame(1);
 assert.deepEqual(f.p.pos,initial);assert.equal(f.g.arthurUltimateRoots[0].root.motion.inspect().zeroEnterCompleted,true);assert.equal(f.state().directRequests,2);assert.equal(f.t.hp,50000);
 f.frame(1);assert.equal(f.t.hp,42000);assert.equal(f.state().motionSteps,0);
 f.p.pos=f.point(300);f.frame(199);assert.deepEqual(f.p.pos,f.point(300));assert.equal(f.state().motionLeaves,0);
});
test('skipped whole movement window holds position and cannot invent direct impact',()=>{
 const f=fixture(),initial={...f.p.pos};f.frame(351);assert.deepEqual(f.p.pos,initial);assert.equal(f.state().unsupportedMotion,1);assert.equal(f.state().playerMotionUnsupported,'fresh-Move9-window-skipped');assert.equal(f.state().directRequests,0);assert.equal(f.t.hp,50000);
 f.frame(66);assert.equal(f.state().unsupportedMotion,1);assert.equal(f.state().appliedImpactHurts,0);
});
test('unsupported physical provider emits no invented false publication after a known true Move9 result',()=>{
 const f=fixture(0);f.frame(151);const root=f.g.arthurUltimateRoots[0].root;assert.equal(root.publishedMove9,true);
 root.motion.advance=()=>({status:'unsupported',reason:'unresolved-Leave-provider',publication:null});
 f.frame(200);assert.equal(root.motionUnsupported,'unresolved-Leave-provider');assert.equal(root.publishedMove9,true);assert.equal(root.direct.publishedMove9,true);
});
test('selected installed U1 rate stays1 despite browser attack speed; stop-only18 cannot reset a normal cooldown',()=>{
 const f=fixture();f.p.itemAttackSpeedRaw=1400;f.g.arthurUltimateRoots=[];f.p.cooldowns[2]=0;assert.equal(f.g.castSkill(2),true);f.frame(66);
 assert.equal(f.state().playerRootMs,66);assert.equal(f.p.basicAnimation.speed,1);assert.equal(f.g.moveSpeed(f.p),0);
 assert.equal(f.state().selfCooldownRequests,0);assert.equal(f.state().unresolvedCooldownRequests,0);assert.equal(f.p.cooldowns[2],42);
 for(let i=0;i<13;i++)f.frame(66);assert.equal(f.state().playerRootMs,924);assert.equal(f.g.moveSpeed(f.p),0);
 f.frame(66);assert.equal(f.state().playerRootMs,990);assert.ok(f.g.moveSpeed(f.p)>0);
});
test('source death cancels only the root; released field continues until explicit generation reset',()=>{
 const f=fixture();for(let i=0;i<7;i++)f.frame(66);f.p.dead=true;f.frame(66);assert.equal(f.state().pendingRoots,0);assert.equal(f.state().pendingFields,1);assert.equal(f.state().appliedFieldHurts,1);
 f.g.resetArthurUltimateGeneration(f.p);assert.equal(f.state().pendingFields,0);assert.equal(f.state().pendingHurts,0);assert.equal(f.state().pendingKnockups,0);assert.equal(f.g.isStunned(f.t),false);
 const health=f.t.hp;for(let i=0;i<20;i++)f.frame(66);assert.equal(f.t.hp,health);
});
function physicalFixture(){const f=fixture();f.g.updatePlayer=()=>{};f.g.updateBot=()=>{};f.tick=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};return f;}
test('normal root7 starts slot3 only on positive Action entry, then the selected Actor phase decrements it',()=>{
 const f=physicalFixture();assert.equal(f.p.cooldowns[2],0);assert.equal(f.state().cooldownStarts,0);
 f.frame(0);assert.equal(f.p.cooldowns[2],0);assert.equal(f.state().cooldownStarts,0);
 f.g.updateNativeLogic(66);assert.equal(f.p.cooldowns[2],42);assert.equal(f.state().cooldownStarts,1);
 f.g.updateNativeActors(66);assert.equal(f.p.cooldowns[2],41.934);
 f.tick();assert.equal(f.state().cooldownStarts,1);assert.ok(Math.abs(f.p.cooldowns[2]-41.868)<1e-10);assert.equal(f.state().selfCooldownRequests,0);
});
test('native Actor phases lift through exact Q32 samples; Leave preserves35 until fallback lands on the following Actor phase',()=>{
 const f=physicalFixture();for(let i=0;i<7;i++)f.tick();const heights=[];
 for(let i=0;i<6;i++){f.tick();heights.push(Math.round((f.t.nativeElevation??0)*1000));}
 assert.deepEqual(heights,[495,795,899,807,519,35]);assert.equal(f.state().flightInstalls,1);assert.equal(f.state().physicalFlightUnavailable,0);
 const motion=f.g.arthurKnockupMotions.get(f.t);assert.equal(motion.state.curve.motionMs,396);assert.equal(motion.state.controllerCounter240,2,'own ForbidMove and PickFly both contribute');
 f.g.updateNativeLogic(66);assert.equal(Math.round(f.t.nativeElevation*1000),35);assert.equal(motion.state.installed,false);assert.equal(motion.state.floatingF3,true);
 assert.equal(motion.state.controllerCounter240,1);assert.equal(motion.state.physicalEa,1,'ForbidMove retains EA after PickFly leaves');
 f.g.updateNativeActors(66);assert.equal(f.t.nativeElevation,0);assert.equal(motion.state.curve.motionMs,396,'no invented400ms curve sample');assert.equal(f.state().flightLandings,1);assert.equal(f.g.isStunned(f.t),true);
 assert.equal(f.g.arthurKnockupMotions.has(f.t),true,'landed state retains the owned Forbid counter');
 f.tick();assert.equal(f.g.isStunned(f.t),false);assert.equal(f.g.arthurKnockupMotions.has(f.t),false);assert.equal(f.state().flightLeaves,1);assert.equal(f.state().unsupportedFlightSteps,0);
});
test('shared fresh creation order runs field knockups before field hurts and retains overlapping minion Forbid counters',()=>{
 const f=physicalFixture(),minion=f.g.createUnit('minion','red',f.point(6000),{nativeUnitKey:'166000:1',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const order=[],applyKnock=f.g.applyArthurKnockupEvents.bind(f.g),applyHurts=f.g.applyArthurUltimateHurts.bind(f.g);
 f.g.applyArthurKnockupEvents=events=>{for(const e of events)if(e.kind==='flight-request'&&e.operation==='enter')order.push(['flight',e.targetId]);applyKnock(events);};
 f.g.applyArthurUltimateHurts=events=>{for(const e of events)if(e.kind==='damage'&&e.combineId===166310)order.push(['field-hurt',e.targetId]);applyHurts(events);};
 for(let i=0;i<8;i++)f.tick();assert.deepEqual(order,[['flight',f.t.id],['flight',minion.id],['field-hurt',f.t.id],['field-hurt',minion.id]]);
 assert.equal(Math.round(minion.nativeElevation*1000),495);const physical=f.g.arthurKnockupMotions.get(minion);
 assert.equal(physical.state.controllerCounter240,3);assert.equal(physical.state.trackedForbidMoveTokens.length,2);assert.equal(physical.state.physicalEa,1);
 for(let i=0;i<6;i++)f.tick();assert.equal(minion.nativeElevation,0);assert.equal(physical.state.installed,false);assert.equal(physical.state.floatingF3,false);
 assert.equal(physical.state.controllerCounter240,2);assert.equal(physical.state.physicalEa,1);assert.equal(f.g.arthurKnockupMotions.has(minion),true);
 f.tick();assert.equal(physical.state.controllerCounter240,1);assert.equal(f.g.isStunned(minion),true,'1000ms hurt control outlives the500ms knockup');
 for(let i=0;i<90;i++)f.tick();assert.equal(f.g.arthurKnockupMotions.has(minion),false);assert.equal(f.state().unsupportedFlightSteps,0);assert.equal(f.state().physicalFlightUnavailable,0);
});
test('early motion cleanup preserves current height and keeps fallback alive beyond the removed child',()=>{
 const f=physicalFixture();for(let i=0;i<10;i++)f.tick();assert.equal(Math.round(f.t.nativeElevation*1000),899);
 f.g.applyArthurKnockupEvents(f.g.arthurKnockups.removeTarget(f.t.id));assert.equal(Math.round(f.t.nativeElevation*1000),899);
 const heights=[];for(let i=0;i<3;i++){f.tick();heights.push(Math.round(f.t.nativeElevation*1000));}
 assert.deepEqual(heights,[686,46,0]);assert.equal(f.state().flightLandings,1);assert.equal(f.g.arthurKnockupMotions.has(f.t),false);
});
test('non-ground entry keeps nominal control but reports physical flight unavailable once without inventing a height',()=>{
 const f=physicalFixture();f.t.nativeElevation=.037;for(let i=0;i<9;i++)f.tick();assert.equal(f.g.isStunned(f.t),true);assert.equal(f.t.nativeElevation,.037);
 assert.equal(f.state().flightInstalls,0);assert.equal(f.state().physicalFlightUnavailable,1);for(let i=0;i<8;i++)f.tick();assert.equal(f.state().physicalFlightUnavailable,1);
});
test('respawning an airborne hero discards old motion bindings and restores the new generation at spawn height',()=>{
 const f=physicalFixture();for(let i=0;i<10;i++)f.tick();assert.ok(f.t.nativeElevation>0);f.g.killUnit(f.p,f.t);f.t.respawn=.001;f.tick();
 assert.equal(f.t.dead,false);assert.equal(f.t.nativeElevation,0);assert.equal(f.g.arthurKnockupMotions.has(f.t),false);assert.equal(f.g.isStunned(f.t),false);
});
