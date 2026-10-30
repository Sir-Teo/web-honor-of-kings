import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const raw=await readFile('public/reference/native-jungle-config/current-map-selection.json'),p=JSON.parse(raw);
const sha=b=>createHash('sha256').update(b).digest('hex');
const captures={};
for(const [name,c] of Object.entries(p.captures)){
 const bytes=await readFile('public'+c.carrier.url),manifest=JSON.parse(await readFile('public'+c.manifest.url));
 captures[name]={bytes,manifest,read(name){const f=manifest.files[name];return bytes.subarray(f.offset,f.offset+f.length);}};
}
const summary=name=>JSON.parse(captures[name].read('summary.json'));
const q=(b,o=0)=>Number(b.readBigUInt64LE(o)&0x00ffffffffffffffn);

test('23 current owned groups discriminate the alternate design using metadata, timers and point positions',()=>{
 const counts=[];
 for(const candidate of p.candidateSources){let count=0;
  for(const g of p.groups){const matches=candidate.groups.filter(s=>{
   const d=s.data,a=d.SpawnerList;
   return a.length===1&&a[0].TheActorMeta.ConfigId===g.cfgId&&a[0].TheActorMeta.ActorType===g.actorType&&a[0].TheActorMeta.Difficuty===g.actorMetaDifficultyByte&&d.DisplayDelayTime===g.displayDelayMs&&p.timerFieldOrder.every((f,i)=>d[f]===g.timerRaw[i])&&['x','y','z'].every((k,i)=>Math.round(s.worldPosition[k]*1000)===g.positionRaw[i]);
  });
  if(matches.length===1){count++;if(candidate.sceneKey===p.selectedJungleDesignKey)assert.equal(matches[0].componentPathId,g.source.componentPathId);}
  }
  counts.push([candidate.sceneKey,count]);
 }
 assert.deepEqual(counts,[['a52159d957e9f607',11],['1cd66375ce632345',23]]);
 assert.equal(p.groups.length,23);assert.ok(p.groups.every(g=>g.actorMetaDifficultyByte===0));
 assert.ok(p.groups.every(g=>g.nativeComponentId-g.source.authoredUid===15));
});

test('raw spawner and tracked actor metadata independently agree, without aliasing difficulty0',()=>{
 const s=summary('actors'),chains=s.mapGroups.actorChains;
 assert.equal(chains.length,23);assert.equal(chains.filter(c=>c.actor).length,19);
 for(const c of chains){const m=Buffer.from(c.spawner.metaRawHex,'hex');assert.equal(m.readUInt32LE(0),c.spawner.cfg);assert.equal(m.readUInt32LE(8),1);assert.equal(m[44],0);assert.equal(c.spawner.virtual70RVA,'0x391d4bc');
  assert.equal(q(Buffer.from(c.spawner.rawHex,'hex')),Number(c.spawner.pointer));assert.equal(Buffer.from(c.spawner.rawHex,'hex').readUInt32LE(8),c.spawner.generation);
  if(c.actor){assert.equal(c.actor.metaRawHex,c.spawner.metaRawHex);assert.equal(q(Buffer.from(c.actor.rawHex,'hex')),Number(c.actor.pointer));assert.equal(Buffer.from(c.actor.rawHex,'hex').readUInt32LE(8),c.actor.generation);}
  else assert.equal(c.trackedHeader.count,0);
 }
});

test('current packed poses and11 native timer words reproduce the independently joined observations',()=>{
 const poses=summary('poses').mapGroups.ownPointPoses,config=summary('configuration').mapGroups.configFieldHeaders;
 for(let i=0;i<23;i++){
  const g=p.groups[i],f=config[i],v=poses[i];
  assert.deepEqual(Array.from({length:11},(_,j)=>Buffer.from(f.timerRawHex,'hex').readInt32LE(j*4)),g.timerRaw);
  for(const [key,expected] of [['position',g.positionRaw],['forward',g.forwardRaw]]){
   const b=Buffer.from(v[key].rawHex,'hex');assert.deepEqual(Array.from({length:3},(_,j)=>b.readInt32LE(j*4)),expected);assert.deepEqual([...b.subarray(12,14)],[0,1]);
  }
  assert.equal(g.groupPointer,v.group);assert.equal(g.groupGeneration,v.groupGeneration);
 }
});

test('packed receipts retain every paired read, source guard and stable used mapping',()=>{
 for(const [name,c] of Object.entries(captures)){
  assert.equal(sha(c.bytes),p.captures[name].carrier.sha256);assert.equal(c.bytes.length,p.captures[name].carrier.length);
  const s=summary(name);assert.equal(s.stableUsedBytes,true);assert.equal(s.usedMappingsEqual,true);assert.deepEqual(s.changedRanges,[]);assert.equal(s.frameRunning48,false);
  assert.equal(s.frame5c,p.identity.frame5c);assert.equal(s.mapGroups.count,23);
  for(const [file,f] of Object.entries(c.manifest.files))assert.equal(sha(c.read(file)),f.sha256,file);
  for(const r of s.receipts){const b=c.read(r.name+'.bin');assert.equal(b.length,r.length);assert.equal(sha(b),r.sha256);if(!r.name.endsWith('-end'))assert.deepEqual(b,c.read(r.name+'-end.bin'));}
 }
});

test('generated current-map profile remains distinct from initial registration and complete map admission',async()=>{
 const b=await build({entryPoints:['src/native-jungle-map-selection-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
 const a=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
 assert.equal(a.NATIVE_JUNGLE_CURRENT_MAP_SOURCE.sha256,sha(raw));assert.equal(a.NATIVE_JUNGLE_CURRENT_MAP_SOURCE.normalBrowserSchedulerAdmitted,false);
 assert.equal(a.NATIVE_JUNGLE_CURRENT_GROUP_JOINS.length,23);assert.equal(p.admission.initialGroupRegistrationOrder,false);assert.equal(p.admission.completeMapResourceIdentity,false);assert.equal(p.admission.monsterDifficultyZeroMeansOne,false);
});
