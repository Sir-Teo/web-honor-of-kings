import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const result=await build({entryPoints:['src/native-kill-queue-policy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-kill-notify/queue-policy.json'),proof=JSON.parse(bytes);
const input=(adapterKey,nativeId=2)=>({adapterKey,nativeId,payload:{event:adapterKey}});
const append=(pending,key,nativeId=2)=>api.enqueueNativeKillPending(pending,input(key,nativeId));
test('source queue proof binds table, native fields, generic removal and selected branch instructions',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.nativeKillQueuePolicy.proofSha256);
 assert.equal(proof.sourcePriorityTable.nativeId,302);assert.equal(proof.sourcePriorityTable.fullResidentEquality,true);
 assert.equal(proof.configBusyThreshold,3);
 assert.deepEqual(proof.selectedRows.map(r=>[r.nativeId,r.sourceRow.bPriority,r.sourceRow.iAnimationTime,r.sourceRow.dwSpeed,r.sourceRow.bIsTopQueue]),[[1,78,2250,700,0],[2,60,2250,700,0]]);
 const fields=proof.registeredFields.find(t=>t.name==='CNotifyMgr').fields;
 assert.equal(fields.find(f=>f.name==='m_notifys').offset,8);assert.equal(fields.find(f=>f.name==='m_curNotify').offset,24);
 const lines=proof.methods.flatMap(m=>m.assembly);
 for(const line of ['63c223c: cset w0, lo','63bd150: b.eq #0x63bd5a8','63bd5f0: mov w2, #-1','5dd13e0: b.eq #0x5dd135c','5dd142c: b.eq #0x5dd135c','5dd27bc: mov w20, #1','5dd2914: strb w22, [x0, #0x1c]','5dd0f1c: mov w1, wzr'])assert.ok(lines.includes(line));
 const remove=proof.genericListOperations.find(r=>r.slotRva==='0xebdaab0');
 assert.equal(remove.targetRva,'0xb7bcca8');assert.ok(remove.assembly.includes('b7bcce4: str w8, [x19, #0x10]'));assert.ok(remove.assembly.includes('b7bcd28: str xzr, [x8, #0x18]'));
});
test('selected ordinary and firstblood append in arrival order despite distinct priorities',()=>{
 let pending=[];
 for(const [key,id]of[['A',2],['B',1],['C',2]]){
  const before=structuredClone(pending),output=append(pending,key,id);assert.deepEqual(pending,before);pending=output.pending;
  assert.deepEqual(output.compressedAdapterKeys,[]);
 }
 assert.deepEqual(pending.map(x=>x.adapterKey),['A','B','C']);assert.deepEqual(pending.map(x=>x.durationMs),[2250,2250,2250]);
 assert.deepEqual(pending.map(x=>x.isChangeDuration),[false,false,false]);
});
test('compression after the fourth pending insertion protects the next pending adapter, once per item',()=>{
 let pending=[];for(const key of['A','B','C'])pending=append(pending,key).pending;
 const fourth=append(pending,'D');assert.deepEqual(fourth.compressedAdapterKeys,['B','C','D']);
 assert.deepEqual(fourth.pending.map(x=>[x.adapterKey,x.durationMs,x.isChangeDuration]),[['A',2250,false],['B',1575,true],['C',1575,true],['D',1575,true]]);
 const fifth=append(fourth.pending,'E');assert.deepEqual(fifth.compressedAdapterKeys,['E']);assert.equal(fifth.pending[1].durationMs,1575);
 assert.equal(fourth.pending.length,4);assert.equal(fifth.pending.length,5);
});
test('pop removes pending zero; an active adapter and clock remain separate, and pop does not compress',()=>{
 let pending=[];for(const key of['A','B','C'])pending=append(pending,key).pending;
 const popped=api.popNativeKillPending(pending),active=popped.item;
 assert.equal(active.adapterKey,'A');assert.equal(active.durationMs,2250);assert.deepEqual(popped.pending.map(x=>x.adapterKey),['B','C']);
 pending=append(popped.pending,'D').pending;assert.ok(pending.every(x=>x.durationMs===2250));
 const output=append(pending,'E');assert.deepEqual(output.compressedAdapterKeys,['C','D','E']);
 assert.equal(output.pending[0].adapterKey,'B');assert.equal(output.pending[0].durationMs,2250);
 assert.equal(active.durationMs,2250);assert.equal(active.isChangeDuration,false);
 assert.deepEqual(api.popNativeKillPending([]),{item:undefined,pending:[]});
 let long=[];for(let i=0;i<12;i++)long=append(long,String(i)).pending;assert.equal(long.length,12);
});
test('same-type/firstblood protection and last eligible merge candidate follow exact source guards',()=>{
 const source=[{adapterKey:'first',notifyType:0,killType:1,playerId:7},{adapterKey:'normal',notifyType:0,killType:2,playerId:7}];
 assert.equal(api.findNativeKillCombineCandidate(source,2,7),undefined);
 assert.equal(api.findNativeKillCombineCandidate(source,1,7),undefined);
 const eligibleHighlight=[{adapterKey:'highlight',notifyType:1,killType:0,playerId:7}];
 assert.deepEqual(api.findNativeKillCombineCandidate(eligibleHighlight,2,7),{physicalIndex:0,killNotifyTypeIndex:-1});
 const mixed=[{adapterKey:'highlight',notifyType:1,killType:99,playerId:8},{adapterKey:'double',notifyType:0,killType:3,playerId:7},...source];
 assert.deepEqual(api.findNativeKillCombineCandidate(mixed,4,7),{physicalIndex:3,killNotifyTypeIndex:2});
 assert.deepEqual(api.findNativeKillCombineCandidate(mixed,4,7,'normal'),{physicalIndex:1,killNotifyTypeIndex:0});
 assert.equal(api.findNativeKillCombineCandidate(mixed,4,9),undefined);
 assert.equal(api.findNativeKillCombineCandidate([{adapterKey:'triple',notifyType:0,killType:4,playerId:7}],5,7),undefined);
 assert.deepEqual(api.findNativeKillCombineCandidate([{adapterKey:'quadra',notifyType:0,killType:5,playerId:7}],6,7),{physicalIndex:0,killNotifyTypeIndex:0});
});
test('manager insertion uses matching NotifyType ordinal rather than numeric priority or physical index',()=>{
 const pending=[{notifyType:1},{notifyType:0},{notifyType:1},{notifyType:0}];
 assert.equal(api.nativeNotifyManagerInsertionIndex(pending,0,-1),4);
 assert.equal(api.nativeNotifyManagerInsertionIndex(pending,0,0),1);
 assert.equal(api.nativeNotifyManagerInsertionIndex(pending,0,1),3);
 assert.equal(api.nativeNotifyManagerInsertionIndex(pending,0,2),4);
 assert.equal(api.nativeNotifyManagerInsertionIndex(pending,1,1),2);
 assert.equal(api.nativeNotifyManagerInsertionIndex([],0,0),0);
 assert.throws(()=>append([],'unsupported',3),RangeError);
});
