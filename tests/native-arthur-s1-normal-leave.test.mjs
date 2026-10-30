import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
test('source ordinary charged leave gate skips forced worker for selected false default',async()=>{
 const bytes=await readFile('public/reference/native-combat/arthur-s1-normal-leave.json'),p=JSON.parse(bytes);
 assert.equal(sha(bytes),'06336ca31dcda86f9db4fbcf1b95b08d30904b9783f128d0a743fced45647e82');
 for(const [path,hash] of Object.entries(p.dependencies))assert.equal(sha(await readFile(path)),hash,path);
 assert.equal(p.emulation.targetInvocations,0);
 const [off,on]=p.emulation.fixtures;
 assert.equal(off.bTriggerWhenLeave,false);assert.deepEqual(off.workerCalls,[]);
 assert.equal(on.bTriggerWhenLeave,true);assert.equal(on.workerCalls.length,1);assert.equal(on.workerCalls[0].forceLeaveArgument,1);
 for(const q of [off,on]){assert.equal(q.ordinaryContextD0,0);assert.equal(q.fieldReferenceFlags2c3,0);assert.equal(q.stoppedBeforeFurtherCleanup,true);}
 assert.ok(p.limitations.some(x=>x.includes('before further cleanup')));
});
