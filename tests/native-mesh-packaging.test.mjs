import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, stat, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {packNativeMeshes} from '../scripts/pack-native-meshes.mjs';

test('all prepared production meshes round-trip to their exact authoritative source bytes', async () => {
  const result = await packNativeMeshes({check: true});
  assert.ok(result.meshes > 200);
  assert.ok(result.packedBytes < result.sourceBytes * .4, 'mesh transport must materially reduce the mobile payload');
  assert.equal(result.updated, 0);
});
test('mesh preparation reuses unchanged outputs and detects/repairs stale or corrupt derived files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hok-mesh-packing-'));
  const families = ['map-full', 'entities/tower-blue', 'entities/tower-red', 'entities/station-blue', 'entities/station-red'];
  const source = Buffer.from('# unchanged native text\nv 0.123456789 -0 100\n'.repeat(50));
  try {
    for (const family of families) {
      const path = join(root, 'public/assets/native', family);
      await mkdir(path, {recursive: true}); await writeFile(join(path, 'mesh.obj'), source);
    }
    assert.equal((await packNativeMeshes({root})).updated, 5);
    const packed = join(root, 'public/assets/native/packed-meshes/map-full/mesh.obj.bin');
    assert.deepEqual(gunzipSync(await readFile(packed)), source);
    const before = (await stat(packed)).mtimeMs;
    assert.equal((await packNativeMeshes({root})).updated, 0);
    assert.equal((await stat(packed)).mtimeMs, before, 'cached preparation must not trigger asset reloads');
    await writeFile(join(root, 'public/assets/native/map-full/mesh.obj'), Buffer.concat([source, Buffer.from('v 1 2 3\n')]));
    await assert.rejects(() => packNativeMeshes({root, check: true}), /stale/);
    assert.equal((await packNativeMeshes({root})).updated, 1);
    await writeFile(packed, Buffer.from('damaged generated data'));
    await assert.rejects(() => packNativeMeshes({root, check: true}), /stale/);
    assert.equal((await packNativeMeshes({root})).updated, 1);
    assert.equal((await packNativeMeshes({root, check: true})).updated, 0);
  } finally { await rm(root, {recursive: true, force: true}); }
});
