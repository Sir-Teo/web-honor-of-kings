import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createHash} from 'node:crypto';
import {assertImplementationSupersessions as verify} from './helpers/integration-history.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
async function fixture(body){
 const dir=await mkdtemp(join(tmpdir(),'hok-integration-chain-'));try{
  const target=join(dir,'game.ts'),oldPath=join(dir,'old.json'),middlePath=join(dir,'middle.json'),newPath=join(dir,'new.json');
  const old={role:'game',path:target,sha256:sha('old')},middle={...old,sha256:sha('middle')},current={...old,sha256:sha('current')};
  await writeFile(target,'current');
  const put=async(path,p)=>{const raw=JSON.stringify(p);await writeFile(path,raw);return sha(raw);};
  const oldSHA=await put(oldPath,{implementation:[old]});
  const mid={implementation:[middle],supersessions:[{path:target,historical:[{proofPath:oldPath,proofSha256:oldSHA,collection:'implementation',role:'game',sha256:old.sha256}],current:middle}]};
  const midSHA=await put(middlePath,mid);
  const next={implementation:[current],supersessions:[{path:target,historical:[{proofPath:middlePath,proofSha256:midSHA,collection:'implementation',role:'game',sha256:middle.sha256}],current}]};
  const nextSHA=await put(newPath,next);
  await body({target,oldPath,middlePath,newPath,old,middle,current,mid,next,put,
   input:{proofPath:oldPath,proofSha256:oldSHA,collection:'implementation',row:old,stages:[{proofPath:middlePath,proofSha256:midSHA},{proofPath:newPath,proofSha256:nextSHA}]}});
 }finally{await rm(dir,{recursive:true,force:true});}
}
test('explicit implementation chain authenticates two predecessor rows and actual final bytes',async()=>{
 await fixture(async f=>{assert.deepEqual(await verify(f.input),f.current);});
});
test('chain does not discover omitted stages, accept wrong digests or tolerate proof cycles',async()=>{
 await fixture(async f=>{
  await assert.rejects(()=>verify({...f.input,stages:f.input.stages.slice(0,1)}));
  await assert.rejects(()=>verify({...f.input,stages:[f.input.stages[1]]}),/predecessor/);
  await assert.rejects(()=>verify({...f.input,stages:[{...f.input.stages[0],proofSha256:'0'.repeat(64)}]}));
  await assert.rejects(()=>verify({...f.input,stages:[{proofPath:f.oldPath,proofSha256:f.input.proofSha256}]}),/cycle/);
 });
});
test('individually hash-authenticated successor still rejects mismatched predecessor collection/current row',async()=>{
 await fixture(async f=>{
  f.next.supersessions[0].historical[0].collection='historicalConsumersUnchanged';let digest=await f.put(f.newPath,f.next);
  await assert.rejects(()=>verify({...f.input,stages:[f.input.stages[0],{proofPath:f.newPath,proofSha256:digest}]}),/predecessor/);
  f.next.supersessions[0].historical[0].collection='implementation';f.next.supersessions[0].current={...f.current,sha256:sha('wrong')};digest=await f.put(f.newPath,f.next);
  await assert.rejects(()=>verify({...f.input,stages:[f.input.stages[0],{proofPath:f.newPath,proofSha256:digest}]}));
 });
});
test('declared unchanged supersession and duplicate target rows do not weaken current implementation checks',async()=>{
 await fixture(async f=>{
  f.next.supersessions[0].current=f.middle;f.next.implementation=[f.middle];let digest=await f.put(f.newPath,f.next);
  await assert.rejects(()=>verify({...f.input,stages:[f.input.stages[0],{proofPath:f.newPath,proofSha256:digest}]}),/must change/);
  f.next.supersessions[0].current=f.current;f.next.implementation=[f.current,f.current];digest=await f.put(f.newPath,f.next);
  await assert.rejects(()=>verify({...f.input,stages:[f.input.stages[0],{proofPath:f.newPath,proofSha256:digest}]}));
 });
});
