import {readFile, writeFile, mkdir, readdir, rm} from 'node:fs/promises';
import {resolve, dirname, relative, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync, gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const families = ['map-full', 'entities/tower-blue', 'entities/tower-red', 'entities/station-blue', 'entities/station-red'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function maybeRead(path) {
  try { return await readFile(path); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
async function objects(directory) {
  const result = [];
  for (const entry of (await readdir(directory, {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await objects(path));
    else if (entry.isFile() && entry.name.endsWith('.obj')) result.push(path);
  }
  return result;
}

/** Derived transport only: the recovered OBJ files remain the authoritative inputs. */
export async function packNativeMeshes({root = fileURLToPath(new URL('../', import.meta.url)), check = false} = {}) {
  const native = resolve(root, 'public/assets/native'), output = join(native, 'packed-meshes');
  const manifestPath = join(output, 'manifest.json');
  const priorBytes = await maybeRead(manifestPath);
  let prior = {files: []};
  try {
    if (priorBytes) prior = JSON.parse(priorBytes);
    if (!Array.isArray(prior.files)) throw new Error('Invalid generated mesh manifest');
  } catch (error) {
    if (check) throw error;
    prior = {files: []};
  }
  const files = [], stats = {meshes: 0, sourceBytes: 0, packedBytes: 0, updated: 0};
  for (const family of families) for (const path of await objects(join(native, family))) {
    const source = relative(native, path).split('\\').join('/');
    const bytes = await readFile(path), sourceSha256 = sha(bytes);
    const packed = source + '.bin', target = join(output, packed);
    const previous = prior.files.find(row => row.source === source);
    let compressed = await maybeRead(target), valid = false;
    if (compressed && previous?.sourceSha256 === sourceSha256 && previous.packedSha256 === sha(compressed)) {
      try { valid = gunzipSync(compressed).equals(bytes); } catch { /* Rebuild a damaged generated artifact. */ }
    }
    if (!valid) {
      if (check) throw new Error('Missing or stale packed mesh: ' + source);
      compressed = gzipSync(bytes, {level: 9});
      if (!gunzipSync(compressed).equals(bytes)) throw new Error('Mesh transport changed source bytes: ' + source);
      await mkdir(dirname(target), {recursive: true}); await writeFile(target, compressed); stats.updated++;
    }
    files.push({source, packed, sourceBytes: bytes.length, sourceSha256, packedBytes: compressed.length, packedSha256: sha(compressed)});
    stats.meshes++; stats.sourceBytes += bytes.length; stats.packedBytes += compressed.length;
  }
  const next = Buffer.from(JSON.stringify({schemaVersion: 1, format: 'gzip', files}, null, 2) + '\n');
  if (check) {
    if (!priorBytes?.equals(next)) throw new Error('Packed mesh manifest is stale');
  } else {
    // Only remove artifacts named by this generator's previous manifest.
    const retained = new Set(files.map(row => row.packed));
    for (const row of prior.files) if (!retained.has(row.packed)) {
      const path = resolve(output, row.packed);
      if (path.startsWith(output + '/')) await rm(path, {force: true});
    }
    await mkdir(output, {recursive: true});
    if (!priorBytes?.equals(next)) await writeFile(manifestPath, next);
  }
  return stats;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = performance.now();
  const stats = await packNativeMeshes({check: process.argv.includes('--check')});
  console.log(`Native mesh transport: ${stats.meshes} meshes, ${(stats.sourceBytes / 1e6).toFixed(2)} → ${(stats.packedBytes / 1e6).toFixed(2)} MB; ${stats.updated} updated; ${(performance.now() - started).toFixed(0)} ms`);
}
