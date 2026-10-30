import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const compiled = await build({ stdin: { contents: "export * from './src/native-minion-profile'; export {createNativeHeroRig} from './src/native-hero'; export {MeshBasicMaterial} from 'three';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node' });
const api = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const profile = api.NATIVE_MINION_PROFILE;
const reference = JSON.parse(await readFile('public/reference/native-entities/minion-profile.json', 'utf8'));
const ledger = JSON.parse(await readFile('public/reference/native-entities/entity-bindings.json', 'utf8'));
const scene = ledger.scenes.find((s) => s.sourceKey === reference.provenance.sceneSourceKey);
const templates = JSON.parse(await readFile('public/reference/native-entities/render-template-bindings.json', 'utf8'));
const entities = JSON.parse(await readFile('public/assets/native/entities/manifest.json', 'utf8')).entities;
const json = async (url) => JSON.parse(await readFile(`public${url}`, 'utf8'));
const digest = async (path) => createHash('sha256').update(await readFile(path)).digest('hex');

// Exact independent shipped-fixture identities guard against the tempting but
// wrong assumption that a 2023 model's 01/02 suffix establishes its camp.
const expected = {
  blue: {
    top: { fighter: [166000, 'mst_bingxianwarrior01_2023_low-674b14cdd5f7fdbb'], mage: [1660014, 'mst_bingxianwizard01_2023_low-777dfae7c56714bf'] },
    mid: { fighter: [1660000, 'mst_bingxianwarrior02_2023_low-d74447a82546902d'], mage: [1660012, 'mst_bingxianwizard02_2023_low-dd523d962fa07c6a'] },
    bottom: { fighter: [16600010, 'mst_bingxianwarrior02_low-98dec148ca977869'], mage: [1660013, 'mst_bingxianwizard02_low-5314c5c6216db207'] },
  },
  red: {
    top: { fighter: [166003, 'mst_bingxianwarrior01_2023_low-6e21ababbc239dd2'], mage: [1660043, 'mst_bingxianwizard01_2023_low-7e8206956c9321c8'] },
    mid: { fighter: [1660030, 'mst_bingxianwarrior02_2023_low-3098a1f662afa2a6'], mage: [1660041, 'mst_bingxianwizard02_2023_low-bf3c6e908d872ef8'] },
    bottom: { fighter: [1660031, 'mst_bingxianwarrior01_mid-11113b74e36aec04'], mage: [1660042, 'mst_bingxianwizard01_mid-5b551a5969299296'] },
  },
};

test('all twelve visual profiles retain exact initial-wave identities and the declared browser quality slot', () => {
  assert.equal(api.NATIVE_MINION_RENDER_QUALITY_SLOT, 4);
  assert.deepEqual(profile, reference.profiles);
  for (const [team, lanes] of Object.entries(expected)) {
    assert.deepEqual(Object.keys(profile[team]).sort(), ['bottom', 'mid', 'top']);
    for (const [lane, roles] of Object.entries(lanes)) for (const [role, [cfgId, templateId]] of Object.entries(roles)) {
      const entry = profile[team][lane][role];
      assert.equal(entry.cfgId, cfgId); assert.equal(entry.templateId, templateId);
      assert.equal(entry.sourceProof.renderQualitySlot, 4);
      assert.equal(entry.sourceProof.camp, team === 'blue' ? 1 : 2);
      assert.ok(entry.localizedName.length > 0);
      const region = scene.soldierRegions.find((r) => r.componentPathId === entry.sourceProof.regionComponentPathId);
      assert.equal(region.waveId, entry.sourceProof.waveId);
      const wave = scene.reachableWaves.find((w) => w.waveId === region.waveId);
      const rows = wave.soldiers.flatMap((s) => s.monsterRows).filter((r) => r.cfgId === entry.cfgId);
      assert.ok(rows.length > 0);
      assert.ok(rows.every((r) => r.soldierType === (role === 'fighter' ? 1 : 2)));
      assert.equal(rows[0].localizedName.text, entry.localizedName);
      assert.equal(rows[0].actorInfo.text, entry.sourceProof.actorInfoPath);
      assert.equal(reference.sourceEnums.RES_SOLDIER_TYPE.values[entry.sourceProof.soldierTypeEnum].value, entry.sourceProof.soldierType);
      assert.equal(reference.sourceEnums.RES_SOLDIER_ROUTE_TYPE.values[entry.sourceProof.routeEnum].value, wave.routeType);
    }
  }
});

test('profile root PPtrs and canonical asset paths match the exact registry join and exported rigs', async () => {
  for (const lanes of Object.values(profile)) for (const roles of Object.values(lanes)) for (const entry of Object.values(roles)) {
    const asset = entities[entry.templateId];
    assert.equal(entry.manifest, `/assets/native/entities/${asset.manifest}`);
    assert.equal(entry.rig, `/assets/native/entities/${asset.rig}`);
    assert.equal(entry.animations, `/assets/native/entities/${asset.animations}`);
    const resource = templates.actorInfos.find((a) => a.logicalActorInfoPath === entry.sourceProof.actorInfoPath);
    const lod = resource.lodSlots.find((l) => l.index === 4);
    assert.equal(lod.exactRenderTemplate.templateId, entry.templateId);
    assert.equal(lod.fullRegistryKey, entry.sourceProof.lodRegistryKey);
    assert.equal(lod.canonicalPath, entry.sourceProof.canonicalPrefabPath);
    assert.equal(lod.fileKey, entry.sourceProof.rootPPtr.fileKey);
    assert.equal(lod.pathId, entry.sourceProof.rootPPtr.gameObjectPathId);
    assert.equal(typeof lod.pathId, 'string');
    const rig = await json(entry.rig); const roots = rig.nodes.filter((n) => n.parent < 0);
    assert.equal(roots.length, 1);
    assert.equal(roots[0].fileKey, lod.fileKey); assert.equal(roots[0].gameObjectId, lod.pathId);
    const manifest = await json(entry.manifest);
    const main = Object.values(manifest.materials).flatMap((m) => m.textures).filter((t) => t.slot === '_MainTex');
    assert.equal(main.length, 1);
    assert.equal(entry.texture, `${entry.manifest.slice(0, entry.manifest.lastIndexOf('/') + 1)}${main[0].file}`);
    assert.deepEqual(entry.textureScale, [main[0].scale.x, main[0].scale.y]);
    assert.deepEqual(entry.textureOffset, [main[0].offset.x, main[0].offset.y]);
    assert.equal(await digest(`public${entry.texture}`), main[0].sha256);
  }
});

test('corpse retention uses the actual named Dead clip and its serialized source identity', async () => {
  for (const lanes of Object.values(profile)) for (const roles of Object.values(lanes)) for (const entry of Object.values(roles)) {
    const animations = await json(entry.animations);
    const dead = animations.clips.filter((c) => c.name === 'Dead' && c.file);
    assert.equal(dead.length, 1);
    assert.equal(entry.deathClipSeconds, dead[0].duration);
    const clip = await json(entry.sourceProof.deathClipSource.decodedFile);
    assert.equal(clip.name, 'Dead'); assert.equal(clip.duration, entry.deathClipSeconds);
    assert.equal(entry.sourceProof.deathClipSource.fileKey, dead[0].source.file_key);
    assert.equal(entry.sourceProof.deathClipSource.pathId, String(dead[0].source.path_id));
    assert.equal(await digest(`public${entry.sourceProof.deathClipSource.decodedFile}`), entry.sourceProof.sourceHashes.deadClip);
  }
});

test('raw first-wave counts and ticks stay source evidence without a scheduler conversion', async () => {
  assert.equal(reference.initialSerializedWaves.length, 6);
  for (const initial of reference.initialSerializedWaves) {
    const wave = scene.reachableWaves.find((w) => w.waveId === initial.waveId);
    assert.deepEqual(initial.rawTiming, Object.fromEntries(['repeatNum', 'repeatTimeTick', 'startWaitTick', 'intervalTick', 'spawnInterval'].map((k) => [k, wave[k]])));
    assert.deepEqual(initial.rawCounts, { fighter: initial.lane === 'mid' ? 2 : 1, mage: 2 });
    assert.equal('spawnIntervalSeconds' in initial, false);
  }
  for (const [path, expectedHash] of Object.entries(api.NATIVE_MINION_PROFILE_PROVENANCE.inputs)) assert.equal(await digest(path), expectedHash, path);
});


test('all twelve native Animation components own the exact runtime relative-path root and source clip list', async () => {
  const roots = await json('/reference/native-entities/minion-animation-roots.json');
  assert.equal(roots.templates.length, 12);
  for (const source of roots.templates) {
    const entry = profile[source.team][source.lane][source.role];
    assert.equal(entry.templateId, source.templateId);
    assert.deepEqual(entry.sourceProof.animationRoot.component, source.animationComponent);
    assert.deepEqual(source.animationOwner, source.prefabRoot);
    assert.equal(source.relativeRootPath, '');
    const rig = await json(entry.rig);
    const model = api.createNativeHeroRig(rig, new api.MeshBasicMaterial());
    assert.equal(model.userData.nativeAnimationRootPathId, source.animationRootTransform.pathId);
    assert.equal(entry.sourceProof.animationRoot.transform.pathId, model.userData.nativeAnimationRootPathId);
    const animations = await json(entry.animations);
    const clipRefs = animations.clips.map((c) => `${c.source.file_key}:${c.source.path_id}`).sort();
    assert.deepEqual(clipRefs, source.clipReferences.map((r) => `${r.fileKey}:${r.pathId}`).sort());
    const defaultClip = animations.clips.find((c) => c.source.file_key === source.defaultAnimationReference.fileKey && String(c.source.path_id) === source.defaultAnimationReference.pathId);
    assert.equal(defaultClip.name, 'Idle');
    assert.equal(source.componentFlags.m_PlayAutomatically, true);
    for (const clip of source.exportedClips) assert.equal(clip.emptyPathTracks.length, 0);
  }
});
