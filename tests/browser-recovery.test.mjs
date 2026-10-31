import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{BrowserRecovery}from'./src/browser-recovery';export{nativeRecoverySelectionForPvp16Prepared}from'./src/native-recovery-selection';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{BrowserRecovery,nativeRecoverySelectionForPvp16Prepared}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(kind=0){
 const r=new BrowserRecovery(nativeRecoverySelectionForPvp16Prepared(20011,{actualListedPvp16MapAndUnchangedExtraFields:true,noSlotOverrideOrRemap:true}));
 const owner={maximumHp:7000,currentMana:100,maximumMana:640,resourceKind:kind},events=[];let live='hero@1';
 const host={getOwner:id=>id===live?owner:null,heal:(id,q)=>events.push({kind:'health',id,...q}),restoreMana:(id,q)=>{events.push({kind:'mana',id,...q});owner.currentMana=q.desiredMana;}};
 const tick=(delta=66)=>{r.advanceActions(delta,host);r.advanceActors(delta);};
 return{r,owner,events,host,tick,setLife:id=>live=id};
}
test('source root Tick0 starts cooldown while its nonimmediate child defers to the next Action pass',()=>{
 const f=fixture();assert.equal(f.r.accept('hero@1'),true);assert.equal(f.r.accept('hero@1'),false);assert.equal(f.r.inspect().cooldownMs,0);
 f.tick();assert.equal(f.events.length,0);assert.equal(f.r.inspect().effectMs,0);assert.equal(f.r.inspect().cooldownMs,59934);
 f.tick();assert.deepEqual(f.events.map(e=>[e.kind,e.phase,e.actionMs]),[['health',0,66],['mana',0,66]]);assert.equal(f.events[0].amount,106);assert.equal(f.events[1].desiredMana,132);
});
test('66ms source periodic clocks deliver five packets and no synthetic last packet on crossing4983',()=>{
 const f=fixture();f.r.accept('hero@1');for(let i=0;i<78;i++)f.tick();
 assert.deepEqual(f.events.filter(e=>e.kind==='health').map(e=>e.actionMs),[66,1056,2112,3168,4224]);assert.equal(f.owner.currentMana,260);
 assert.equal(f.r.inspect().effectMs,null);assert.equal(f.r.inspect().completedEffects,1);assert.equal(f.r.inspect().healthRequests,5);
});
test('whole Action equality5000 stays live while internal4983 event has already stopped',()=>{
 const f=fixture();f.r.accept('hero@1');f.tick();f.r.advanceActions(4983,f.host);assert.equal(f.events.filter(e=>e.kind==='health').length,2);
 f.r.advanceActions(17,f.host);assert.equal(f.r.inspect().effectMs,5000);assert.equal(f.events.length,4);
 f.r.advanceActions(0,f.host);assert.equal(f.r.inspect().effectMs,5000);f.r.advanceActions(1,f.host);assert.equal(f.r.inspect().effectMs,null);assert.equal(f.events.length,4);
});
test('coarse first child pass still has Enter but does not update past the internal event end',()=>{
 const f=fixture();f.r.accept('hero@1');f.tick();f.r.advanceActions(5000,f.host);
 assert.deepEqual(f.events.map(e=>[e.kind,e.phase]),[['health',0],['mana',0]]);assert.equal(f.r.inspect().effectMs,5000);
});
test('functional callbacks preserve authored health-track then mana-track traversal',()=>{
 const f=fixture();f.r.accept('hero@1');f.tick();f.r.advanceActions(1000,f.host);
 assert.deepEqual(f.events.map(e=>[e.kind,e.phase]),[['health',0],['health',1],['mana',0],['mana',1]]);
});
test('NoEnergy family rejects mana packets while the HP track continues',()=>{
 const f=fixture(1);f.r.accept('hero@1');for(let i=0;i<78;i++)f.tick();assert.equal(f.events.filter(e=>e.kind==='health').length,5);assert.equal(f.events.filter(e=>e.kind==='mana').length,0);assert.equal(f.owner.currentMana,100);
});
test('Actor cooldown and Action effect clocks advance independently and equality rearms',()=>{
 const f=fixture();f.r.accept('hero@1');f.tick();for(let i=0;i<5;i++)f.r.advanceActions(66,f.host);
 assert.equal(f.r.inspect().cooldownMs,59934);const effect=f.r.inspect().effectMs;
 f.r.advanceActors(59933);assert.equal(f.r.inspect().cooldownMs,1);assert.equal(f.r.canCast,false);assert.equal(f.r.inspect().effectMs,effect);
 f.r.advanceActors(1);assert.equal(f.r.canCast,true);assert.equal(f.r.inspect().cooldownMs,0);
});
test('owner death or replacement cancels old-life actions without clearing the running cooldown',()=>{
 const f=fixture();f.r.accept('hero@1');f.tick();f.tick();const count=f.events.length;f.setLife('hero@2');f.tick();
 assert.equal(f.events.length,count);assert.equal(f.r.inspect().effectMs,null);assert.equal(f.r.inspect().cancelled,1);assert.ok(f.r.inspect().cooldownMs>0);
 const pending=fixture();pending.r.accept('hero@1');pending.r.cancelForLife('hero@1');pending.tick();assert.equal(pending.r.inspect().cooldownStarts,0);assert.equal(pending.r.canCast,true);
});
test('admitted damage clear removes only the active effect and cannot refund or replay its root',()=>{
 const f=fixture();f.r.accept('hero@1');assert.equal(f.r.clearEffectForDamage('hero@1'),false);f.tick();
 assert.equal(f.r.clearEffectForDamage('other@1'),false);assert.equal(f.r.clearEffectForDamage('hero@1'),true);assert.equal(f.r.inspect().rootMs,66);
 assert.equal(f.r.inspect().cooldownMs,59934);for(let i=0;i<80;i++)f.tick();assert.equal(f.events.length,0);assert.equal(f.r.inspect().damageInterrupts,1);assert.equal(f.r.inspect().effectMs,null);assert.ok(f.r.inspect().cooldownMs>0);
});
