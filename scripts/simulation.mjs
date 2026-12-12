import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export const heroes = ['arthur', 'angela', 'hou-yi'];
let gameModule;
export async function compileSimulation(source) {
  const result = await build({
    absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
    ...(source ? {stdin: {contents: source, loader: 'ts', resolveDir: fileURLToPath(new URL('../src/', import.meta.url))}} : {entryPoints: ['src/game.ts']}),
    bundle: true, write: false, platform: 'node', format: 'esm',
  });
  const directory = await mkdtemp(join(tmpdir(), 'hok-simulation-'));
  try {
    const path = join(directory, 'game.mjs');
    await writeFile(path, result.outputFiles[0].contents);
    return await import(pathToFileURL(path).href);
  } finally { await rm(directory, {recursive: true, force: true}); }
}

export function loadSimulation() {
  return gameModule ??= compileSimulation();
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}

/** Synchronous scope only: restore the caller's RNG even when a scenario fails. */
export function withSeed(seed, run) {
  const previous = Math.random;
  let state = seed >>> 0;
  Math.random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  try { return run(); } finally { Math.random = previous; }
}

/** Full Game, including AI, lane waves and jungle. No renderer or disabled systems. */
export function simulate(Game, {hero = 'angela', seconds = 60, seed = 1, mode = 'practice'} = {}) {
  if (!heroes.includes(hero) && !(mode==='river' && hero==='oriel')) throw new Error('Unknown hero: ' + hero);
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 3600) throw new Error('seconds must be in (0, 3600]');
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('seed must be a uint32');
  return withSeed(seed, () => {
    const game = new Game(hero,mode);
    const frames = Math.ceil(seconds * 1000 / 66);
    let completed = 0;
    const started = performance.now();
    for (; completed < frames && !game.matchResult; completed++) {
      const phase = Math.floor(completed / 90) % 4;
      const moves = [{x: 1, y: -1}, {x: 0, y: -1}, {x: -1, y: 0}, {x: 0, y: 0}];
      game.setInput({move: moves[phase], aim: {x: 1, y: -1}, pointerWorld: {x: 0, y: 0}, attack: true, targetMode: 'all'});
      if (completed % 45 === 0) game.castSkill(Math.floor(completed / 45) % 3);
      game.updateNativeLogic(66);
      game.updateNativeActors(66);
    }
    const simulationMs = performance.now() - started;
    const state = game.renderState();
    const digest = createHash('sha256').update(JSON.stringify(canonical({state, hud: game.snapshot()}))).digest('hex');
    return {game, report: {hero, seed, ...(game.watch ? {mode,winner:game.matchResult,captures:game.watch.snapshot().totals} : {}), requestedSeconds: seconds, simulatedSeconds: state.time,
      frames: completed, simulationMs, millisecondsPerFrame: simulationMs / completed,
      units: state.units.length, digest}};
  });
}

export function measureProjection(game, method, iterations = 1000) {
  for (let i = 0; i < 100; i++) game[method]();
  const samples = [];
  for (let batch = 0; batch < 5; batch++) {
    const started = performance.now();
    for (let i = 0; i < iterations; i++) game[method]();
    samples.push((performance.now() - started) * 1000 / iterations);
  }
  samples.sort((a, b) => a - b);
  return {medianMicroseconds: samples[2], samplesMicroseconds: samples};
}
