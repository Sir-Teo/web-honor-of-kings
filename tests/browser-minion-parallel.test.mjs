import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const{nativeMinionParallel}=await compileSimulation("export{nativeMinionParallel}from'./native-minion-parallel';");
const p=JSON.parse(await readFile('public/reference/native-minion-behavior/parallel.json','utf8'));
function run(before,updates,write=true){
 const statuses=[...before],calls=[];
 const result=nativeMinionParallel({status(i){calls.push({kind:'status',index:i,value:statuses[i]});return statuses[i];},
  update(i){calls.push({kind:'update',index:i});if(write)statuses[i]=updates[i];return updates[i];},abort(i){calls.push({kind:'abort',index:i});}});
 return{status:result,calls,childStatuses:statuses};
}
test('the selected normal tree binds its sole Parallel node, enum consumers and original task/kernel/status bytes',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of p.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256);}
 assert.equal(Buffer.from(p.className.bytesHex,'hex').toString(),'Parallel\0');
 assert.deepEqual(p.authoredNode.children,['3','29']);assert.deepEqual(p.authoredNode.fields,{failure:0,success:1,exit:1,childFinish:1});
 assert.equal(p.dispatch['0x4a7a040'],'0x266fd90');assert.equal(p.dispatch['0x4a79728'],'0x26698b8');assert.equal(p.dispatch['0x4a78b98'],'0x2662bdc');
 assert.equal(p.enumFixtures.length,16);for(const e of p.enumFixtures){assert.equal(e.fields.failure,Number(e.properties.FailurePolicy==='FAIL_ON_ALL'));assert.equal(e.fields.success,Number(e.properties.SuccessPolicy==='SUCCEED_ON_ALL'));assert.equal(e.fields.exit,Number(e.properties.ExitPolicy==='EXIT_ABORT_RUNNINGSIBLINGS'));assert.equal(e.fields.childFinish,Number(e.properties.ChildFinishPolicy==='CHILDFINISH_LOOP'));}
 for(const l of p.enumLiterals)assert.equal(Buffer.from(l.bytesHex,'hex').toString(),l.value+'\0');
 assert.match(p.contract.enum,/Complete property-key selection\/XML parsing is not executed/);
});
test('263 original Parallel executions match every callback, result and owner-supplied child status',()=>{
 assert.equal(p.fixtures.length,263);
 for(const f of p.fixtures)assert.deepEqual(run(f.before,f.updates,f.writeStatus),f.output,JSON.stringify(f));
 assert.equal(new Set(p.fixtures.slice(0,256).map(f=>JSON.stringify([f.before,f.updates]))).size,256);
});
test('pursuit failure still precedes attack work before a terminal running-sibling abort',()=>{
 let target=99;const statuses=[3,3],events=[];
 const result=nativeMinionParallel({status(i){return statuses[i];},update(i){
  events.push('update'+i);if(i===0){target=0;statuses[0]=2;return 2;}
  assert.equal(target,0);return 3;
 },abort(i){events.push('abort'+i);}});
 assert.equal(result,2);assert.deepEqual(events,['update0','update1','abort1']);
 const f=p.fixtures.find(f=>f.before.every(v=>v===3)&&f.updates[0]===2&&f.updates[1]===3&&f.incoming===3);
 assert.equal(f.output.status,2);assert.deepEqual(f.output.calls.filter(c=>c.kind!=='status'),[{kind:'update',index:0},{kind:'update',index:1},{kind:'abort',index:1}]);
});
test('LOOP requests another update for a completed pursuit child while its attack sibling remains running',()=>{
 const first=run([0,0],[1,3]),second=run(first.childStatuses,[1,1]);
 assert.equal(first.status,3);assert.equal(second.status,1);
 for(const output of [first,second])assert.deepEqual(output.calls.filter(c=>c.kind==='update').map(c=>c.index),[0,1]);
 for(const [before,updates,output]of [[[0,0],[1,3],first],[[1,3],[1,1],second]]){
  const native=p.fixtures.find(f=>JSON.stringify(f.before)===JSON.stringify(before)&&JSON.stringify(f.updates)===JSON.stringify(updates));assert.deepEqual(output,native.output);
 }
});
test('abort requests reread stored status and do not imply recursive Action cleanup or rewrite it',()=>{
 const stillRunning=run([3,3],[2,1],false);assert.deepEqual(stillRunning.childStatuses,[3,3]);assert.deepEqual(stillRunning.calls.filter(c=>c.kind==='abort').map(c=>c.index),[0,1]);
 const storedFinished=run([1,2],[2,3],false);assert.equal(storedFinished.status,2);assert.deepEqual(storedFinished.calls.filter(c=>c.kind==='abort'),[]);
 assert.ok(p.limits.some(s=>s.includes('No full minion tree')));
});
test('the task forwarding ignores incoming status while INVALID returned values leave aggregate flags unchanged',()=>{
 const all=p.fixtures.filter(f=>JSON.stringify(f.before)==='[3,3]'&&JSON.stringify(f.updates)==='[2,3]'&&f.writeStatus);
 assert.deepEqual([...new Set(all.map(f=>f.incoming))].sort(),[0,1,2,3]);for(const f of all)assert.equal(f.output.status,2);
 assert.equal(run([0,0],[0,0]).status,1);assert.equal(run([0,0],[0,3]).status,3);assert.equal(run([0,0],[0,2]).status,2);
});
