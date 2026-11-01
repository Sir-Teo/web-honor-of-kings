import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const result = await build({stdin: {contents: "export {assetSha256} from './src/asset-sha256';export {loadNativeLegacyPoseClip} from './src/native-legacy-pose-player';export {nativeLegacyPoseProfile} from './src/native-legacy-pose-profile';", resolveDir: process.cwd()}, bundle: true, write: false, platform: 'node', format: 'esm'});
const api = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function withCrypto(value, run) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', {value, configurable: true});
  try { await run(); } finally {
    if (original) Object.defineProperty(globalThis, 'crypto', original); else delete globalThis.crypto;
  }
}

test('native and Wi-Fi HTTP hashing agree on known text, binary and SHA block-boundary inputs', async () => {
  assert.equal(await api.assetSha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(await api.assetSha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const inputs = ['', 'abc', '王者荣耀 · exact source\n', ...[0, 1, 55, 56, 63, 64, 65, 127, 128, 129, 1024, 1048576].map(length => Uint8Array.from({length}, (_, i) => (i * 73 + 19) & 255).buffer)];
  for (const crypto of [webcrypto, {}, undefined]) await withCrypto(crypto, async () => {
    for (const input of inputs) {
      const before = typeof input === 'string' ? input : new Uint8Array(input).slice();
      assert.equal(await api.assetSha256(input), sha(typeof input === 'string' ? input : new Uint8Array(input)));
      assert.deepEqual(typeof input === 'string' ? input : new Uint8Array(input), before);
    }
  });
});

test('available native hashing stays the fast path and digest errors remain visible', async () => {
  let calls = 0;
  await withCrypto({subtle: {async digest(algorithm, bytes) {
    calls++; assert.equal(algorithm, 'SHA-256'); return webcrypto.subtle.digest(algorithm, bytes);
  }}}, async () => assert.equal(await api.assetSha256('source'), sha('source')));
  assert.equal(calls, 1);
  await withCrypto({subtle: {async digest() { throw new Error('native digest failed'); }}}, async () => {
    await assert.rejects(() => api.assetSha256('source'), /native digest failed/);
  });
});

test('real source clips still reject corruption and retry successfully without Web Crypto', async () => {
  const hero = 'angela', row = api.nativeLegacyPoseProfile.heroes[hero].clips.find(row => row.name === 'Run');
  const bytes = await readFile('public/assets/native/heroes/source-animations/' + row.sourceCurveFile);
  const original = globalThis.fetch; let corrupt = true, requests = 0;
  globalThis.fetch = async url => {
    requests++; assert.equal(url, '/assets/native/heroes/source-animations/' + row.sourceCurveFile);
    return new Response(corrupt ? '{}' : bytes);
  };
  try {
    await withCrypto({}, async () => {
      await assert.rejects(() => api.loadNativeLegacyPoseClip(hero, row.name), /hash mismatch/);
      corrupt = false;
      const verified = await api.loadNativeLegacyPoseClip(hero, row.name);
      assert.equal(verified.curveSha256, row.sourceCurveSha256);
      assert.equal(verified.curveSha256, sha(bytes));
      assert.deepEqual(verified.clip, JSON.parse(bytes.toString('utf8')));
      assert.equal(await api.loadNativeLegacyPoseClip(hero, row.name), verified);
      assert.equal(requests, 2, 'only authenticated successful loads are cached');
    });
  } finally { globalThis.fetch = original; }
});
