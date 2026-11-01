import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {relocateAssetLiterals} from '../scripts/pages-assets-transform.mjs';

async function compile(base = '/') {
  const source = relocateAssetLiterals(await readFile('src/native-mesh-transport.ts', 'utf8'), base);
  const result = await build({stdin: {contents: source, loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node'});
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
const api = await compile(), pages = await compile('/web-honor-of-kings/');
const source = '# exact recovered coordinates\nv -0.00000001 0 1.23456789\nf 1 2 3\n';
async function withFetch(respond, run) {
  const original = globalThis.fetch, requests = [];
  globalThis.fetch = async url => { requests.push(url); return respond(url); };
  try { await run(requests); } finally { globalThis.fetch = original; }
}

test('prepared mesh transport returns exact source text through one compressed request', async () => {
  await withFetch(() => new Response(gzipSync(source)), async requests => {
    assert.equal(await api.loadNativeMeshText('/assets/native/map-full/rock.obj'), source);
    assert.deepEqual(requests, ['/assets/native/packed-meshes/map-full/rock.obj.bin']);
  });
});
test('Pages transport stays inside its deployment base without double-prefixing', async () => {
  await withFetch(() => new Response(gzipSync(source)), async requests => {
    assert.equal(await pages.loadNativeMeshText('/web-honor-of-kings/assets/native/entities/tower-blue/tower.obj'), source);
    assert.deepEqual(requests, ['/web-honor-of-kings/assets/native/packed-meshes/entities/tower-blue/tower.obj.bin']);
  });
});
test('unprepared inspection paths and missing derived files retain their original loader', async () => {
  await withFetch(url => url.endsWith('.bin') ? new Response(null, {status: 404}) : new Response(source), async requests => {
    assert.equal(await api.loadNativeMeshText('/assets/native/map-high/tree.obj'), source);
    assert.equal(await api.loadNativeMeshText('/assets/native/map-full/tree.obj'), source);
    assert.deepEqual(requests, ['/assets/native/map-high/tree.obj', '/assets/native/packed-meshes/map-full/tree.obj.bin', '/assets/native/map-full/tree.obj']);
  });
});
test('browsers without decompression streams use the original mesh directly', async () => {
  const original = globalThis.DecompressionStream;
  try {
    globalThis.DecompressionStream = undefined;
    await withFetch(() => new Response(source), async requests => {
      assert.equal(await api.loadNativeMeshText('/assets/native/map-full/tree.obj'), source);
      assert.deepEqual(requests, ['/assets/native/map-full/tree.obj']);
    });
  } finally { globalThis.DecompressionStream = original; }
});
test('damaged gzip and server errors fail visibly instead of silently changing delivery paths', async () => {
  const damaged = gzipSync(source); damaged[damaged.length - 5] ^= 0xff;
  await withFetch(() => new Response(damaged), async requests => {
    await assert.rejects(() => api.loadNativeMeshText('/assets/native/map-full/tree.obj'));
    assert.equal(requests.length, 1);
  });
  await withFetch(() => new Response(null, {status: 503}), async requests => {
    await assert.rejects(() => api.loadNativeMeshText('/assets/native/map-full/tree.obj'), /503/);
    assert.equal(requests.length, 1);
  });
});
