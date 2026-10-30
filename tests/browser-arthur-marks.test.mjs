import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{BrowserArthurMarks}from'./src/browser-arthur-marks';export{nativeArthurAuraSpherePairPrepared}from'./src/native-arthur-mark-aura';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {BrowserArthurMarks,nativeArthurAuraSpherePairPrepared}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-mark-manager\n').toString('base64'));
const actor=(heroId=142,extra={})=>({category:'hero',heroId,alive:true,maxHp:10000,positionRaw:{x:0,y:0,z:0},...extra});
function fixture(){
  const manager=new BrowserArthurMarks(),actors=new Map([[1,actor(166)],[2,actor()],[3,actor(169)],[4,actor(166)]]);
  let selection={status:'prepared',selectionPolicy:'caller-selected',candidates:[]};
  const queries=[];
  const frame={resolveActor:id=>actors.get(id),auraCandidates:(source,owner,ms)=>{queries.push({source,owner,ms});return selection;}};
  return {manager,actors,frame,queries,setSelection:value=>{selection=value;}};
}
const candidate=(targetId,extra={})=>({targetId,candidateActorType:0,sameAttackerPointerAndGeneration:targetId===1,sameCamp:true,candidateControllerState:0,resolvedOverlap:true,...extra});
function addMark(f,source=1,target=2){f.manager.request(166120,source,target);return f.manager.advance(1,f.frame);}
function completeTrigger(f,source=1,target=2){
  f.manager.request(166130,source,target);const trigger=f.manager.advance(1,f.frame),p5=f.manager.advance(1,f.frame),hurt=f.manager.advance(1,f.frame);
  return {trigger,p5,hurt};
}

test('mark request and every non-immediate trigger/P5/hurt stage wait for a later positive manager snapshot',()=>{
  const f=fixture(),m=f.manager;m.request(166120,1,2,66);assert.equal(m.markState(2,1),undefined);assert.deepEqual(m.advance(0,f.frame),[]);
  assert.ok(m.advance(1,f.frame).some(e=>e.kind==='mark-added'));assert.deepEqual(m.markState(2,1),{layers:1,elapsedActorMs:0});
  m.request(166130,1,2,66);assert.equal(m.advance(0,f.frame).some(e=>e.kind==='p5-requested'),false);
  const trigger=m.advance(1,f.frame);assert.ok(trigger.some(e=>e.kind==='p5-requested'));assert.equal(trigger.some(e=>e.kind==='damage'),false);
  assert.equal(m.advance(0,f.frame).some(e=>e.kind==='damage'),false);
  const p5=m.advance(1,f.frame);assert.equal(p5.some(e=>e.kind==='damage'),false);assert.equal(p5.some(e=>e.kind==='visual-context'),false);
  const hurt=m.advance(1,f.frame);assert.deepEqual(hurt.filter(e=>e.kind==='damage'),[{kind:'damage',sourceId:1,targetId:2,combineId:166141,rawAmount:100,damageType:'magical'}]);
  assert.ok(hurt.some(e=>e.kind==='visual-context'&&e.combineId===166140));assert.equal(m.advance(1,f.frame).some(e=>e.kind==='damage'),false);
});

test('source-grouped map rejects absent, mismatched and expired marks without fabricating a native mark object',()=>{
  const f=fixture();let result=completeTrigger(f);assert.deepEqual(result.trigger.filter(e=>e.kind==='trigger-rejected').map(e=>e.reason),['absent']);assert.equal(result.hurt.some(e=>e.kind==='damage'),false);
  addMark(f);result=completeTrigger(f,4);assert.ok(result.trigger.some(e=>e.kind==='trigger-rejected'&&e.reason==='absent'));
  f.manager.advanceActorMarks(2,5000);assert.deepEqual(f.manager.markState(2,1),{layers:0,elapsedActorMs:5000});
  result=completeTrigger(f);assert.ok(result.trigger.some(e=>e.kind==='trigger-rejected'&&e.reason==='expired-or-immune'));assert.equal(result.hurt.some(e=>e.kind==='damage'),false);
});

test('generic actor-clock equality expires at5000; a max-one refresh resets elapsed without automatic damage',()=>{
  const f=fixture();addMark(f);f.manager.advanceActorMarks(2,4999);assert.equal(f.manager.markState(2,1).layers,1);
  const refresh=addMark(f);assert.equal(refresh.some(e=>e.kind==='damage'||e.kind==='p5-requested'),false);assert.deepEqual(f.manager.markState(2,1),{layers:1,elapsedActorMs:0});
  f.manager.advanceActorMarks(2,5000);assert.equal(f.manager.markState(2,1).layers,0);
});

test('cost0 preserves the mark through repeated explicit triggers and damage reads current maxHP at its own tick',()=>{
  const f=fixture();addMark(f);const first=completeTrigger(f);assert.equal(first.hurt.find(e=>e.kind==='damage').rawAmount,100);assert.equal(f.manager.markState(2,1).layers,1);
  f.manager.request(166130,1,2);f.manager.advance(1,f.frame);f.manager.advance(1,f.frame);f.actors.get(2).maxHp=12345;
  const second=f.manager.advance(1,f.frame);assert.equal(second.find(e=>e.kind==='damage').rawAmount,123);assert.equal(f.manager.markState(2,1).layers,1);
  f.manager.request(166130,1,2);f.manager.advance(1,f.frame);f.manager.advance(1,f.frame);f.actors.get(2).maxHp=99;
  assert.equal(f.manager.advance(1,f.frame).find(e=>e.kind==='damage').rawAmount,0,'baseline0 is not silently raised to a final-HP minimum');
});

test('FIFO mark-add and trigger ordering is explicit rather than assuming same-pass add always wins',()=>{
  const a=fixture();a.manager.request(166120,1,2);a.manager.request(166130,1,2);assert.ok(a.manager.advance(1,a.frame).some(e=>e.kind==='p5-requested'));
  const b=fixture();b.manager.request(166130,1,2);b.manager.request(166120,1,2);const events=b.manager.advance(1,b.frame);assert.ok(events.some(e=>e.kind==='trigger-rejected'));assert.equal(events.some(e=>e.kind==='p5-requested'),false);assert.equal(b.manager.markState(2,1).layers,1);
});

test('rule3 context replacement is target/combine across casters, but existing mark units remain separately source-grouped',()=>{
  const f=fixture();addMark(f,1);addMark(f,4);assert.equal(f.manager.markState(2,1).layers,1);assert.equal(f.manager.markState(2,4).layers,1);
  f.manager.request(166130,1,2);f.manager.request(166130,4,2);const events=f.manager.advance(1,f.frame);
  assert.deepEqual(events.filter(e=>e.kind==='p5-requested').map(e=>e.sourceId),[4]);assert.equal(f.manager.markState(2,1).layers,1);
});

test('nonhero mark target never adds a layer or starts an aura',()=>{
  const f=fixture();f.actors.set(2,actor(undefined,{category:'ordinary-minion'}));assert.deepEqual(addMark(f),[]);assert.equal(f.manager.markState(2,1),undefined);assert.equal(f.queries.length,0);
});

test('aura preserves explicit selected candidate admission, self/friend eligibility and non-immediate movement startup',()=>{
  const f=fixture();f.actors.set(5,actor(142,{alive:false}));f.actors.set(6,actor(undefined,{category:'ordinary-minion'}));f.actors.set(7,actor(undefined,{category:'organ'}));
  f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(1),candidate(3),candidate(2,{sameCamp:false,sameAttackerPointerAndGeneration:false}),candidate(5),candidate(6,{candidateActorType:1,ordinaryCategoryWithoutMonsterExceptions:true}),candidate(7,{candidateActorType:2})]});
  const events=addMark(f);assert.deepEqual(events.find(e=>e.kind==='aura-query').acceptedTargetIds,[1,3]);assert.equal(f.manager.movementPercent(1),0);assert.equal(f.manager.movementPercent(3),0);
  f.manager.advance(0,f.frame);assert.equal(f.manager.movementPercent(1),0);f.manager.advance(1,f.frame);assert.equal(f.manager.movementPercent(1),1000);assert.equal(f.manager.movementPercent(3),1000);assert.equal(f.manager.movementPercent(2),0);
});

test('unresolved aura query is reported, not converted into a silent empty-success query',()=>{
  const f=fixture();f.setSelection({status:'unsupported',reason:'current parent shape unavailable'});const events=addMark(f);
  assert.ok(events.some(e=>e.kind==='unsupported'&&e.reason==='current parent shape unavailable'));assert.equal(events.some(e=>e.kind==='aura-query'),false);assert.equal(f.manager.markState(2,1).layers,1);assert.equal(f.manager.presentation().unsupportedQueries,1);
});

test('unadmitted monster exceptions are explicit diagnostics',()=>{
  const f=fixture();f.actors.set(6,actor(undefined,{category:'advanced-monster'}));f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(6,{candidateActorType:1})]});
  assert.ok(addMark(f).some(e=>e.kind==='unsupported'&&e.reason==='monster exception category not admitted'));assert.equal(f.manager.movementPercent(6),0);
});

test('500ms query remainder permits a zero-delta backlog but strict30 target history blocks duplicate dispatch',()=>{
  const f=fixture();f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(3),candidate(3)]});addMark(f);
  assert.equal(f.manager.presentation().pendingActions,2,'one mark action and one aura movement request despite duplicate list entry');
  const step=f.manager.advance(1000,f.frame);assert.deepEqual(step.find(e=>e.kind==='aura-query').acceptedTargetIds,[3]);
  const backlog=f.manager.advance(0,f.frame);assert.deepEqual(backlog.find(e=>e.kind==='aura-query').acceptedTargetIds,[]);assert.equal(f.manager.presentation().auraQueries,3);
});

test('replacement clears admission immediately but saved movement stays until its own selected cleanup pass',()=>{
  const f=fixture();f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(3)]});addMark(f);f.manager.advance(1,f.frame);assert.equal(f.manager.movementPercent(3),1000);
  f.manager.request(166120,1,2);assert.equal(f.manager.movementPercent(3),1000);f.manager.advance(1,f.frame);
  assert.equal(f.manager.movementPercent(3),1000,'old movement action already ran before fresh aura requested its replacement');
  f.manager.advance(1,f.frame);assert.equal(f.manager.movementPercent(3),1000);assert.equal(f.manager.presentation().movementEntries,2);assert.equal(f.manager.presentation().movementLeaves,1);
});

test('movement1000 equality survives, strictcrossing undoes saved1000 independently of mark actor time',()=>{
  const f=fixture();f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(3)]});addMark(f);f.manager.advance(1,f.frame);f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[]});
  f.manager.advance(999,f.frame);assert.equal(f.manager.movementPercent(3),1000);f.manager.advance(0,f.frame);assert.equal(f.manager.movementPercent(3),1000);
  f.manager.advance(1,f.frame);assert.equal(f.manager.movementPercent(3),0);assert.deepEqual(f.manager.markState(2,1),{layers:1,elapsedActorMs:0});
});

test('provider geometry follows explicit current actor1 policy and uses native2D-first Sphere10000 rather than pure3D',()=>{
  const f=fixture();f.actors.get(3).positionRaw={x:0,y:100000,z:0};
  f.frame.auraCandidates=(sourceId,ownerId)=>({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(3,{resolvedOverlap:nativeArthurAuraSpherePairPrepared({auraCenter:f.actors.get(ownerId).positionRaw,targetCenter:f.actors.get(3).positionRaw,effectiveAuraRadiusRaw:10000,effectiveTargetRadiusRaw:400,installedTriggerKind:2,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true}).intersects})]});
  assert.deepEqual(addMark(f).find(e=>e.kind==='aura-query').acceptedTargetIds,[3]);f.actors.get(2).positionRaw.x=20000;
  assert.deepEqual(f.manager.advance(500,f.frame).find(e=>e.kind==='aura-query').acceptedTargetIds,[]);
});

test('chosen cleanup removes target-owned marks/actions and own movement without clearing other recipients prematurely',()=>{
  const f=fixture();f.setSelection({status:'prepared',selectionPolicy:'caller-selected',candidates:[candidate(1),candidate(3)]});addMark(f);f.manager.advance(1,f.frame);
  f.manager.removeTarget(2);assert.equal(f.manager.markState(2,1),undefined);assert.equal(f.manager.movementPercent(3),1000);
  f.manager.removeTarget(3);assert.equal(f.manager.movementPercent(3),0);assert.equal(f.manager.movementPercent(1),1000);
  f.manager.reset();assert.equal(f.manager.movementPercent(1),0);assert.equal(f.manager.presentation().pendingActions,0);
});

test('released pipeline may survive source death while target death cancels pending hurt by explicit browser policy',()=>{
  const f=fixture();addMark(f);f.actors.get(1).alive=false;assert.equal(completeTrigger(f).hurt.some(e=>e.kind==='damage'),true);
  f.manager.request(166130,1,2);f.manager.advance(1,f.frame);f.manager.advance(1,f.frame);f.actors.get(2).alive=false;
  assert.equal(f.manager.advance(1,f.frame).some(e=>e.kind==='damage'),false);
});

test('invalid input cannot mutate queued mark state',()=>{
  const f=fixture();for(const dt of [-1,.5,NaN,1001])assert.throws(()=>f.manager.advance(dt,f.frame),RangeError);
  assert.throws(()=>f.manager.request(166120,0,2),RangeError);assert.throws(()=>f.manager.request(166120,1,2,-1),RangeError);assert.equal(f.manager.presentation().pendingActions,0);
});
