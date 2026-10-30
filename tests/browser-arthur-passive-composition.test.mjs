import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/browser-arthur-passive';export * from './src/native-arthur-passive-delivery';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const admission={actualActorRootSkillHolderUpdate:true,selectedUnremapped16600_16610_16620InstalledInThatOrder:true,originalEmptyConditionsAndLiteralParameters:true,validOwnerAndSuccessfulOriginalProgramDelivery:true,noPerInstanceParameterMutationOrExternalReinit:true};
/** Explicit browser policy for these tests: actor delivery precedes the AGE
 * snapshot; an already installed action manager keeps advancing while dead.
 * Final HP acceptance below is a test caller policy, not a source HP claim. */
function installed({property5Delta=160,property15Delta=0}={}){
 const h={manager:new api.BrowserArthurPassive(7),delivery:api.createNativeArthurPassiveDeliveryState(),stats:{property5Delta,property15Delta},controllerState:0,hp:800,maxHp:1000};
 h.provider={resolveSelf:id=>{assert.equal(id,7);return {...h.stats};}};
 h.step=(actorDelta,actionDelta=actorDelta,fullFrame=actionDelta)=>{const r=api.advanceNativeArthurPassiveDeliveryPrepared(h.delivery,actorDelta,h.controllerState,admission);h.delivery=r.state;for(const id of r.passivePrograms)h.manager.requestPassiveProgram(id,true);const events=h.manager.advance(actionDelta,fullFrame,h.provider);return{programs:r.passivePrograms,events,heals:events.filter(e=>e.kind==='heal-request')};};
 h.apply=(heals)=>{for(const e of heals)if(h.controllerState!==1)h.hp=Math.min(h.maxHp,h.hp+e.rawAmount);};return h;
}
test('first zero-delta actor delivery queues three non-immediate roots, then positive Tick0 creates only admitted heals',()=>{
 const h=installed({property15Delta:-1});let r=h.step(0);assert.deepEqual(r.programs,[16600,16610,16620]);assert.deepEqual(r.events,[]);assert.equal(h.manager.presentation().pendingActions,3);
 r=h.step(0);assert.deepEqual(r.programs,[]);assert.deepEqual(r.events,[]);assert.equal(h.manager.presentation().pendingActions,3);
 r=h.step(1);assert.deepEqual(r.programs,[]);assert.deepEqual(r.heals.map(e=>[e.combineId,e.phase,e.rawAmount,e.actionMs]),[[166900,0,104,1],[166920,0,104,1]]);assert.equal(h.manager.presentation().activeBaseContexts,1);assert.equal(h.manager.presentation().activeBoostContexts,1);
});
test('source CD500 readmission composes with rule3 parent replacement and rule1 boost rejection',()=>{
 const h=installed({property15Delta:-1});let r=h.step(1);assert.equal(r.heals.length,2);
 r=h.step(499);assert.deepEqual(r.programs,[]);assert.equal(r.heals.length,0);
 r=h.step(1);assert.deepEqual(r.programs,[16610]);assert.deepEqual(r.events.filter(e=>e.kind==='context-request').map(e=>[e.combineId,e.admitted]),[[166910,true],[166920,false]]);assert.deepEqual(r.heals,[]);assert.equal(h.manager.presentation().activeBoostContexts,1);
});
test('discrete base periodic and short boost expiry compose with actor requests without permanent double healing',()=>{
 const h=installed({property15Delta:-1});const history=[h.step(1),h.step(499),h.step(500),h.step(500),h.step(500)];
 assert.deepEqual(history.map(r=>r.heals.map(e=>[e.combineId,e.phase])),[[[166900,0],[166920,0]],[],[],[],[[166900,1],[166920,0]]]);
 assert.deepEqual(history.at(-1).programs,[16610]);assert.deepEqual(h.step(1).programs,[16620]);assert.equal(h.manager.presentation().activeBaseContexts,1);assert.equal(h.manager.presentation().activeBoostContexts,1);
});
test('net Property15 sign controls boost/remove, and Property5 delta controls raw baseline independently of maxHP',()=>{
 const h=installed({property15Delta:-1});let r=h.step(1);assert.deepEqual(r.heals.map(e=>e.rawAmount),[104,104]);
 // Positive net speed can coexist with a separate slow status in the caller.
 h.stats.property15Delta=25;r=h.step(66);assert.ok(r.events.some(e=>e.kind==='remove-request'&&e.combineId===166920));assert.equal(h.manager.presentation().activeBoostContexts,0);
 r=h.step(434);assert.deepEqual(r.programs,[16610]);assert.equal(r.heals.length,0);assert.ok(r.events.some(e=>e.kind==='context-request'&&e.combineId===166910));assert.ok(!r.events.some(e=>e.kind==='context-request'&&e.combineId===166920));
 h.stats.property5Delta=4000;h.maxHp=50000;r=h.step(1500);assert.deepEqual(r.heals.filter(e=>e.combineId===166900).map(e=>e.rawAmount),[200]);
});
test('dead timed delivery freezes but existing base can request; caller explicitly rejects dead HP and caps live HP',()=>{
 const h=installed();let r=h.step(1);assert.deepEqual(r.heals.map(e=>e.rawAmount),[104]);h.apply(r.heals);assert.equal(h.hp,904);
 h.controllerState=1;h.hp=0;r=h.step(2000);assert.deepEqual(r.programs,[]);assert.equal(h.delivery.timed[16610].remainingMs,500);assert.deepEqual(r.heals.map(e=>[e.combineId,e.phase]),[[166900,1]]);h.apply(r.heals);assert.equal(h.hp,0);
 h.controllerState=0;h.hp=990;r=h.step(499);assert.deepEqual(r.programs,[]);assert.equal(h.manager.presentation().activeBaseContexts,1);
 r=h.step(1);assert.deepEqual(r.programs,[16610]);assert.deepEqual(r.heals,[]);assert.equal(h.delivery.baseDeliveredCount,1);
 r=h.step(1500);assert.deepEqual(r.heals.map(e=>e.combineId),[166900]);h.apply(r.heals);assert.equal(h.hp,1000);
});
test('first dead pass still requests base once while timed programs wait for a live update',()=>{
 const h=installed();h.controllerState=1;let r=h.step(0);assert.deepEqual(r.programs,[16600]);assert.deepEqual(r.heals,[]);
 r=h.step(1);assert.deepEqual(r.programs,[]);assert.deepEqual(r.heals.map(e=>e.combineId),[166900]);
 h.controllerState=0;r=h.step(0);assert.deepEqual(r.programs,[16610,16620]);assert.deepEqual(r.heals,[]);assert.equal(h.delivery.baseDeliveredCount,1);
});
test('actor eligibility does not replace action delta or full-frame child startup timing',()=>{
 const h=installed({property15Delta:-1});let r=h.step(1,1,0);assert.deepEqual(r.programs,[16600,16610,16620]);assert.deepEqual(r.heals,[]);assert.equal(h.manager.presentation().activeBaseContexts,1);assert.equal(h.manager.presentation().activeBoostContexts,0);
 r=h.step(0,1,37);assert.deepEqual(r.programs,[]);assert.deepEqual(r.heals.map(e=>[e.combineId,e.actionMs]),[[166900,1],[166920,37]]);assert.equal(h.delivery.timed[16610].remainingMs,500);assert.equal(h.delivery.timed[16620].remainingMs,2000);
});
