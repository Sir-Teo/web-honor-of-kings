import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const compiled = await build({ entryPoints: ['src/native-hero-profile.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const { NATIVE_HERO_PROFILE, NATIVE_HERO_PROFILE_PROVENANCE } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const actor = JSON.parse(await readFile('public/reference/native-actorinfo/hero-actorinfo.json', 'utf8'));
const proof = JSON.parse(await readFile('public/reference/native-actorinfo/native-loader-proof.json', 'utf8'));
const paths = JSON.parse(await readFile('public/reference/native-actorinfo/resource-path-proof.json', 'utf8'));

test('base battle scales come from exact Shared ActorInfo transform slot1, preserving decimal/nativefloat precision', () => {
  for (const [id, nativeId, scale] of [['arthur', 166, 1.05], ['angela', 142, 1], ['hou-yi', 169, 1]]) {
    const entry = NATIVE_HERO_PROFILE[id]; assert.equal(entry.heroId, nativeId);
    assert.equal(entry.battleScale, scale); assert.equal(entry.battleScaleNativeFloat32, Math.fround(scale));
    const source = actor.heroes.find((h) => h.heroId === nativeId);
    const config = source.fields.TransConfigs.children[1];
    assert.equal(Number(config.children.find((c) => c.tag === 'Scale').text), entry.battleScale);
    assert.deepEqual(entry.battleOffset, { x: 0, y: 0, z: 0 });
    assert.equal(entry.sourceProof.transformConfigIndex, 1);
    assert.equal(entry.sourceProof.actorInfoKey, paths.oracles.find((o) => o.label === `hero${nativeId}-actorinfo`).full64Key);
    assert.equal(entry.sourceProof.getScaleCodeSha256, proof.methods.find((m) => m.name === 'GetScale').sha256);
    assert.equal(entry.sourceProof.getTransformConfigCodeSha256, proof.methods.find((m) => m.name === 'GetTransformConfigIfHaveOne').sha256);
  }
  assert.notEqual(NATIVE_HERO_PROFILE.arthur.battleScale, Number(actor.heroes.find((h) => h.heroId === 166).fields.LobbyScale.text));
});

test('render scale provenance hashes retain the exact original XML and code/path proof sources', async () => {
  for (const [path, hash] of Object.entries(NATIVE_HERO_PROFILE_PROVENANCE.inputs)) assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'), hash, path);
});
test('normal-world HUD height follows ActorInfo integer and proved native float32 consumer',async()=>{
 const hud=JSON.parse(await readFile('public/reference/native-hud-overhead/height-policy.json','utf8'));
 assert.equal(hud.floatMultiplierBits,'0x3a83126f');
 for(const entry of Object.values(NATIVE_HERO_PROFILE)){
  const source=actor.heroes.find(h=>h.heroId===entry.heroId);
  assert.equal(entry.hudHeightNativeUnits,Number(source.fields.hudHeight.text));
  assert.equal(entry.heroHudHeightWorld,Math.fround(Math.fround(entry.hudHeightNativeUnits)*Math.fround(0.001)));
  assert.equal(entry.heroHudHeightWorld,3.000000238418579);
  assert.equal(entry.sourceProof.hudHeightConsumerRva,'0x68d0330');
 }
});
