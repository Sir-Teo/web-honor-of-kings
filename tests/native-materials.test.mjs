import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
const output = await build({ stdin: { contents: "export {nativeMaterialSlots} from './src/native-assets'; export {OBJLoader} from 'three/addons/loaders/OBJLoader.js';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node' });
const { nativeMaterialSlots, OBJLoader } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);

test('HIGH scene uses each renderer material override for a shared native mesh', async () => {
  const base = 'public/assets/native/map-high/';
  const manifest = JSON.parse(await readFile(base + 'manifest.json', 'utf8'));
  const record = manifest.objects.find((entry) => entry.name === 'PGD_M_MYHDTreeBlueBase_01_01_high');
  const object = new OBJLoader().parse(await readFile(base + record.file, 'utf8'));
  const child = object.children[0];
  assert.notEqual(child.material.name, record.materials[0], 'fixture contains a real instance override');
  assert.deepEqual(nativeMaterialSlots(child.name, record.materials, [child.material.name]), ['PGD_M_MYHDTreebase_01_high-15a0b157a73ffc2b']);
});

test('LOW terrain submesh groups retain native terrain and water slot order', async () => {
  const base = 'public/assets/native/map-full/';
  const manifest = JSON.parse(await readFile(base + 'manifest.json', 'utf8'));
  const record = manifest.objects.find((entry) => entry.submesh_triangle_counts.length > 1);
  const object = new OBJLoader().parse(await readFile(base + record.file, 'utf8'));
  assert.equal(object.children.length, record.submesh_triangle_counts.length);
  object.children.forEach((child, index) => assert.deepEqual(nativeMaterialSlots(child.name, record.materials, [child.material.name]), [record.materials[index]]));
});
