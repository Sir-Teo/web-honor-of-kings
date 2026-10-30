import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const compiled = await build({ entryPoints: ['src/native-hero.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const { createNativeHeroRig, cloneNativeHero } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
// Use the bundle's own Matrix4/Vector3 constructors through built objects so
// comparisons exercise the exact Three version used by the browser loader.
for (const hero of ['arthur', 'angela', 'hou-yi']) {
  const data = JSON.parse(await readFile(`public/assets/native/heroes/${hero}.rig.json`, 'utf8'));
  test(`${hero}: Three skinning retains native weighted bind matrices under actor motion`, () => {
    const root = createNativeHeroRig(data, { dispose() {} });
    let mesh; root.traverse((object) => { if (object.isSkinnedMesh) mesh = object; });
    assert.ok(mesh); const bones = mesh.skeleton.bones;
    root.position.set(7, 2, -9); root.rotation.y = .73; root.updateMatrixWorld(true);
    for (let index = 0; index < data.positions.length / 3; index++) {
      const original = root.position.clone().fromArray(data.positions, index * 3);
      const expected = original.clone().set(0, 0, 0);
      for (let influence = 0; influence < 4; influence++) {
        const weight = data.skinWeights[index * 4 + influence];
        if (!weight) continue;
        const boneIndex = data.skinIndices[index * 4 + influence];
        const bind = root.matrixWorld.clone().fromArray(data.bindPoses, boneIndex * 16);
        expected.addScaledVector(original.clone().applyMatrix4(bind).applyMatrix4(bones[boneIndex].matrixWorld), weight);
      }
      const actual = mesh.applyBoneTransform(index, original.clone()).applyMatrix4(mesh.matrixWorld);
      assert.ok(actual.distanceTo(expected) < .00001, `vertex ${index} residual ${actual.distanceTo(expected)}`);
    }
    const cloned = cloneNativeHero(root); let clonedMesh;
    cloned.traverse((object) => { if (object.isSkinnedMesh) clonedMesh = object; });
    assert.notEqual(clonedMesh.skeleton.bones[0], bones[0]);
    assert.equal(clonedMesh.geometry, mesh.geometry, 'instances share immutable geometry');
    const before = bones[0].position.x; clonedMesh.skeleton.bones[0].position.x += 1;
    assert.equal(bones[0].position.x, before, 'animation pose changes stay local to each actor');
  });
}
