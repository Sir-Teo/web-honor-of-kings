import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const built = await build({entryPoints: ['src/native-assets.ts'], bundle: true, write: false, platform: 'node', format: 'esm'});
const {loadNativeScene, disposeNativeObject} = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].contents).toString('base64'));
const triangle = 'o triangle\nv 0 0 0\nv 1 0 0\nv 0 0 1\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl stone\nf 1/1 2/2 3/3\n';
const record = (name, x) => ({name, file: 'shared.obj', materials: ['stone'], transform_chain: [{
  name, position: {x, y: 0, z: 0}, rotation: {x: 0, y: 0, z: 0, w: 1}, scale: {x: 1, y: 1, z: 1},
}]});
test('repeated scene instances fetch one shared mesh and retain independent geometry/transforms', async () => {
  const original = globalThis.fetch, requests = [];
  globalThis.fetch = async url => {
    requests.push(url);
    if (url === '/fixture/manifest.json') return Response.json({variant: 'fixture', materials: {stone: {textures: []}}, objects: [record('first', 0), record('second', 4)], limits: []});
    if (url === '/fixture/shared.obj') return new Response(triangle);
    throw Error('Unexpected request: ' + url);
  };
  let result;
  try {
    result = await loadNativeScene('/fixture/');
    assert.equal(requests.filter(url => url.endsWith('shared.obj')).length, 1);
    const [a, b] = result.group.children;
    assert.equal(a.position.x, 0); assert.equal(b.position.x, -4);
    assert.notEqual(a.children[0].geometry, b.children[0].geometry);
    assert.deepEqual([...a.children[0].geometry.attributes.position.array], [...b.children[0].geometry.attributes.position.array]);
    a.children[0].geometry.attributes.position.setX(0, 99);
    assert.equal(b.children[0].geometry.attributes.position.getX(0), 0);
  } finally { globalThis.fetch = original; if (result) disposeNativeObject(result.group); }
});
