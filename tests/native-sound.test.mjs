import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const built = await build({ entryPoints: ['src/native-sound.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const { selectNativeSound, inspectNativeSoundRoute, NativeSoundPlayer } = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const houYi = JSON.parse(await readFile('public/assets/native/audio/wwise-plan.json', 'utf8'));
const arthur = JSON.parse(await readFile('public/assets/native/audio/arthur/wwise-plan.json', 'utf8'));
const houManifest = JSON.parse(await readFile('public/assets/native/audio/manifest.json', 'utf8'));
const arthurManifest = JSON.parse(await readFile('public/assets/native/audio/arthur/manifest.json', 'utf8'));
const meiLin = JSON.parse(await readFile('public/assets/native/audio/mei-lin/wwise-plan.json', 'utf8'));
const meiLinManifest = JSON.parse(await readFile('public/assets/native/audio/mei-lin/manifest.json', 'utf8'));
const pluginProof = JSON.parse(await readFile('public/reference/native-audio-plugin.json', 'utf8'));

test('Angela 142 joins full64 ActorInfo to native MeiLin bank and retains base package provenance', async () => {
  const proof = JSON.parse(await readFile('public/reference/native-actorinfo/resource-path-proof.json', 'utf8'));
  const oracle = proof.oracles.find((entry) => entry.label === 'hero142-actorinfo');
  const bytes = Buffer.from(oracle.canonicalPath);
  let forward = 0x5bd1e995, reverse = 0xab9423a7;
  for (const byte of bytes) forward = (Math.imul(forward, 33) ^ byte) >>> 0;
  for (const byte of [...bytes].reverse()) reverse = (Math.imul(reverse, 33) ^ byte) >>> 0;
  const key = Buffer.alloc(8); key.writeUInt32LE(forward); key.writeUInt32LE(reverse, 4);
  assert.equal(key.toString('hex'), '302cceb702fb5312');
  assert.equal(oracle.full64Key, key.toString('hex')); assert.equal(oracle.expectedKey, oracle.full64Key);
  const actors = JSON.parse(await readFile('public/reference/native-actorinfo/hero-actorinfo.json', 'utf8'));
  const actor = actors.heroes.find((entry) => entry.heroId === 142);
  assert.equal(actor.key, oracle.full64Key);
  assert.ok(actor.soundBanks.includes('Hero_MeiLin_SFX'));
  const xml = await readFile(`public/reference/native-actorinfo/${actor.xml}`);
  assert.equal(createHash('sha256').update(xml).digest('hex'), actor.sha256);
  assert.match(meiLinManifest.logicalPackagePath, /\/Hero_MeiLin_SFX\.pck$/);
  assert.equal(meiLinManifest.resourceVersion, '12.1.1.6');
  const requested = [], audio = context();
  const player = new NativeSoundPlayer({ context: audio.ctx, fetch: async (url) => {
    requested.push(url);
    return { ok: true, json: async () => url.endsWith('manifest.json') ? meiLinManifest : meiLin };
  } });
  await player.load('angela');
  assert.deepEqual(requested, ['/assets/native/audio/mei-lin/manifest.json', '/assets/native/audio/mei-lin/wwise-plan.json']);
  assert.equal(player.reference.resourceVersion, '12.1.1.6'); player.dispose();
});

test('native Hou Yi Attack chooses source children and obeys global avoid-repeat1', () => {
  const event = houYi.events.find((entry) => entry.name === 'Play_HouYi_Attack');
  const action = houYi.nodes[String(event.actions[0])];
  const container = houYi.nodes[action.target.value];
  assert.equal(container.policy.wAvoidRepeatCount.value, '1');
  assert.equal(container.policy.bIsGlobal.value, '1');
  assert.equal(container.policy.eMode.value, '0');
  assert.equal(container.playlist.length, 3);
  let state = { history: {} }, previous = null; const seen = new Set();
  for (let index = 0; index < 30; index++) {
    const selected = selectNativeSound(houYi, event.name, state, () => index % 3 / 3);
    assert.deepEqual(selected.limits, []); assert.equal(selected.leaves.length, 1);
    const leaf = selected.leaves[0];
    assert.ok(event.mediaIds.includes(leaf.mediaId));
    assert.notEqual(leaf.mediaId, previous); seen.add(leaf.mediaId); previous = leaf.mediaId;
    state = selected.nextState;
  }
  assert.equal(seen.size, 3);
});

test('native Arthur Skill_B_Stop never becomes playback from affected media IDs', () => {
  const event = arthur.events.find((entry) => entry.name === 'Play_YaSeWang_Skill_B_Stop');
  assert.ok(event.mediaIds.length > 0, 'fixture has affected media that must not be played');
  const selected = selectNativeSound(arthur, event.name);
  assert.deepEqual(selected.leaves, []); assert.equal(selected.stopTargets.length, 1);
  assert.deepEqual(selected.limits, []);
  assert.equal(arthur.nodes[String(event.actions[0])].type, 'CAkActionStop');
});

test('native route preserves explicit gain and reports unresolved bus FX/RTPC', () => {
  const selected = selectNativeSound(houYi, 'Play_HouYi_Attack', { history: {} }, () => 0);
  const route = inspectNativeSoundRoute(houYi, selected.leaves[0]);
  assert.ok(route.route.includes(selected.leaves[0].nodeId));
  assert.ok(route.limits.some((message) => /native FX|RTPC/.test(message)));
  const container = houYi.nodes['872895982'];
  assert.ok(container.properties.some((property) => property.name.includes('[MakeUpGain]') && property.values[0].value === '-6.0'));
  assert.ok(Number.isFinite(route.gainDb));
});

test('source Init Wwise Gain contributes its exact static -7 dB and dynamic effects stay blocked', () => {
  const fx = houYi.nodes['230177524'];
  assert.equal(fx.pluginId.format, '0x008B0003 [Wwise Gain]');
  assert.equal(fx.pluginParameters.fFullbandGain.value, '-7.0');
  assert.equal(fx.pluginParameters.fLFEGain.value, '0.0');
  const selection = { nodeId: 500958355, mediaId: 0, path: [] };
  const withGain = inspectNativeSoundRoute(houYi, selection);
  const withoutGain = structuredClone(houYi);
  withoutGain.nodes['500958355'].fxIds = withoutGain.nodes['500958355'].fxIds.filter((id) => id !== 230177524);
  assert.equal(withGain.gainDb - inspectNativeSoundRoute(withoutGain, selection).gainDb, -7);
  assert.ok(!withGain.limits.some((message) => message.includes('native FX 230177524')));
  const dynamic = structuredClone(houYi);
  dynamic.nodes['230177524'].stateGroupCount.value = '1';
  assert.ok(inspectNativeSoundRoute(dynamic, selection).limits.some((message) => message.includes('native FX 230177524')));
});

test('serialized Init flags exclude bypassed Delay and disabled HDR without admitting active unknown effects', () => {
  const master = houYi.nodes['3803692087'];
  assert.equal(master.processing.bitsFXBypass.value, '2');
  assert.equal(master.processing.bIsHdrBus.value, '0');
  const delaySlot = master.fxSlots.find((slot) => slot.id.value === '759319172');
  assert.equal(delaySlot.index.value, '1');
  const leaf = selectNativeSound(houYi, 'Play_HouYi_Attack', undefined, () => 0).leaves[0];
  const route = inspectNativeSoundRoute(houYi, leaf);
  assert.ok(!route.limits.some((message) => message.includes('native FX 759319172')));
  assert.ok(!route.limits.some((message) => message.startsWith('Object 3803692087 has unsupported HDRBus')));
  assert.ok(route.limits.some((message) => message.includes('HDRBus')), 'active HDR bus remains blocked');
  assert.ok(!route.limits.some((message) => message.includes('native FX 1154884426')));
  assert.equal(pluginProof.registration.encodedBankPluginId, '0x03E80FA3');
  assert.deepEqual(pluginProof.execute.map((i) => i.bytes), ['c0035fd6']);
  assert.equal(pluginProof.engineCorroboration.inPlaceDispatch[2].operands, 'x2, [x2, #0x40]');
  assert.equal(pluginProof.effectVtable[8].target, '0x4e24');
  assert.ok(route.limits.some((message) => message.includes('native FX 736446480')));
  const unproven = structuredClone(houYi); unproven.init.bankSha256 = 'different source';
  assert.ok(inspectNativeSoundRoute(unproven, leaf).limits.some((message) => message.includes('native FX 1154884426')));
  assert.ok(route.limits.some((message) => message.includes('RTPC')));
});

function context() {
  const gains = [], sources = []; let resumed = 0, suspended = 0;
  const ctx = { state: 'running', destination: {},
    createGain() { const gain = { gain: { value: 1 }, connect() {}, disconnect() {} }; gains.push(gain); return gain; },
    createBufferSource() { sources.push({}); throw new Error('Unsupported native route must not start media'); },
    decodeAudioData() { throw new Error('Unsupported native route must not decode media'); },
    async resume() { resumed++; ctx.state = 'running'; }, async suspend() { suspended++; ctx.state = 'suspended'; }, async close() {} };
  return { ctx, gains, sources, counts: () => ({ resumed, suspended }) };
}

test('source-fixture player skips unsupported processing, stops do not fetch WAVs, and user mute stays separate', async () => {
  const audio = context(), requested = [];
  const data = new Map([
    ['/assets/native/audio/manifest.json', houManifest], ['/assets/native/audio/wwise-plan.json', houYi],
    ['/assets/native/audio/arthur/manifest.json', arthurManifest], ['/assets/native/audio/arthur/wwise-plan.json', arthur],
  ]);
  const player = new NativeSoundPlayer({ context: audio.ctx, masterGain: .4, fetch: async (url) => {
    requested.push(url); assert.ok(data.has(url), `Unexpected media request: ${url}`);
    return { ok: true, json: async () => data.get(url) };
  } });
  await player.load('hou-yi');
  const result = await player.playEvent('Play_HouYi_Attack');
  assert.equal(result.played, 0); assert.ok(result.limits.length > 0); assert.equal(audio.sources.length, 0);
  assert.equal(player.reference.resourceVersion, '12.1.1.6');
  player.setMuted(true); assert.equal(audio.gains[0].gain.value, 0);
  player.setMasterGain(.25); assert.equal(audio.gains[0].gain.value, 0);
  player.setMuted(false); assert.equal(audio.gains[0].gain.value, .25);
  await player.pause(); assert.equal(audio.counts().suspended, 1);
  await player.resume(); assert.equal(audio.counts().resumed, 1);
  await player.load('arthur');
  const stop = await player.playEvent('Play_YaSeWang_Skill_B_Stop');
  assert.equal(stop.played, 0); assert.equal(requested.length, 4);
  assert.equal(player.reference.resourceVersion, '12.1.1.7');
  player.dispose();
  assert.equal((await player.playEvent('Play_YaSeWang_Skill_A')).played, 0);
});
