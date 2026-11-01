import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {loadNativeAnimations,loadNativeAnimationSet,loadNativeSkinnedEntity}=await compileSimulation(
  "export{loadNativeAnimations,loadNativeAnimationSet}from'./native-animation';export{loadNativeSkinnedEntity}from'./native-entity';");
const clip={name:'Idle',duration:1,times:[0,1],tracks:[]};
const heroManifest={heroes:Object.fromEntries(['retry-a','retry-b','retry-c'].map(hero=>[hero,{clips:[{name:'Idle',file:hero+'.json'}]}]))};
const fail=mode=>{
  if(mode==='network')throw Error('Test connection lost');
  if(mode==='decode')return{ok:true,json:async()=>{throw SyntaxError('Test broken JSON');}};
  return{ok:false,status:503};
};
test('hero manifest retries HTTP, network and JSON failures, coalesces concurrent callers and caches success',async()=>{
  const saved=globalThis.fetch;let mode='http',manifests=0,clips=0;
  globalThis.fetch=async url=>{
    if(url.endsWith('manifest.json')){manifests++;return mode==='success'?Response.json(heroManifest):fail(mode);}
    clips++;return Response.json(clip);
  };
  try{
    for(const failure of ['http','network','decode']){
      mode=failure;const a=loadNativeAnimations('retry-a');assert.equal(loadNativeAnimations('retry-a'),a);
      const results=await Promise.allSettled([a,loadNativeAnimations('retry-b')]);assert.ok(results.every(r=>r.status==='rejected'));
    }
    mode='success';const a=loadNativeAnimations('retry-a'),b=loadNativeAnimations('retry-b');const results=await Promise.all([a,b]);
    assert.equal(manifests,4);assert.equal(clips,2);assert.equal(loadNativeAnimations('retry-a'),a);assert.equal(await loadNativeAnimations('retry-b'),results[1]);
    assert.deepEqual(results[0].clips,[clip]);
  }finally{globalThis.fetch=saved;}
});
test('hero clip failures retry the clip stage without discarding the successful shared manifest',async()=>{
  const saved=globalThis.fetch;let mode='http',requests=0;
  globalThis.fetch=async url=>{assert.ok(url.endsWith('retry-c.json'));requests++;return mode==='success'?Response.json(clip):fail(mode);};
  try{
    for(const failure of ['http','decode','network']){mode=failure;await assert.rejects(loadNativeAnimations('retry-c'));}
    mode='success';const a=loadNativeAnimations('retry-c');assert.equal(loadNativeAnimations('retry-c'),a);
    assert.deepEqual((await a).clips,[clip]);assert.equal(requests,4);assert.equal(loadNativeAnimations('retry-c'),a);
  }finally{globalThis.fetch=saved;}
});
test('lane animation sets evict rejected manifest/clip promises and retain successful shared results',async()=>{
  const saved=globalThis.fetch;
  try{
    for(const [index,stage,mode]of [[0,'manifest','http'],[1,'manifest','decode'],[2,'manifest','network'],[3,'clip','http'],[4,'clip','decode']]){
      const url=`/retry/set-${index}/manifest.json`;let failing=true,manifests=0;
      globalThis.fetch=async path=>{
        const isManifest=path===url;if(isManifest)manifests++;
        if(failing&&((stage==='manifest')===isManifest))return fail(mode);
        return Response.json(isManifest?{clips:[{file:'idle.json'}]}:clip);
      };
      const a=loadNativeAnimationSet(url);assert.equal(loadNativeAnimationSet(url),a);await assert.rejects(a);
      failing=false;const b=loadNativeAnimationSet(url);assert.notEqual(b,a);assert.equal(loadNativeAnimationSet(url),b);
      assert.deepEqual((await b).clips,[clip]);assert.equal(manifests,2);assert.equal(loadNativeAnimationSet(url),b);
    }
  }finally{globalThis.fetch=saved;}
});
test('entity index failures coalesce and retry; a successful index remains cached across later scene failures',async()=>{
  const saved=globalThis.fetch;let mode='http',indexes=0,scenes=0;
  globalThis.fetch=async url=>{
    if(url==='/assets/native/entities/manifest.json'){
      indexes++;return mode==='success'?Response.json({entities:{fixture:{kind:'skinned',manifest:'fixture/manifest.json',rig:'fixture/rig.json',animations:'fixture/animations/manifest.json'}}}):fail(mode);
    }
    assert.equal(url,'/assets/native/entities/fixture/manifest.json');scenes++;
    // Stop at a deliberate post-index validation error, before browser image loading.
    return Response.json({objects:[],materials:{}});
  };
  try{
    for(const failure of ['http','network','decode']){mode=failure;const results=await Promise.allSettled([loadNativeSkinnedEntity('fixture'),loadNativeSkinnedEntity('fixture')]);assert.ok(results.every(r=>r.status==='rejected'));}
    mode='success';await assert.rejects(loadNativeSkinnedEntity('fixture'),/needs multiple skin\/material reconstruction/);
    await assert.rejects(loadNativeSkinnedEntity('fixture'),/needs multiple skin\/material reconstruction/);
    assert.equal(indexes,4);assert.equal(scenes,2);
  }finally{globalThis.fetch=saved;}
});
