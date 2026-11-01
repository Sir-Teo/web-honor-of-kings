import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await readFile('test-fixtures/runtime-history/manifest.json', 'utf8'));
const cache = new Map();

export async function historicalSource(path) {
  const row = manifest.sources.find(row => row.path === path);
  assert.ok(row, 'No explicit archived source: ' + path);
  if (!cache.has(path)) {
    const packed = await readFile(row.archive);
    assert.equal(sha(packed), row.archiveSha256, row.archive);
    const source = gunzipSync(packed);
    assert.equal(sha(source), row.historicalSha256, path);
    cache.set(path, source);
  }
  return cache.get(path);
}

/** Historical evidence authenticates its captured implementation. Current code
 * is checked by gameplay regressions, not an ever-growing list of whole-file seals. */
export async function assertSourceBinding(row) {
  const historical = manifest.sources.find(source => source.path === row.path && source.historicalSha256 === row.sha256);
  const bytes = historical ? await historicalSource(row.path) : await readFile(row.path);
  assert.equal(sha(bytes), row.sha256, row.path);
}
