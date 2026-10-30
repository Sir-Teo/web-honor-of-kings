import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const output = await build({ stdin: { contents: "export {createNativeHeroRig} from './src/native-hero'; export {compileNativeAnimation, NativeHeroAnimator} from './src/native-animation'; export {AnimationMixer, MeshBasicMaterial} from 'three';export{prepareBrowserBasicAction}from'./src/browser-basic-action';export{nativeLegacyPoseProfile}from'./src/native-legacy-pose-profile';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node' });
const { createNativeHeroRig, compileNativeAnimation, NativeHeroAnimator, AnimationMixer, MeshBasicMaterial,prepareBrowserBasicAction,nativeLegacyPoseProfile } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
const manifest = JSON.parse(await readFile('public/assets/native/heroes/animations/manifest.json', 'utf8'));
for (const hero of ['hou-yi', 'angela']) {
  const rig = JSON.parse(await readFile(`public/assets/native/heroes/${hero}.rig.json`, 'utf8'));
  const entry = manifest.heroes[hero].clips.find((clip) => clip.file && clip.name === (hero === 'hou-yi' ? 'Idle' : 'Spell1'));
  const source = JSON.parse(await readFile(`public/assets/native/heroes/animations/${entry.file}`, 'utf8'));
  test(`${hero}: recovered animation paths reproduce source translation, scale and rotation orientation at a native sample`, () => {
    const root = createNativeHeroRig(rig, new MeshBasicMaterial());
    const { clip, missing } = compileNativeAnimation(root, source);
    const objects = new Map();
    function visit(object, parent) { const path = parent ? `${parent}/${object.name}` : object.name; objects.set(path, object); object.children.forEach((child) => visit(child, path)); }
    const prefab = root.children.find((child) => child.userData.nativePathId === root.userData.nativeAnimationRootPathId);
    objects.set('', prefab); prefab.children.forEach((child) => visit(child, ''));
    const animator = new NativeHeroAnimator(root, { clips: [source] });
    const event = { animationSequence: 1, animationName: hero === 'hou-yi' ? '' : source.name, stun: 0, channel: 0 };
    animator.update(0, event, false); animator.update(source.times[3], event, false);
    const mixer = animator.mixer;
    for (const track of source.tracks) {
      if (missing.includes(track.path)) continue;
      const matches = [...objects].filter(([path]) => path === track.path);
      assert.equal(matches.length, 1);
      const object = matches[0][1], expected = track.values.slice(3 * track.width, 4 * track.width);
      if (track.attribute === 'position') expected[0] *= -1;
      if (track.attribute === 'rotation') { expected[1] *= -1; expected[2] *= -1; }
      const bindingName = `${object.uuid}.${track.attribute === 'rotation' ? 'quaternion' : track.attribute}`;
      const bound = clip.tracks.find((entry) => entry.name === bindingName);
      for (let i = 0; i < track.width; i++) assert.ok(bound.values[3 * track.width + i] === Math.fround(expected[i]), 'raw converted key retained');
      const actual = (track.attribute === 'rotation' ? object.quaternion : object[track.attribute]).toArray();
      // Three's quaternion interpolation normalizes small source-compression
      // norm residuals. Compare orientation, and separately retain raw values
      // in the track data rather than modifying the recovered clip export.
      if (track.attribute === 'rotation') {
        const expectedNorm = Math.hypot(...expected), actualNorm = Math.hypot(...actual);
        for (let i = 0; i < 4; i++) { expected[i] /= expectedNorm; actual[i] /= actualNorm; }
        if (expected.reduce((dot, value, i) => dot + value * actual[i], 0) < 0) for (let i = 0; i < 4; i++) actual[i] *= -1;
      }
      for (let index = 0; index < expected.length; index++) assert.ok(Math.abs(actual[index] - expected[index]) < .00002, `${track.path}.${track.attribute}[${index}]`);
    }
    root.updateMatrixWorld(true);
    let mesh; root.traverse((object) => { if (object.isSkinnedMesh) mesh = object; });
    for (let index = 0; index < rig.positions.length / 3; index++) {
      const point = mesh.applyBoneTransform(index, root.position.clone().fromArray(rig.positions, index * 3));
      assert.ok(point.toArray().every(Number.isFinite));
    }
    mixer.stopAllAction(); mixer.uncacheRoot(root);
  });
}


test('a root-only projectile track cannot bind a nested weighted weapon bone', async () => {
  const rig = JSON.parse(await readFile('public/assets/native/heroes/hou-yi.rig.json', 'utf8'));
  const entry = manifest.heroes['hou-yi'].clips.find((clip) => clip.name === 'Idle');
  const source = JSON.parse(await readFile(`public/assets/native/heroes/animations/${entry.file}`, 'utf8'));
  assert.ok(source.tracks.some((track) => track.path === 'Bone041'), 'fixture contains root-only source channel');
  const root = createNativeHeroRig(rig, new MeshBasicMaterial());
  const { clip, missing } = compileNativeAnimation(root, source);
  let weighted;
  root.traverse((object) => { if (object.name === 'Bone041') weighted = object; });
  assert.ok(weighted && weighted.parent.name === 'Bip001 Spine1');
  assert.ok(missing.includes('Bone041'));
  assert.equal(clip.tracks.some((track) => track.name.startsWith(weighted.uuid + '.')), false);
});

test('ordinary basic speed reaches the actual animation clock and resets on the next idle action',async()=>{
 for(const[hero,skillId]of[['angela',14200],['arthur',16600],['hou-yi',16900]]){
  const root=createNativeHeroRig(JSON.parse(await readFile(`public/assets/native/heroes/${hero}.rig.json`,'utf8')),new MeshBasicMaterial());
  const clips=await Promise.all(['Atk1','Idle'].map(async name=>JSON.parse(await readFile('public/assets/native/heroes/animations/'+manifest.heroes[hero].clips.find(c=>c.name===name).file,'utf8'))));
  const legacy=hero==='arthur'?undefined:{hero,clips:new Map(await Promise.all(['Atk1','Idle'].map(async name=>{
   const row=nativeLegacyPoseProfile.heroes[hero].clips.find(c=>c.name===name);return[name,{clip:JSON.parse(await readFile('public/assets/native/heroes/source-animations/'+row.sourceCurveFile,'utf8')),curveSha256:row.sourceCurveSha256}];
  })))};
  const animator=new NativeHeroAnimator(root,{clips,legacy}),basic=prepareBrowserBasicAction(skillId,4300).animation;
  const state={animationSequence:1,animationName:'Atk1',basicAnimation:basic,heroId:hero,stun:0,channel:0};animator.update(.1,state,false);
  const attack=animator.mixer.existingAction(animator.clips.get('Atk1'));assert.equal(attack.getEffectiveTimeScale(),basic.speed);assert.ok(Math.abs(attack.time-.1*basic.speed)<1e-10);
  animator.update(0,{...state,animationSequence:2,animationName:'Idle'},false);assert.equal(animator.mixer.existingAction(animator.clips.get('Idle')).getEffectiveTimeScale(),1);
  if(legacy)assert.throws(()=>animator.update(0,{...state,animationSequence:3,basicAnimation:{...basic,clipSha256:'wrong'}},false),/Exact ordinary basic clip/);
  animator.mixer.stopAllAction();animator.mixer.uncacheRoot(root);
 }
});
