import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const built=await build({stdin:{contents:"export * from './src/browser-flash';export * from './src/browser-flash-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{BrowserFlash,nativeFlashCooldownStepPrepared:step,BROWSER_FLASH_PROFILE:P}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(){
 const f=new BrowserFlash({skillId:80115,logicSlot:6,configuredCooldownMs:120000}),calls=[];let owner='hero@1';
 const host={isLiveOwner:id=>id===owner,enterMove:(id,dir)=>{calls.push(['enter',f.inspect().rootMs]);return{id,dir};},updateMove:(_id,_move,time)=>calls.push(['update',time]),leaveMove:(_id,_move,time)=>calls.push(['leave',time])};
 return{f,calls,host,setOwner:id=>owner=id};
}
test('Flash clock profile pins source timing and retains explicit browser slot/world policies',()=>{
 for(const d of P.dependencies)assert.equal(createHash('sha256').update(readFileSync('public'+d.url)).digest('hex'),d.sha256,d.url);
 assert.deepEqual([P.skillId,P.logicSlot,P.configuredCooldownMs,P.rootDurationMs,P.moveDurationMs],[80115,6,120000,200,100]);
 assert.match(P.policies.selection,/native active-slot installation remains unobserved/);assert.match(P.policies.world,/both captured/);
});
test('Flash event clock matches each original native duration callback fixture',()=>{
 const native=JSON.parse(readFileSync('public/reference/native-combat/flash-lifecycle.json'));
 for(const n of native.durationFixtures){
  const x=fixture();x.f.accept('hero@1',[1000,0,0]);
  if(n.preparedActive){x.f.advanceActions(1,x.host);x.calls.length=0;x.f.advanceActions(n.currentMs-1,x.host);}
  else x.f.advanceActions(n.currentMs,x.host);
  assert.deepEqual(x.calls,n.events,JSON.stringify(n));
 }
});
test('first positive tick starts cached120s cooldown; Actor time is independent of the200ms root',()=>{
 const x=fixture();assert.equal(x.f.accept('hero@1',[1000,0,0]),true);assert.equal(x.f.accept('hero@1',[0,0,1000]),false);assert.equal(x.f.inspect().cooldownMs,0);
 x.f.advanceActions(0,x.host);assert.equal(x.calls.length,0);x.f.advanceActions(66,x.host);assert.equal(x.f.inspect().cooldownMs,120000);assert.equal(x.f.inspect().cooldownStarts,1);
 x.f.advanceActors(66);assert.equal(x.f.inspect().cooldownMs,119934);x.f.advanceActions(134,x.host);assert.equal(x.f.inspect().rootMs,200);assert.equal(x.f.inspect().moveLeaves,1);
 x.f.advanceActions(1,x.host);assert.equal(x.f.inspect().rootMs,null);assert.equal(x.f.inspect().cooldownMs,119934);assert.equal(x.f.canCast,false);
 x.f.advanceActors(119933);assert.equal(x.f.canCast,false);x.f.advanceActors(1);assert.equal(x.f.canCast,true);assert.equal(x.f.accept('hero@1',[0,0,1000]),true);
});
test('Flash nonbasic countdown matches all12 original native effective-delta fixtures',()=>{
 const p=JSON.parse(readFileSync('public/reference/native-combat/flash-cooldown.json'));assert.equal(p.countdownFixtures.length,12);
 for(const f of p.countdownFixtures)assert.deepEqual(step({remainingMs:f.before.remainingMs,ready:f.before.ready},f.deltaMs,f.slotIndex),{remainingMs:f.after.remainingMs,ready:f.after.ready});
});
test('coarse first pass preserves Enter-plus-Leave and owner replacement cancels old-life callbacks',()=>{
 const x=fixture();x.f.accept('hero@1',[1000,0,0]);x.f.advanceActions(1000,x.host);assert.deepEqual(x.calls,[['enter',200],['leave',200]]);assert.equal(x.f.inspect().completedRoots,1);
 const a=fixture();a.f.accept('hero@1',[1000,0,0]);a.setOwner('hero@2');a.f.advanceActions(66,a.host);assert.deepEqual(a.calls,[]);assert.equal(a.f.inspect().cooldownStarts,0);
 const b=fixture();b.f.accept('hero@1',[1000,0,0]);b.f.advanceActions(66,b.host);b.setOwner('hero@2');b.f.advanceActions(66,b.host);assert.equal(b.f.inspect().moveLeaves,0);assert.equal(b.f.inspect().cancelled,1);b.f.advanceActors(1000);assert.equal(b.f.inspect().cooldownMs,119000);
});
test('Flash rejects unknown clock/slot/raw-direction inputs before callbacks',()=>{
 const x=fixture();for(const n of [-1,.5,Infinity,2147483648])assert.throws(()=>x.f.advanceActions(n,x.host),RangeError);
 assert.throws(()=>x.f.accept('hero@1',[NaN,0,0]),RangeError);assert.throws(()=>x.f.accept('',[1,0,0]),RangeError);
 assert.throws(()=>new BrowserFlash({skillId:80115,logicSlot:9,configuredCooldownMs:120000}),RangeError);
 assert.throws(()=>step({remainingMs:1,ready:false},1,5),RangeError);
});
