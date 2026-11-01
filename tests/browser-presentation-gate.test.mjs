import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const built = await build({entryPoints:['src/browser-presentation-gate.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {BrowserPresentationGate} = await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'));

test('frozen loading draws initially and again when assets become ready in portrait', () => {
  const gate = new BrowserPresentationGate();
  assert.equal(gate.consume(false), true);
  for (let frame = 0; frame < 120; frame++) assert.equal(gate.consume(false), false);
  gate.invalidate();
  assert.equal(gate.consume(false), true);
  assert.equal(gate.consume(false), false);
});

test('pause and match completion retain one settled image; resume renders every frame', () => {
  const gate = new BrowserPresentationGate();
  for (let cycle = 0; cycle < 3; cycle++) {
    for (let frame = 0; frame < 120; frame++) assert.equal(gate.consume(true), true);
    assert.equal(gate.consume(false), true);
    for (let frame = 0; frame < 120; frame++) assert.equal(gate.consume(false), false);
  }
});

test('resize and context restoration coalesce but each later invalidation redraws while frozen', () => {
  const gate = new BrowserPresentationGate();
  gate.consume(false);
  for (let cycle = 0; cycle < 3; cycle++) {
    gate.invalidate(); gate.invalidate();
    assert.equal(gate.consume(false), true);
    assert.equal(gate.consume(false), false);
  }
  gate.invalidate();
  assert.equal(gate.consume(true), true);
  assert.equal(gate.consume(false), true);
  assert.equal(gate.consume(false), false);
});
