import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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

test('valid JSON with missing/malformed hero manifest entries rejects before clip loads and repairs on retry',async()=>{
  const {loadSemanticManifest}=await compileSimulation("export{loadNativeAnimations as loadSemanticManifest}from'./native-animation';");
  const saved=globalThis.fetch,hero='semantic-manifest',good={heroes:{[hero]:{clips:[{name:'Idle',file:'idle.json'}]}}};
  const malformed=[null,{}, {heroes:[]},{heroes:{}},{heroes:{[hero]:null}},
    ...[null,[],[null],[{}],[{name:1,file:'idle.json'}],[{name:'Idle',file:4}],
      [{name:'Idle',file:'idle.json'},{name:'Idle',file:'other.json'}]].map(clips=>({heroes:{[hero]:{clips}}}))];
  let payload,manifests=0,clipRequests=0;
  globalThis.fetch=async url=>{if(url.endsWith('manifest.json')){manifests++;return Response.json(payload);}clipRequests++;return Response.json(clip);};
  try{
    for(const bad of malformed){payload=bad;const a=loadSemanticManifest(hero);assert.equal(loadSemanticManifest(hero),a);await assert.rejects(a,/manifest/i);}
    assert.equal(clipRequests,0);payload=good;const a=loadSemanticManifest(hero);assert.deepEqual((await a).clips,[clip]);assert.equal(loadSemanticManifest(hero),a);
    assert.equal(manifests,malformed.length+1);assert.equal(clipRequests,1);
  }finally{globalThis.fetch=saved;}
});

test('malformed sampled clips never enter the successful cache and retry without refetching good hero metadata',async()=>{
  const {loadSemanticClip}=await compileSimulation("export{loadNativeAnimations as loadSemanticClip}from'./native-animation';");
  const saved=globalThis.fetch,hero='semantic-clip',row={name:'Idle',duration:1,track_count:1,file:'idle.json'};
  const track={path:'',attribute:'position',width:3,values:[0,0,0,1,1,1]};
  const goodClip={...clip,tracks:[track]};
  const malformed=[null,{}, clip,{...goodClip,name:'Run'},{...goodClip,duration:2},{...goodClip,times:[0,null]},
    {...clip,times:[1,0]},{...clip,times:[],tracks:[track]},
    {...clip,tracks:[{...track,width:4}]},{...clip,tracks:[{...track,values:[0,0,0]}]},
    {...clip,tracks:[{...track,values:[0,0,0,1,null,1]}]},{...clip,tracks:[{...track,path:null}]}];
  let payload,manifests=0,clipRequests=0;
  globalThis.fetch=async url=>{if(url.endsWith('manifest.json')){manifests++;return Response.json({heroes:{[hero]:{clips:[row]}}});}clipRequests++;return Response.json(payload);};
  try{
    for(const bad of malformed){payload=bad;const a=loadSemanticClip(hero);assert.equal(loadSemanticClip(hero),a);await assert.rejects(a,/clip/i);}
    payload=goodClip;const a=loadSemanticClip(hero);assert.deepEqual((await a).clips,[goodClip]);assert.equal(loadSemanticClip(hero),a);
    assert.equal(manifests,1);assert.equal(clipRequests,malformed.length+1);
  }finally{globalThis.fetch=saved;}
});

test('lane manifests and valid-JSON malformed clips retry their animation-set boundary',async()=>{
  const saved=globalThis.fetch,url='/semantic/lane/manifest.json';let metadata,payload=clip,manifests=0,clipRequests=0;
  globalThis.fetch=async path=>{if(path===url){manifests++;return Response.json(metadata);}clipRequests++;return Response.json(payload);};
  const malformed=[null,{}, {clips:null},{clips:[]},{clips:[null]},{clips:[{}]},{clips:[{file:4}]}];
  try{
    for(const bad of malformed){metadata=bad;await assert.rejects(loadNativeAnimationSet(url),/manifest|set/i);}
    metadata={clips:[{file:'idle.json'}]};payload={};await assert.rejects(loadNativeAnimationSet(url),/clip/i);
    payload=clip;const a=loadNativeAnimationSet(url);assert.deepEqual((await a).clips,[clip]);assert.equal(loadNativeAnimationSet(url),a);
    assert.equal(manifests,malformed.length+2);assert.equal(clipRequests,2);
  }finally{globalThis.fetch=saved;}
});

test('all shipped skinned entity animation sets preserve their complete parsed source data through validation',async()=>{
  const saved=globalThis.fetch,base='/assets/native/entities/',index=JSON.parse(await readFile('public'+base+'manifest.json'));
  globalThis.fetch=async url=>new Response(await readFile('public'+url));
  try{
    let count=0;
    for(const entry of Object.values(index.entities).filter(e=>e.kind==='skinned')){
      const url=base+entry.animations,manifest=JSON.parse(await readFile('public'+url)),folder=url.slice(0,url.lastIndexOf('/')+1);
      const expected=await Promise.all(manifest.clips.filter(c=>c.file).map(async c=>JSON.parse(await readFile('public'+folder+c.file))));
      assert.deepEqual((await loadNativeAnimationSet(url)).clips,expected);count+=expected.length;
    }
    assert.ok(count>=20);
  }finally{globalThis.fetch=saved;}
});
