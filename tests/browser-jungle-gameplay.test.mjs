import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{build}from'esbuild';
const b=await build({entryPoints:['src/browser-jungle-gameplay.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const ids=[915110,915118,915190,915120,915147,915196,915234,915197,9151200];
function fixture(policy='cancel'){
 const actors=new Map([['monster@1',{alive:true,physicalAttackRaw:100}],['hero@1',{alive:true,physicalAttackRaw:0}]]),damage=[],events=[],slots=[],bullets=[],external=[],diagnostics=[];let count=0,layers=Object.fromEntries(ids.map(id=>[id,0])),births=0,moves=0;
 const host={getActor:id=>actors.get(id),acceptedBoxTargets:()=>['hero@1'],birthProjectile:()=>{births++;return{x:0,y:0,z:0};},projectileDestination:()=>({x:1500,y:0,z:0}),commitProjectileMovement:(_p,m)=>{moves++;return{positionRaw:m.requestedPositionRaw,publishedReached:m.arrivalCandidate?1:0};},getFirstMatchingBuffLayers:()=>{count++;return{...layers};},applyPhysicalDamage:r=>damage.push(r),onRootEvent:(r,e)=>events.push({r:{...r},e}),onSlotChanged:(id,selected,e)=>slots.push({id,selected,e}),onProjectile:(p,phase)=>bullets.push({p:{...p},phase}),onExternalCombine:(a,r)=>external.push({a,r}),onDiagnostic:s=>diagnostics.push(s)};
 const game=new api.BrowserJungleGameplay({releasedChildrenOnSourceDeath:policy});return{game,host,actors,damage,events,slots,bullets,external,diagnostics,get count(){return count;},get births(){return births;},get moves(){return moves;},setLayers:v=>{layers={...layers,...v};}};
}
function accept(f,skill=20630){assert.equal(f.game.acceptAttack('monster@1','hero@1',skill,f.host),true);}
test('normal Jaguar path defers child startup and uses source thresholds, snapshot AD and control metadata',()=>{
 const f=fixture();accept(f);assert.equal(f.game.presentation('monster@1').clipName,null);f.game.advanceActions(1,f.host);assert.equal(f.game.presentation('monster@1').clipName,'Atk1');assert.equal(f.game.canMove('monster@1'),false);f.game.advanceActions(255,f.host);assert.equal(f.game.inspect().damageChildren.length,0);f.game.advanceActions(1,f.host);assert.equal(f.game.inspect().damageChildren.length,1);assert.equal(f.damage.length,0);f.actors.get('monster@1').physicalAttackRaw=999;f.game.advanceActions(0,f.host);assert.equal(f.count,0);f.game.advanceActions(1,f.host);assert.equal(f.count,1);assert.equal(f.damage.length,1);assert.equal(f.damage[0].rawBeforeModifiers,100);assert.equal(f.damage[0].targetLifeId,'hero@1');f.game.advanceActions(242,f.host);assert.equal(f.game.canMove('monster@1'),false);f.game.advanceActions(1,f.host);assert.equal(f.game.canMove('monster@1'),true);
});
test('selected child function is frozen at first positive FilterTick while Tick3 remains pending',()=>{
 const f=fixture();f.setLayers({915118:1});accept(f);f.game.advanceActions(257,f.host);f.game.advanceActions(1,f.host);assert.equal(f.count,1);assert.equal(f.damage.length,0);f.setLayers({915118:0});f.game.advanceActions(2,f.host);assert.equal(f.damage.length,0);f.game.advanceActions(1,f.host);assert.equal(f.damage[0].rawBeforeModifiers,75);assert.equal(f.damage[0].functionIndex,1);assert.equal(f.count,1);
});
test('Jaguar changes next configuration without changing current root, then restores only belowzero and fences that Actor pass',()=>{
 const f=fixture();accept(f);f.game.advanceActions(1272,f.host);assert.equal(f.game.selectedSkill('monster@1',20630),20630);f.game.advanceActions(1,f.host);assert.equal(f.game.selectedSkill('monster@1',20630),20631);assert.equal(f.game.presentation('monster@1').skillId,20630);assert.equal(f.game.canAttack('monster@1',f.host),false);f.game.advanceActions(228,f.host);assert.equal(f.game.currentRoot('monster@1'),null);assert.equal(f.game.canMove('monster@1'),true);assert.ok(f.events.some(x=>x.e.browserCleanup));f.game.advanceActor('monster@1',5000,f.host);assert.equal(f.game.selectedSkill('monster@1',20630),20631);assert.equal(f.game.inspect().slots[0].remainingMs,0);f.game.advanceActor('monster@1',0,f.host);assert.equal(f.game.selectedSkill('monster@1',20630),20631);f.game.advanceActor('monster@1',1,f.host);assert.equal(f.game.selectedSkill('monster@1',20630),20630);assert.equal(f.game.canAttack('monster@1',f.host),false);assert.deepEqual(f.slots.at(-1).e.filter(e=>e.kind==='cd-start')[0].args,[0,0,0,0,0]);f.game.advanceActor('monster@1',0,f.host);assert.equal(f.game.canAttack('monster@1',f.host),true);
});
test('root completion and new root do not destroy old independent accepted damage child',()=>{
 const f=fixture('continue');accept(f);f.game.advanceActions(257,f.host);const old=f.game.currentRoot('monster@1');f.game.advanceActions(1244,f.host);assert.equal(f.game.currentRoot('monster@1'),null);assert.equal(f.game.inspect().damageChildren.length,0);assert.equal(f.damage[0].rootId,old);accept(f);assert.equal(f.game.presentation('monster@1').skillId,20631);assert.notEqual(f.game.currentRoot('monster@1'),old);assert.equal(f.game.runtime.finishRoot(old),false);assert.equal(f.game.presentation('monster@1').skillId,20631);
});
test('golem three-stage cycles preserve source IDs and declared third duration',()=>{
 for(const [first,second,third]of [[20660,20661,20664],[20662,20663,20665]]){
 const f=fixture();accept(f,first);f.game.advanceActions(1234,f.host);assert.equal(f.game.selectedSkill('monster@1',first),second);f.game.advanceActions(267,f.host);accept(f,first);assert.equal(f.game.presentation('monster@1').skillId,second);f.game.advanceActions(1224,f.host);assert.equal(f.game.selectedSkill('monster@1',first),third);f.game.advanceActions(277,f.host);accept(f,first);assert.equal(f.game.presentation('monster@1').skillId,third);assert.equal(f.game.presentation('monster@1').declaredDurationMs,2310);f.game.advanceActions(third===20664?1:1401,f.host);assert.equal(f.game.selectedSkill('monster@1',first),first);assert.equal(f.game.presentation('monster@1').skillId,third);
 }
});
test('projectile release, physical arrival and child hurt occupy separate Action passes',()=>{
 const f=fixture();accept(f,20600);f.game.advanceActions(300,f.host);assert.equal(f.births,0);f.game.advanceActions(1,f.host);assert.equal(f.births,1);assert.equal(f.moves,0);assert.equal(f.damage.length,0);f.game.advanceActions(100,f.host);assert.equal(f.moves,1);assert.equal(f.damage.length,0);assert.equal(f.game.inspect().damageChildren.length,1);f.game.advanceActions(1,f.host);assert.equal(f.damage.length,1);assert.equal(f.damage[0].combineId,20600);assert.equal(f.damage[0].rawBeforeModifiers,100);assert.ok(f.diagnostics.includes('lizard-extra206001-query-provider-required'));
});
test('source death policy cancels prerelease roots and explicitly cancels or continues released children',()=>{
 for(const policy of ['cancel','continue']){const f=fixture(policy);accept(f);f.game.advanceActions(257,f.host);f.actors.get('monster@1').alive=false;f.game.advanceActions(1,f.host);assert.equal(f.game.currentRoot('monster@1'),null);assert.equal(f.damage.length,policy==='continue'?1:0);assert.equal(f.game.canAttack('monster@1',f.host),false);}
 const p=fixture('continue');accept(p,20600);p.game.advanceActions(300,p.host);p.actors.get('monster@1').alive=false;p.game.advanceActions(1,p.host);assert.equal(p.births,0);
});
test('third golem true filter has no physical damage while small boar aggregates all enabled filters',()=>{
 const f=fixture();f.setLayers({915118:1});accept(f,20664);f.game.advanceActions(661,f.host);f.game.advanceActions(4,f.host);assert.equal(f.damage.length,0);assert.ok(f.diagnostics.includes('nonphysical-selected-child-function'));
 const b=fixture();b.setLayers({9151200:1});accept(b,20622);b.game.advanceActions(461,b.host);b.game.advanceActions(100,b.host);b.game.advanceActions(4,b.host);assert.equal(b.damage[0].rawBeforeModifiers,75);assert.equal(b.damage[0].functionIndex,1);
});
test('all14 roots have a concrete gameplay consumer and secondary206001 stays an external status request',()=>{
 for(const s of Object.keys(api.BROWSER_JUNGLE_ATTACK_ROOTS)){const skill=Number(s),f=fixture();accept(f,skill);f.game.advanceActions(api.BROWSER_JUNGLE_ATTACK_ROOTS[skill].family==='box-duration'?500:700,f.host);f.game.advanceActions(100,f.host);f.game.advanceActions(4,f.host);assert.equal(f.damage.length,1,s);assert.equal(f.damage[0].skillId,skill);if(skill===20621)assert.equal(f.external[0].r.combineId,206001);}
});
test('target snapshot cannot retarget to a replacement life and policy remains explicitly browser-qualified',()=>{
 const f=fixture();accept(f,20660);f.actors.get('hero@1').alive=false;f.actors.set('hero@2',{alive:true,physicalAttackRaw:0});f.game.advanceActions(301,f.host);assert.equal(f.game.inspect().damageChildren.length,0);assert.equal(f.damage.length,0);assert.equal(api.BROWSER_JUNGLE_GAMEPLAY_POLICY.nativeRatesCertified,false);assert.match(api.BROWSER_JUNGLE_GAMEPLAY_POLICY.phase,/new-children-defer/);assert.throws(()=>new api.BrowserJungleGameplay({releasedChildrenOnSourceDeath:'implicit'}),RangeError);
});

test('published projectile arrival ends movement/visual in that pass, including rejected hit recipient',()=>{
 for(const accepted of [true,false]){const f=fixture();f.host.canReceiveProjectileHit=()=>accepted;accept(f,20621);f.game.advanceActions(461,f.host);assert.equal(f.game.inspect().projectiles.length,1);f.game.advanceActions(100,f.host);assert.equal(f.game.inspect().projectiles.length,0);assert.equal(f.moves,1);assert.equal(f.bullets.at(-1).phase,'end');assert.equal(f.damage.length,0);assert.equal(f.game.inspect().damageChildren.length,accepted?1:0);f.game.advanceActions(100,f.host);assert.equal(f.moves,1);assert.equal(f.damage.length,accepted?1:0);}
});

test('continue policy retains source life references after actor removal until final accepted child ends',()=>{
 const f=fixture('continue');accept(f);f.game.advanceActions(257,f.host);assert.deepEqual(f.game.inspect().referencedSourceLifeIds,['monster@1']);f.actors.delete('monster@1');f.game.advanceActions(1,f.host);assert.equal(f.game.currentRoot('monster@1'),null);assert.equal(f.damage[0].sourceLifeId,'monster@1');assert.deepEqual(f.game.inspect().referencedSourceLifeIds,['monster@1']);f.game.advanceActions(1200,f.host);assert.deepEqual(f.game.inspect().referencedSourceLifeIds,[]);
});
test('long-flight child survives completed root and replacement root without target or source identity drift',()=>{
 const f=fixture('continue');f.host.projectileDestination=()=>({x:30000,y:0,z:0});accept(f,20600);const old=f.game.currentRoot('monster@1');f.game.advanceActions(301,f.host);f.game.advanceActions(1000,f.host);f.game.advanceActions(200,f.host);assert.equal(f.game.currentRoot('monster@1'),null);assert.equal(f.game.inspect().projectiles.length,1);f.actors.set('hero@2',{alive:true,physicalAttackRaw:0});assert.equal(f.game.acceptAttack('monster@1','hero@2',20600,f.host),true);const replacement=f.game.currentRoot('monster@1');f.game.advanceActions(801,f.host);assert.equal(f.damage.length,0);f.game.advanceActions(1,f.host);const hit=f.damage.find(x=>x.rootId===old);assert.equal(hit.targetLifeId,'hero@1');assert.equal(hit.sourceLifeId,'monster@1');assert.equal(f.game.currentRoot('monster@1'),replacement);
});

test('golem2310 root stays live at exact clamped end and completes only on requested strict crossing',()=>{
 const f=fixture();accept(f,20664);for(let i=0;i<11;i++)f.game.advanceActions(200,f.host);f.game.advanceActions(110,f.host);const root=f.game.currentRoot('monster@1');assert.notEqual(root,null);assert.equal(f.game.presentation('monster@1').localMs,2310);assert.equal(f.game.presentation('monster@1').clipName,'Spell1');f.game.advanceActions(0,f.host);assert.equal(f.game.currentRoot('monster@1'),root);f.game.advanceActions(1,f.host);assert.equal(f.game.currentRoot('monster@1'),null);assert.equal(f.game.presentation('monster@1').clipName,null);
});
test('primary1200 child and unreached2000 projectile remain live at equality then leave on next positive update',()=>{
 const f=fixture('continue');accept(f);f.game.advanceActions(257,f.host);for(let i=0;i<6;i++)f.game.advanceActions(200,f.host);assert.equal(f.game.inspect().damageChildren.length,1);assert.equal(f.damage.length,1);f.game.advanceActions(0,f.host);assert.equal(f.game.inspect().damageChildren.length,1);f.game.advanceActions(1,f.host);assert.equal(f.game.inspect().damageChildren.length,0);assert.equal(f.damage.length,1);
 const b=fixture('continue');b.host.projectileDestination=()=>({x:40000,y:0,z:0});accept(b,20600);b.game.advanceActions(301,b.host);for(let i=0;i<10;i++)b.game.advanceActions(200,b.host);assert.equal(b.game.inspect().projectiles.length,1);assert.equal(b.bullets.at(-1).p.childLocalMs,2000);b.game.advanceActions(0,b.host);assert.equal(b.game.inspect().projectiles.length,1);b.game.advanceActions(1,b.host);assert.equal(b.game.inspect().projectiles.length,0);assert.equal(b.damage.length,0);
});

test('paired followup root1254 and damage792 clocks are compatible under66ms browser policy without asserting native parentage',()=>{
 const f=fixture();accept(f,20631);for(let i=0;i<7;i++)f.game.advanceActions(66,f.host);let d=f.game.inspect().damageClocks;assert.equal(d.length,1);assert.equal(d[0].localMs,0);assert.equal(d[0].selectedFunctionIndex,null);for(let i=0;i<12;i++)f.game.advanceActions(66,f.host);const s=f.game.inspect();assert.equal(s.roots[0].localMs,1254);assert.equal(s.damageChildren.length,1);assert.deepEqual(s.damageChildren,[s.damageClocks[0].childId]);d=s.damageClocks;assert.equal(d[0].rootId,s.roots[0].rootId);assert.equal(d[0].sourceLifeId,'monster@1');assert.equal(d[0].targetLifeId,'hero@1');assert.equal(d[0].skillId,20631);assert.equal(d[0].combineId,20630);assert.equal(d[0].localMs,792);assert.equal(d[0].durationMs,1200);assert.equal(d[0].selectedFunctionIndex,0);
 // This fixture establishes browser numeric compatibility only, not native
 // ownership/parentage, native conditional result or full HP parity.
 d[0].localMs=0;assert.equal(f.game.inspect().damageClocks[0].localMs,792);
});

test('admitted interruption stops all14 roots once without spending later attack or change ticks',()=>{
 for(const id of Object.keys(api.BROWSER_JUNGLE_ATTACK_ROOTS)){
  const f=fixture(),skill=Number(id);accept(f,skill);f.game.advanceActions(1,f.host);const slots=f.game.inspect().slots;
  assert.equal(f.game.interruptAttack('monster@1',f.host),true,id);assert.equal(f.game.currentRoot('monster@1'),null,id);assert.deepEqual(f.game.inspect().slots,slots,id);
  const leaves=f.events.filter(e=>e.e.browserCleanup).length;assert.ok(leaves>0,id);assert.equal(f.game.interruptAttack('monster@1',f.host),false,id);assert.equal(f.events.filter(e=>e.e.browserCleanup).length,leaves,id);
  f.game.advanceActions(3000,f.host);assert.equal(f.births,0,id);assert.equal(f.damage.length,0,id);assert.deepEqual(f.game.inspect().slots,slots,id);
 }
});

test('interruption preserves released projectile and damage children under either source-death policy',()=>{
 for(const policy of ['cancel','continue'])for(const skill of [20600,20660]){
  const f=fixture(policy);accept(f,skill);f.game.advanceActions(301,f.host);
  const root=f.game.currentRoot('monster@1'),children=f.game.inspect();assert.equal(children.projectiles.length+children.damageChildren.length,1);
  assert.equal(f.game.interruptAttack('monster@1',f.host),true);assert.equal(f.game.canAttack('monster@1',f.host),true);
  assert.deepEqual(f.game.inspect().projectiles,children.projectiles);assert.deepEqual(f.game.inspect().damageChildren,children.damageChildren);
  f.game.advanceActions(100,f.host);f.game.advanceActions(1,f.host);assert.equal(f.damage.length,1);assert.equal(f.damage[0].rootId,root);assert.equal(f.damage[0].targetLifeId,'hero@1');
 }
});

test('interruption preserves installed replacement expiry and its Actor fence rather than resetting source state',()=>{
 const f=fixture();accept(f,20664);f.game.advanceActions(1,f.host);assert.equal(f.game.selectedSkill('monster@1',20664),20660);
 f.game.interruptAttack('monster@1',f.host);f.game.advanceActor('monster@1',2500,f.host);assert.equal(f.game.inspect().slots[0].remainingMs,0);
 f.game.advanceActor('monster@1',1,f.host);assert.equal(f.game.inspect().slots[0].remainingMs,-1);assert.equal(f.game.canAttack('monster@1',f.host),false);
 f.game.advanceActor('monster@1',0,f.host);assert.equal(f.game.canAttack('monster@1',f.host),true);assert.equal(f.game.selectedSkill('monster@1',20664),20660);
});

test('an obsolete actor life interruption cannot clear another life or its active root',()=>{
 const f=fixture();f.actors.set('monster@2',{alive:true,physicalAttackRaw:123});
 assert.equal(f.game.acceptAttack('monster@2','hero@1',20630,f.host),true);const root=f.game.currentRoot('monster@2');
 assert.equal(f.game.interruptAttack('monster@1',f.host),false);assert.equal(f.game.currentRoot('monster@2'),root);
});
