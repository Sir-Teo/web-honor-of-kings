import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
const hero = document.querySelector<HTMLSelectElement>('#hero')!;
const seed = document.querySelector<HTMLInputElement>('#seed')!;
const summary = document.querySelector<HTMLElement>('#summary')!;
const report = document.querySelector<HTMLOutputElement>('#report')!;
const map = document.querySelector<HTMLCanvasElement>('#map')!;
const ctx = map.getContext('2d')!;
let game: Game, randomState = 42, frames = 0, totalCpuMs = 0;
let scenarioHero: HeroId, scenarioSeed: number;
function seeded<T>(run: () => T) {
  const previous = Math.random;
  Math.random = () => { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296; };
  try { return run(); } finally { Math.random = previous; }
}
function reset() {
  const value = Number(seed.value);
  if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) throw Error('Seed must be an integer between 0 and 4294967295');
  scenarioHero = hero.value as HeroId; scenarioSeed = value; randomState = value; frames = 0; totalCpuMs = 0;
  game = seeded(() => new Game(scenarioHero));
}
function advance(count: number) {
  const started = performance.now();
  seeded(() => {
    for (let i = 0; i < count && !game.matchResult; i++, frames++) {
      const moves = [{x: 1, y: -1}, {x: 0, y: -1}, {x: -1, y: 0}, {x: 0, y: 0}];
      game.setInput({move: moves[Math.floor(frames / 90) % 4], aim: {x: 1, y: -1}, pointerWorld: {x: 0, y: 0}, attack: true, targetMode: 'all'});
      if (frames % 45 === 0) game.castSkill(Math.floor(frames / 45) % 3);
      game.updateNativeLogic(66); game.updateNativeActors(66);
    }
  });
  totalCpuMs += performance.now() - started;
}
function fingerprint() { return JSON.stringify({scene: game.sceneState(), hud: game.snapshot(), frame: game.renderState().frame}); }
function show(message = '') {
  const scene = game.sceneState(), state = game.snapshot();
  const data = {hero: scenarioHero, seed: scenarioSeed, frames, simulatedSeconds: state.time,
    simulationCpuMs: totalCpuMs, millisecondsPerTick: frames ? totalCpuMs / frames : 0,
    actors: scene.units.length, playerHealth: state.playerHealth, playerLevel: state.playerLevel,
    result: state.result, nativePhases: game.renderState().frame, message};
  report.textContent = JSON.stringify(data, null, 2);
  report.dataset.receipt = JSON.stringify(data);
  summary.textContent = `${state.time.toFixed(2)} s simulated · ${totalCpuMs.toFixed(1)} ms CPU · ${scene.units.length} actors${message ? ' · ' + message : ''}`;
  ctx.clearRect(0, 0, map.width, map.height);
  for (const unit of scene.units) {
    if (unit.dead) continue;
    ctx.fillStyle = unit.player ? '#ffe382' : unit.team === 'blue' ? '#6bd5fa' : unit.team === 'red' ? '#ff7f87' : '#8c9ca7';
    ctx.beginPath(); ctx.arc(unit.pos.x / scene.world.width * map.width, unit.pos.y / scene.world.height * map.height, unit.player ? 5 : unit.kind === 'hero' ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
  }
}
function action(run: () => void) { try { run(); } catch (error) { summary.textContent = error instanceof Error ? error.message : String(error); } }
document.querySelector('#reset')!.addEventListener('click', () => action(() => { reset(); show(); }));
for (const [id, count] of [['step', 1], ['second', 16], ['minute', 910]] as const) {
  document.querySelector('#' + id)!.addEventListener('click', () => action(() => { advance(count); show(); }));
}
document.querySelector('#replay')!.addEventListener('click', () => action(() => {
  const previous = fingerprint(), count = frames;
  hero.value = scenarioHero; seed.value = String(scenarioSeed);
  reset(); advance(count);
  show(fingerprint() === previous ? 'Replay matched' : 'Replay mismatch');
}));
reset(); show();
