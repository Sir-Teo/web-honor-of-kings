import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const{NativeBtUpdateClock}=await compileSimulation("export{NativeBtUpdateClock}from'./native-bt-update-clock';");
const p=JSON.parse(await readFile('public/reference/native-minion-behavior/bt-clock.json','utf8'));
test('all31 lane row inputs select period20 under the bound original update/gate/step/post consumers',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 const behavior=JSON.parse(await readFile('public/reference/native-minion-behavior/profile.json','utf8'));assert.equal(Object.keys(p.units).length,31);
 for(const [key,unit]of Object.entries(p.units)){const row=Buffer.from(behavior.actors[key].sourceRowBytesHex,'hex');assert.equal(sha(row),unit.sourceRowSha256);
  assert.equal(unit.scheduler101,row[0x101]);assert.equal(unit.monsterTypeCD,row[0xcd]);assert.equal(unit.soldierTypeCE,row[0xce]);assert.equal(unit.attackSpeedTypeCF,row[0xcf]);
  assert.equal(unit.scheduler101,0);assert.equal(unit.monsterTypeCD,1);assert.equal(unit.attackSpeedTypeCF,1);assert.ok([1,2,3].includes(unit.soldierTypeCE));assert.equal(unit.selectedPeriodOffset,0x20);
 }
 assert.deepEqual(p.gateBinding,behavior.methodBindings.CanUpdateCurFrame);
 assert.deepEqual(p.dispatch,{'0x4acf990':'0x2d1acd4','0x4a901c8':'0x27e06d8','0x4acfc60':'0x2d1cf30','0x4bd6dd0':'0x40a3ffc'});
 for(const c of p.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(sha(bytes),c.sha256);assert.equal(bytes.length,c.length);}
 assert.equal(p.code.find(c=>c.rva==='0x27e06d8').length,0x44); // Includes the final RET after D8 increment.
 assert.match(p.contract.stubs.find(s=>s.startsWith('Virtual78')),/no XML\/composite/);
});
test('the clock matches1204 composed native agent updates and1168 native gate calls including every intermediate phase',()=>{
 assert.equal(p.fixtures.length,46);let updates=0,steps=0,gates=0;
 for(const f of p.fixtures){const initial=f.initial,clock=new NativeBtUpdateClock(initial.currentD8,initial.lastE4,initial.admitted105);
  for(const s of f.steps){updates++;assert.deepEqual(clock.inspect(),s.before);
   for(const gate of s.gates){gates++;assert.equal(clock.canUpdate(gate.period),gate.result);assert.deepEqual(clock.inspect(),gate.state);}
   if(s.treeCalls){steps++;clock.finishTreeStep();}
   if(s.postCalls){assert.deepEqual(clock.inspect(),s.postEntry);clock.finishAgentUpdate();}
   assert.deepEqual(clock.inspect(),s.after,JSON.stringify({unit:f.unitKey,frame:s.frame}));
  }
 }
 assert.equal(updates,1204);assert.equal(steps,1088);assert.equal(gates,1168);
});
test('gate3 admits at completed steps4/8/12 rather than every third logical/render frame',()=>{
 const f=p.fixtures[0];assert.equal(f.outerPeriod,1);assert.deepEqual(f.gatePeriods,[3]);
 assert.deepEqual(f.steps.flatMap((s,i)=>s.gates[0].result?[i+1]:[]),[4,8,12,16,20,24,28,32]);
 for(const i of [3,7,11]){const s=f.steps[i];assert.equal(s.gates[0].state.currentD8,i);assert.equal(s.postEntry.currentD8,i+1);assert.equal(s.after.lastE4,i+1);assert.equal(s.after.admitted105,false);}
});
test('repeated gates in one tree call share the same counter and retain successful105 through a later failure',()=>{
 const repeated=p.fixtures.find(f=>JSON.stringify(f.gatePeriods)==='[3,3]');
 for(const s of repeated.steps){assert.equal(s.gates[0].result,s.gates[1].result);assert.equal(s.gates[0].state.currentD8,s.gates[1].state.currentD8);}
 const mixed=p.fixtures.find(f=>JSON.stringify(f.gatePeriods)==='[3,0,5]').steps[0];
 assert.deepEqual(mixed.gates.map(g=>g.result),[false,true,false]);assert.equal(mixed.gates[2].state.admitted105,true);
 assert.deepEqual(mixed.after,{currentD8:1,lastE4:1,admitted105:false});
});
test('outer period20 staggering, force persistence, disabled admission and zero-divisor behavior remain distinct from D8',()=>{
 let zeroSkipped=0,forced=0;
 for(const f of p.fixtures){let force=false;
  for(let i=0;i<f.frames.length;i++){const input=f.frames[i],s=f.steps[i];force=input.force??force;
   const enabled=!input.disabled&&input.enabled!==false,total=(f.actorId+input.frame)>>>0,remainder=f.outerPeriod?total%f.outerPeriod:total;
   const step=enabled&&input.valid!==false&&(force||remainder===0);
   assert.equal(s.treeCalls,Number(step));assert.equal(s.postCalls,Number(enabled));
   if(!f.outerPeriod&&!step)zeroSkipped++;if(force&&step&&remainder!==0)forced++;
   if(enabled)force=false;assert.equal(s.forceAfter,force);
  }
 }
 assert.ok(zeroSkipped>0);assert.ok(forced>0);
 const stale=p.fixtures.at(-1).steps[0];assert.equal(stale.treeCalls,0);assert.equal(stale.postCalls,1);
 assert.deepEqual(stale.before,{currentD8:7,lastE4:2,admitted105:true});assert.deepEqual(stale.after,{currentD8:7,lastE4:7,admitted105:false});assert.equal(stale.forceAfter,false);
});
test('uint32 wrap commits zero after an admitted completed step and nonrunning reselection stays a declared producer',()=>{
 assert.ok(p.fixtures.some(f=>f.steps.some(s=>s.before.currentD8===0xffffffff&&s.treeCalls&&s.after.currentD8===0&&s.after.lastE4===0)));
 for(const f of p.fixtures.filter(f=>f.treeStatus!==3))for(const s of f.steps)assert.equal(s.resourceReselections,s.treeCalls);
 assert.ok(p.limits.some(s=>s.includes('Nonrunning resource selection is a recording stub')));
 const clock=new NativeBtUpdateClock();assert.throws(()=>clock.canUpdate(-1),RangeError);assert.deepEqual(clock.inspect(),{currentD8:0,lastE4:0,admitted105:false});
});
