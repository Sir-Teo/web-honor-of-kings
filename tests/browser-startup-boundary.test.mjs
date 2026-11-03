import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

test('hero-selection static import closure excludes match simulation, equipment and Three', async () => {
  const result = await build({entryPoints: ['src/bootstrap.ts'], bundle: true, splitting: true, write: false,
    outdir: '/tmp/hok-startup-boundary', format: 'esm', metafile: true, external: ['*.css'],
    define: {'import.meta.env.BASE_URL': JSON.stringify('/web-honor-of-kings/')}});
  const outputs = result.metafile.outputs, visited = new Set();
  const visit = path => {
    if (visited.has(path)) return;
    const output = outputs[path]; assert.ok(output, path); visited.add(path);
    for (const entry of output.imports) if (!entry.external && entry.kind !== 'dynamic-import') visit(entry.path);
  };
  visit(Object.keys(outputs).find(path => outputs[path].entryPoint === 'src/bootstrap.ts'));
  // Bootstrap deliberately awaits main; it is part of landing startup even
  // though Vite loads it dynamically after installing deployment URL handling.
  visit(Object.keys(outputs).find(path => outputs[path].entryPoint === 'src/main.ts'));
  const initial = [...visited].flatMap(path => Object.keys(outputs[path].inputs));
  assert.ok(initial.includes('src/heroes.ts'));
  for (const path of initial) assert.ok(!/node_modules\/three\/|src\/(?:game|items|native-equipment-profile|native-loading-manager|match-runtime|native-sparkforged-visual-profile)\.ts$/.test(path), path);
  const runtime = Object.values(outputs).find(output => output.entryPoint === 'src/match-runtime.ts');
  assert.ok(runtime, 'match remains an explicit dynamic import boundary');
  assert.ok(Object.values(outputs).some(output=>output.entryPoint==='src/native-sparkforged-viewer.ts'),'equipment inspection remains a separate lazy entry');
  assert.ok(Object.values(outputs).some(output => 'src/game.ts' in output.inputs));
});

test('lazy Three loader initialization preserves Pages URL resolution without rewriting external URLs', async () => {
  const source = "import'./src/native-loading-manager';export{DefaultLoadingManager}from'three';";
  const result = await build({stdin: {contents: source, resolveDir: process.cwd()}, bundle: true, write: false,
    format: 'esm', platform: 'node', define: {'import.meta.env.BASE_URL': JSON.stringify('/web-honor-of-kings/')}});
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', {value: {origin: 'https://example.test'}, configurable: true});
  try {
    const {DefaultLoadingManager: manager} = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
    assert.equal(manager.resolveURL('/assets/native/model.png'), '/web-honor-of-kings/assets/native/model.png');
    assert.equal(manager.resolveURL('/web-honor-of-kings/assets/native/model.png'), '/web-honor-of-kings/assets/native/model.png');
    assert.equal(manager.resolveURL('https://other.test/image.png'), 'https://other.test/image.png');
    assert.equal(manager.resolveURL('data:image/png;base64,AA=='), 'data:image/png;base64,AA==');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'location', previous); else delete globalThis.location;
  }
});
