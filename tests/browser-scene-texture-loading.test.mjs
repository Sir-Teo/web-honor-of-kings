import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {loadNativeScene,disposeNativeObject,THREE}=await compileSimulation("export{loadNativeScene,disposeNativeObject}from'./native-assets';export*as THREE from'three';");
const triangle='o triangle\nv 0 0 0\nv 1 0 0\nv 0 0 1\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl stone\nf 1/1 2/2 3/3\n';
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};};
const materialKey=index=>'stone-'+index.toString(16).padStart(16,'0');
const fixture=files=>({variant:'fixture',limits:[],materials:Object.fromEntries(files.map((file,i)=>[materialKey(i),{textures:[{slot:'_MainTex',file,
  scale:{x:i+1,y:1},offset:{x:i/10,y:0}}]}])),objects:files.map((_,i)=>({name:'piece'+i,file:'shared.obj',materials:[materialKey(i)],transform_chain:[]}))});

test('six texture workers coalesce image requests and preserve independent per-material UV bindings',async()=>{
  const fetch=globalThis.fetch,load=THREE.TextureLoader.prototype.loadAsync,dispose=THREE.Texture.prototype.dispose;
  const first=deferred(),all=deferred(),requests=[],disposed=new Map(),data=fixture([...Array.from({length:8},(_,i)=>i+'.png'),'0.png','0.png']);
  let active=0,peak=0,result;
  THREE.Texture.prototype.dispose=function(){disposed.set(this,(disposed.get(this)??0)+1);return dispose.call(this);};
  THREE.TextureLoader.prototype.loadAsync=function(url){
    const task=deferred(),texture=new THREE.Texture();texture.name=url;active++;peak=Math.max(peak,active);requests.push({url,task,texture});
    if(requests.length===6)first.resolve();if(requests.length===8)all.resolve();
    return task.promise.then(()=>{active--;return texture;});
  };
  globalThis.fetch=async url=>url.endsWith('manifest.json')?Response.json(data):new Response(triangle);
  try{
    const loading=loadNativeScene('/fixture/');await first.promise;assert.equal(requests.length,6);assert.equal(peak,6);
    for(const request of requests.slice(0,6).reverse())request.task.resolve();await all.promise;
    assert.equal(requests.length,8);assert.equal(peak,6);for(const request of requests.slice(6).reverse())request.task.resolve();result=await loading;
    assert.equal(new Set(requests.map(r=>r.url)).size,8);assert.equal(active,0);
    const map=index=>result.group.children.find(o=>o.name==='piece'+index).children[0].material.map;
    assert.notEqual(map(0),map(8));assert.equal(map(0).source,map(8).source);assert.equal(map(8).repeat.x,9);assert.equal(map(8).offset.x,.8);
    assert.equal(map(9).repeat.x,10);assert.equal(map(9).offset.x,.9);assert.equal(map(9).colorSpace,THREE.SRGBColorSpace);
    const ids=data.objects.map(record=>result.group.children.find(o=>o.name===record.name).children[0].material.id);
    assert.ok(ids.every((id,index)=>index===0||id>ids[index-1]),'material construction retains source order despite reverse image completion');
    assert.equal(disposed.size,8,'only source textures are released before the scene is disposed');
    disposeNativeObject(result.group);result=undefined;assert.equal(disposed.size,18);assert.ok([...disposed.values()].every(n=>n===1));
  }finally{globalThis.fetch=fetch;THREE.TextureLoader.prototype.loadAsync=load;THREE.Texture.prototype.dispose=dispose;if(result)disposeNativeObject(result.group);}
});

test('a failed texture stops the remaining queue, waits for in-flight ownership and preserves the original error',async()=>{
  const fetch=globalThis.fetch,load=THREE.TextureLoader.prototype.loadAsync,dispose=THREE.Texture.prototype.dispose;
  const started=deferred(),requests=[],disposed=new Map(),error=new Error('Bad recovered image');
  THREE.Texture.prototype.dispose=function(){disposed.set(this,(disposed.get(this)??0)+1);return dispose.call(this);};
  THREE.TextureLoader.prototype.loadAsync=function(url){const task=deferred();requests.push({url,task});if(requests.length===6)started.resolve();return task.promise;};
  globalThis.fetch=async()=>Response.json(fixture(Array.from({length:20},(_,i)=>i+'.png')));
  try{
    const loading=loadNativeScene('/fixture/');await started.promise;requests[0].task.reject(error);
    for(const request of requests.slice(1))request.task.resolve(new THREE.Texture());
    await assert.rejects(loading,reason=>reason===error);assert.equal(requests.length,6);
    assert.equal(disposed.size,5,'five successful sources; failed preloading constructs no material clones');assert.ok([...disposed.values()].every(n=>n===1));
  }finally{globalThis.fetch=fetch;THREE.TextureLoader.prototype.loadAsync=load;THREE.Texture.prototype.dispose=dispose;}
});
