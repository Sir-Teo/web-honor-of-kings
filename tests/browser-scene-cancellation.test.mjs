import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {compileSimulation} from '../scripts/simulation.mjs';
const {loadNativeScene, loadNativeMeshText, THREE} = await compileSimulation(
  "export{loadNativeScene}from'./native-assets';export{loadNativeMeshText}from'./native-mesh-transport';export*as THREE from'three';");
const triangle = 'o triangle\nv 0 0 0\nv 1 0 0\nv 0 0 1\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl stone\nf 1/1 2/2 3/3\n';
const object = index => ({name: 'piece' + index, file: 'mesh' + index + '.obj', materials: ['stone'], transform_chain: []});
const manifest = count => ({variant: 'fixture', materials: {stone: {textures: []}}, objects: Array.from({length: count}, (_, i) => object(i)), limits: []});
const deferred = () => {let resolve; const promise = new Promise(r => {resolve = r;}); return {promise, resolve};};

test('pre-cancelled scene and mesh loads perform no requests', async () => {
  const original = globalThis.fetch, controller = new AbortController(); controller.abort(); let requests = 0;
  globalThis.fetch = async () => {requests++; throw Error('Must not fetch');};
  try {
    await assert.rejects(loadNativeScene('/fixture/', undefined, controller.signal), {name: 'AbortError'});
    await assert.rejects(loadNativeMeshText('/fixture/mesh.obj', controller.signal), {name: 'AbortError'});
    assert.equal(requests, 0);
  } finally {globalThis.fetch = original;}
});
test('scene cancellation reaches the pending manifest fetch and preserves its abort reason', async () => {
  const original = globalThis.fetch, controller = new AbortController(), started = deferred();
  globalThis.fetch = (url, options) => new Promise((resolve, reject) => {
    assert.equal(url, '/fixture/manifest.json'); assert.equal(options.signal, controller.signal);
    options.signal.addEventListener('abort', () => reject(options.signal.reason), {once: true}); started.resolve();
  });
  try {
    const loading = loadNativeScene('/fixture/', undefined, controller.signal); await started.promise;
    const reason = new Error('Match ended'); controller.abort(reason); await assert.rejects(loading, error => error === reason);
  } finally {globalThis.fetch = original;}
});
test('cancelled six-worker queue starts no remaining meshes and disposes an already parsed object once', async () => {
  const original = globalThis.fetch, dispose = THREE.BufferGeometry.prototype.dispose, controller = new AbortController();
  const requests = [], disposed = new Map(); let aborts = 0, progress = 0;
  THREE.BufferGeometry.prototype.dispose = function () {disposed.set(this, (disposed.get(this) ?? 0) + 1); return dispose.call(this);};
  globalThis.fetch = async (url, {signal} = {}) => {
    assert.equal(signal, controller.signal);
    if (url === '/fixture/manifest.json') return Response.json(manifest(30));
    requests.push(url);
    if (url === '/fixture/mesh0.obj') return new Response(triangle);
    return new Promise((resolve, reject) => signal.addEventListener('abort', () => {aborts++; reject(signal.reason);}, {once: true}));
  };
  try {
    await assert.rejects(loadNativeScene('/fixture/', () => {progress++; controller.abort();}, controller.signal), {name: 'AbortError'});
    assert.equal(progress, 1); assert.equal(requests.length, 6); assert.equal(aborts, 5);
    assert.equal(disposed.size, 1); assert.deepEqual([...disposed.values()], [1]);
  } finally {globalThis.fetch = original; THREE.BufferGeometry.prototype.dispose = dispose;}
});
test('cancelling at the final progress callback rejects instead of handing back a completed scene', async () => {
  const original = globalThis.fetch, controller = new AbortController();
  globalThis.fetch = async url => url.endsWith('manifest.json') ? Response.json(manifest(1)) : new Response(triangle);
  try {
    await assert.rejects(loadNativeScene('/fixture/', () => controller.abort(), controller.signal), {name: 'AbortError'});
  } finally {globalThis.fetch = original;}
});
test('cancellation settles bounded pending images before material construction and starts no more', async () => {
  const original = globalThis.fetch, load = THREE.TextureLoader.prototype.loadAsync, dispose = THREE.Texture.prototype.dispose;
  const controller = new AbortController(), pendingStarted = deferred(), images = [], pending = [], disposed = new Map();
  const sources = Array.from({length:8},()=>new THREE.Texture());
  THREE.Texture.prototype.dispose = function () {disposed.set(this, (disposed.get(this) ?? 0) + 1); return dispose.call(this);};
  THREE.TextureLoader.prototype.loadAsync = function (url) {
    const index=images.length;images.push(url);if(index<2)return Promise.resolve(sources[index]);
    const task=deferred();pending.push({task,index});if(images.length===8)pendingStarted.resolve();return task.promise;
  };
  globalThis.fetch = async () => Response.json({variant: 'fixture', objects: [], limits: [], materials: Object.fromEntries(Array.from({length:20},(_,i)=>'image'+i).map(name => [name, {
    textures: [{slot: '_MainTex', file: name + '.png', scale: {x: 1, y: 1}, offset: {x: 0, y: 0}}],
  }]))});
  try {
    const loading = loadNativeScene('/fixture/', undefined, controller.signal); await pendingStarted.promise;
    controller.abort();for(const{task,index}of pending)task.resolve(sources[index]);await assert.rejects(loading, {name: 'AbortError'});
    assert.deepEqual(images,Array.from({length:8},(_,i)=>'/fixture/image'+i+'.png'));
    assert.equal(disposed.size,8,'preloading owns eight source textures and has not constructed material clones');
    assert.ok(sources.every(source=>disposed.has(source)));assert.ok([...disposed.values()].every(n=>n===1));
  } finally {globalThis.fetch = original; THREE.TextureLoader.prototype.loadAsync = load; THREE.Texture.prototype.dispose = dispose;}
});
test('cancelling the later mesh phase releases every preloaded source and unattached material clone',async()=>{
  const fetch=globalThis.fetch,load=THREE.TextureLoader.prototype.loadAsync,dispose=THREE.Texture.prototype.dispose;
  const controller=new AbortController(),started=deferred(),disposed=new Map(),sources=[];let meshes=0;
  const data=manifest(2);data.materials=Object.fromEntries(['stone','unused'].map(name=>[name,{textures:[{slot:'_MainTex',file:name+'.png',scale:{x:1,y:1},offset:{x:0,y:0}}]}]));
  THREE.Texture.prototype.dispose=function(){disposed.set(this,(disposed.get(this)??0)+1);return dispose.call(this);};
  THREE.TextureLoader.prototype.loadAsync=async()=>{const source=new THREE.Texture();sources.push(source);return source;};
  globalThis.fetch=async(url,{signal}={})=>{
    if(url.endsWith('manifest.json'))return Response.json(data);
    return new Promise((resolve,reject)=>{signal.addEventListener('abort',()=>reject(signal.reason),{once:true});if(++meshes===2)started.resolve();});
  };
  try{
    const loading=loadNativeScene('/fixture/',undefined,controller.signal);await started.promise;controller.abort();await assert.rejects(loading,{name:'AbortError'});
    assert.equal(disposed.size,4);assert.ok(sources.every(source=>disposed.has(source)));assert.ok([...disposed.values()].every(n=>n===1));
  }finally{globalThis.fetch=fetch;THREE.TextureLoader.prototype.loadAsync=load;THREE.Texture.prototype.dispose=dispose;}
});
test('material binding failure releases parsed geometry and all owned materials without a completed scene', async () => {
  const original = globalThis.fetch, geometryDispose = THREE.BufferGeometry.prototype.dispose, materialDispose = THREE.Material.prototype.dispose;
  const geometries = new Map(), materials = new Map(), data = manifest(1); data.objects[0].materials = ['missing'];
  THREE.BufferGeometry.prototype.dispose = function () {geometries.set(this, (geometries.get(this) ?? 0) + 1); return geometryDispose.call(this);};
  THREE.Material.prototype.dispose = function () {materials.set(this, (materials.get(this) ?? 0) + 1); return materialDispose.call(this);};
  globalThis.fetch = async url => url.endsWith('manifest.json') ? Response.json(data) : new Response(triangle);
  try {
    await assert.rejects(loadNativeScene('/fixture/'), /Unresolved native material/);
    assert.equal(geometries.size, 1); assert.deepEqual([...geometries.values()], [1]);
    assert.equal(materials.size, 2); assert.deepEqual([...materials.values()], [1, 1]);
  } finally {globalThis.fetch = original; THREE.BufferGeometry.prototype.dispose = geometryDispose; THREE.Material.prototype.dispose = materialDispose;}
});
test('cancelled packed404 never falls back to a raw request, and late decompression cannot return cancelled data', async () => {
  const original = globalThis.fetch;
  try {
    for (const packed of [false, true]) {
      const controller = new AbortController(), requests = [];
      globalThis.fetch = async (url, {signal}) => {
        assert.equal(signal, controller.signal); requests.push(url);
        if (!packed) {controller.abort(); return new Response('', {status: 404});}
        const response = new Response(gzipSync(triangle)), body = response.body;
        // The fetch already returned: cancel when the gzip pipeline reads its
        // body. A custom response is not automatically wired to the signal.
        Object.defineProperty(response, 'body', {get() {controller.abort(); return body;}});
        return response;
      };
      await assert.rejects(loadNativeMeshText('/assets/native/map-full/piece.obj', controller.signal), {name: 'AbortError'});
      assert.deepEqual(requests, ['/assets/native/packed-meshes/map-full/piece.obj.bin']);
    }
  } finally {globalThis.fetch = original;}
});
