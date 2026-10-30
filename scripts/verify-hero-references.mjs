import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
const root = process.cwd();
const manifest = JSON.parse(await fs.readFile(path.join(root, 'public/reference/official-heroes/asset-manifest.json'), 'utf8'));
for (const asset of manifest.assets) {
  const resolved = path.resolve(root, asset.path);
  if (!resolved.startsWith(path.join(root, 'public/assets/heroes') + path.sep)) throw new Error(`Invalid asset path: ${asset.path}`);
  const bytes = await fs.readFile(resolved);
  const hash = crypto.createHash('sha256').update(bytes).digest('hex');
  if (bytes.length !== asset.bytes || hash !== asset.sha256) throw new Error(`Reference mismatch: ${asset.path}`);
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpeg = bytes[0] === 255 && bytes[1] === 216;
  if (!(png || jpeg)) throw new Error(`Unsupported image signature: ${asset.path}`);
}
console.log(`Verified ${manifest.assets.length} retained publisher images against acquisition hashes. This does not prove APK-version or rendered-game parity.`);
