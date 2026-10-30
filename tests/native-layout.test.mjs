import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const output = await build({ stdin: { contents: "export * from './src/native-layout'; export {unityObjMatrix} from './src/native-assets'; export {OBJLoader} from 'three/addons/loaders/OBJLoader.js'; export {Box3} from 'three';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node' });
const layout = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
const scene = JSON.parse(await readFile('public/reference/native-scene/config.json', 'utf8'));
const ledger = JSON.parse(await readFile('public/reference/native-entities/entity-bindings.json', 'utf8'));
const art = JSON.parse(await readFile('public/assets/native/map-full/manifest.json', 'utf8'));
const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-10, `${label}: ${actual} != ${expected}`);

test('generated bounds match all sixteen actual LOW OBJLoader terrain chunks and source transforms', async () => {
  const records = art.objects.filter((o) => /^TerrainPlane_T_[1-4]_[1-4]$/.test(o.name));
  assert.equal(records.length, 16);
  const bounds = new layout.Box3();
  for (const record of records) {
    const object = new layout.OBJLoader().parse(await readFile(`public/assets/native/map-full/${record.file}`, 'utf8'));
    for (const node of record.transform_chain) {
      assert.deepEqual(node.position, { x: 0, y: 0, z: 0 });
      assert.deepEqual(node.scale, { x: 1, y: 1, z: 1 });
      assert.equal(Math.abs(node.rotation.x) + Math.abs(node.rotation.y) + Math.abs(node.rotation.z), 0);
      assert.equal(node.rotation.w, 1);
      object.applyMatrix4(layout.unityObjMatrix({ m_LocalPosition: node.position, m_LocalRotation: node.rotation, m_LocalScale: node.scale }));
    }
    object.updateMatrixWorld(true); bounds.union(new layout.Box3().setFromObject(object));
  }
  near(bounds.min.x, layout.OBJ_GROUND_EXTENT.minX, 'OBJ min X');
  near(bounds.max.x, layout.OBJ_GROUND_EXTENT.maxX, 'OBJ max X');
  near(bounds.min.z, layout.OBJ_GROUND_EXTENT.minZ, 'OBJ min Z');
  near(bounds.max.z, layout.OBJ_GROUND_EXTENT.maxZ, 'OBJ max Z');
  near(layout.SOURCE_GROUND_EXTENT.minX, -bounds.max.x, 'source X reflection');
});

test('camp roles join native ActorConfig IDs to explicit Blue/Red ActorInfo resource paths', () => {
  const source = ledger.scenes.find((s) => s.sourceKey === scene.source.sceneFileKey);
  for (const [team, campType] of [['blue', 1], ['red', 2]]) {
    const camp = scene.camps.find((c) => c.campType === campType);
    const actor = source.actors.find((a) => a.componentPathId === camp.crystal.actorConfigComponentPathID);
    assert.equal(actor.camp, campType); assert.equal(actor.cfgId, camp.crystal.actorConfigID);
    assert.ok(actor.organRows.some((r) => r.actorInfo.text.endsWith(`/Crystal_newstyle_${team === 'blue' ? 'Blue' : 'Red'}_Actorinfo`)));
    assert.deepEqual(layout.SOURCE_CRYSTALS[team], actor.position);
    assert.deepEqual(layout.SOURCE_SPAWNS[team], camp.bornPlaces.map((p) => p.worldPosition));
    assert.equal(layout.NATIVE_LAYOUT_PROVENANCE.campBindings[team].actorComponentPathId, actor.componentPathId);
  }
});

test('all native crystal/born reference points round-trip and align with the renderer bridge without clamping', () => {
  const bounds = layout.OBJ_GROUND_EXTENT, world = layout.SIMULATION_WORLD;
  for (const team of ['blue', 'red']) {
    const points = [layout.SOURCE_CRYSTALS[team], ...layout.SOURCE_SPAWNS[team]];
    for (const p of points) {
      const simulation = layout.sourceToSimulation(p), roundtrip = layout.simulationToSource(simulation);
      near(roundtrip.x, p.x, `${team} source X`); near(roundtrip.z, p.z, `${team} source Z`);
      const rendererX = bounds.maxX - simulation.x / world.width * (bounds.maxX - bounds.minX);
      const rendererZ = bounds.maxZ - simulation.y / world.height * (bounds.maxZ - bounds.minZ);
      near(rendererX, -p.x, 'reflected renderer X'); near(rendererZ, p.z, 'renderer Z');
    }
  }
  assert.ok(layout.SIMULATION_SPAWNS.blue.some((p) => p.x < 0 || p.y > world.height), 'native born points outside ground rectangle remain outside');
  assert.ok(layout.SIMULATION_SPAWNS.red.some((p) => p.x > world.width || p.y < 0));
  assert.notDeepEqual(layout.SIMULATION_SPAWNS.blue[0], layout.SIMULATION_CRYSTALS.blue);
});

test('generated placement provenance retains input hashes and string native IDs', async () => {
  for (const [path, expected] of Object.entries(layout.NATIVE_LAYOUT_PROVENANCE.inputs)) {
    assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'), expected, path);
  }
  for (const binding of Object.values(layout.NATIVE_LAYOUT_PROVENANCE.campBindings)) {
    assert.equal(typeof binding.actorComponentPathId, 'string');
    assert.equal(typeof binding.crystalTransformPathId, 'string');
    assert.ok(binding.spawnTransformPathIds.every((id) => typeof id === 'string'));
  }
});
