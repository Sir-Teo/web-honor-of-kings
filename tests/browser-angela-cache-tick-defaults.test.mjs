import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const {BrowserAngelaInputCache}=await compileSimulation("export*from'./browser-angela-input-cache';");
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-cache-tick-defaults.json','utf8'));
const defaults={targetId:-1,useSkillFlag:0,excuteRotation:false,excuteMoveCmd:true,excuteCommonAtk:false,onlyExecImmediateSkill:false,useChargingCache:false,dynamicMask:0};
const sha=b=>createHash('sha256').update(b).digest('hex'),pointer=b=>b.readBigUInt64LE()&0x00ffffffffffffffn;
test('typed cache Tick defaults bind exact source bodies, generators and dependencies',async()=>{
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256,c.name);}
 assert.equal(proof.pointerJoins['0x4a9fb30'],'0x28e9d38');assert.equal(proof.pointerJoins['0x49fec00'],'0x28e9d7c');
});
test('historical typed registry names and complete maker bytes authenticate the selected constructor',()=>{
 const cap=proof.typedMakerCapture,s=cap.summary,records=new Map(cap.retained.map(r=>[r.name,Buffer.from(r.bytesHex,'hex')]));assert.equal(s.stableUsedBytes,true);assert.equal(s.usedMappingsEqual,true);assert.deepEqual(s.changedRanges,[]);
 for(const r of cap.retained){const b=Buffer.from(r.bytesHex,'hex');assert.equal(b.length,r.receipt.length);assert.equal(sha(b),r.receipt.sha256,r.name);}
 const header=records.get('class-registry-header'),count=header.readUInt32LE(28),base=BigInt(s.bias);
 for(const c of s.classes){
  const head=records.get(c.name+'-descriptor'),name=records.get(c.name+'-name').toString('utf8').split('\0')[0],makers=records.get(c.name+'-makers150-168');assert.equal(name,c.name);assert.equal(head.readUInt32LE(24),Number(BigInt(c.hash)));
  assert.deepEqual([0,8,16,24].map(o=>{const p=pointer(makers.subarray(o));return p?'0x'+(p-base).toString(16):null;}),c.makers);
  let lo=0,hi=count,found=false;
  for(const index of c.registryPath){assert.equal(index,(lo+hi)>>>1);const row=records.get('registry-row-'+index),key=row.readUInt32LE(),want=Number(BigInt(c.hash));if(key>want)hi=index;else if(key<want)lo=index+1;else{assert.equal(pointer(row.subarray(8)),BigInt(c.descriptor));found=true;break;}}
  assert.equal(found,true);
 }
 assert.deepEqual(s.classes.find(c=>c.name==='AGETemplate::SkillUseCacheTick').makers,['0x28e9d44','0x28e9d5c',null,null]);
});
test('original own stores enable movement only and leave following poison unclaimed',()=>{
 assert.deepEqual(proof.defaults,defaults);assert.deepEqual(proof.ownDerivedStores.fields,defaults);assert.equal(proof.ownDerivedStores.relative48Through55BytesHex,'ffffffff00000000000100000000');assert.equal(proof.ownDerivedStores.followingPoisonUntouched,true);
 for(const {track}of proof.roots)assert.deepEqual(track.events[0].properties.map(p=>[p.name,p.value]),[['targetId',0]]);
});
for(const f of proof.fixtures)test(`actual default Tick root${f.skillId} ${f.kind} matches the browser skill-only cache`,()=>{
 assert.deepEqual(f.constructor.fields,defaults);assert.equal(f.constructor.compiledVtable,'0x4664fc8');assert.equal(f.constructor.dynamicMaskRelativeOffset,0x55);assert.equal(f.constructor.calls.length,3);assert.ok(f.constructor.calls.every(c=>c.kind==='identity-constructor-relocation-endpoint'));
 assert.deepEqual(f.sourceOverrides,{targetId:0});assert.deepEqual(f.effectiveFields,{...defaults,targetId:0});assert.deepEqual(f.nativeCalls,[{kind:'native-cache-use',flags:[0,1,0,0,0]}]);
 const cache=new BrowserAngelaInputCache(),slot=f.skillId===14210?2:1,replayed=[];cache.enter(f.skillId,66);if(f.kind!=='empty')cache.store({slot},132);cache.leave();
 const outcome=cache.consume(f.skillId===14210?396:330,()=>f.kind!=='unready',frame=>{replayed.push(frame.slot);return f.kind!=='rejected';});
 assert.equal(outcome,{empty:'empty',ready:'accepted',unready:'unready',rejected:'rejected'}[f.kind]);assert.deepEqual(cache.inspect().frames.map(f=>f.slot),f.after.slots);assert.deepEqual(replayed,f.controllerCalls.filter(c=>c.kind==='controller-replay').map(c=>c.slot));
});
