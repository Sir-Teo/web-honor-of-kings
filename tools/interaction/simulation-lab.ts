import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {AngelaS2SlowScenario,HouYiS2SlowScenario,type SlowScenarioCommand} from './combat-slow-scenario';
import {FountainScenario,type FountainCommand} from './fountain-scenario';
import {ArthurSpinScenario,type SpinCommand} from './arthur-spin-scenario';
const hero = document.querySelector<HTMLSelectElement>('#hero')!;
const seed = document.querySelector<HTMLInputElement>('#seed')!;
const summary = document.querySelector<HTMLElement>('#summary')!;
const report = document.querySelector<HTMLOutputElement>('#report')!;
const map = document.querySelector<HTMLCanvasElement>('#map')!;
const ctx = map.getContext('2d')!;
const scenario = document.querySelector<HTMLSelectElement>('#scenario')!;
const rank = document.querySelector<HTMLSelectElement>('#rank')!;
const spinTarget=document.querySelector<HTMLSelectElement>('#spin-target')!;
let game: Game, randomState = 42, frames = 0, totalCpuMs = 0;
let scenarioHero: HeroId, scenarioSeed: number;
let prepared: AngelaS2SlowScenario | HouYiS2SlowScenario | null = null, worldHero = hero.value as HeroId;
let fountain: FountainScenario | null = null;
let spin: ArthurSpinScenario | null = null;
let scenarioKind = 'world', scenarioRank = 1;
let scenarioSpinTarget:'hero'|'minion'='hero';
type Command = {frame: number; kind: SlowScenarioCommand | FountainCommand | SpinCommand};
let commands: Command[] = [];
function seeded<T>(run: () => T) {
  const previous = Math.random;
  Math.random = () => { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296; };
  try { return run(); } finally { Math.random = previous; }
}
function reset() {
  const value = Number(seed.value);
  if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) throw Error('Seed must be an integer between 0 and 4294967295');
  scenarioKind = scenario.value; scenarioRank = Number(rank.value);
  scenarioSpinTarget=spinTarget.value as 'hero'|'minion';
  const combat = scenarioKind === 'angela-s2' || scenarioKind === 'hou-yi-s2' || scenarioKind === 'arthur-s2';
  scenarioHero = combat ? 'arthur' : worldHero;
  hero.value = scenarioHero; hero.disabled = combat;
  scenarioSeed = value; randomState = value; frames = 0; totalCpuMs = 0; commands = [];
  prepared = scenarioKind === 'angela-s2' ? seeded(() => new AngelaS2SlowScenario(scenarioRank))
    : scenarioKind === 'hou-yi-s2' ? seeded(() => new HouYiS2SlowScenario(scenarioRank)) : null;
  fountain = scenarioKind === 'fountain' ? seeded(() => new FountainScenario(scenarioHero)) : null;
  spin = scenarioKind === 'arthur-s2' ? seeded(() => new ArthurSpinScenario(scenarioRank,scenarioSpinTarget)) : null;
  game = prepared?.game ?? fountain?.game ?? spin?.game ?? seeded(() => new Game(scenarioHero));
  document.querySelector<HTMLElement>('#rank-control')!.hidden = !prepared&&!spin;
  document.querySelector<HTMLElement>('#combat-controls')!.hidden = !prepared;
  document.querySelector<HTMLElement>('#fountain-controls')!.hidden = !fountain;
  document.querySelector<HTMLElement>('#spin-controls')!.hidden = !spin;
  document.querySelector<HTMLElement>('#spin-target-control')!.hidden = !spin;
  if (prepared) {
    const caster = prepared.casterHero === 'angela' ? 'Angela' : 'Hou Yi';
    document.querySelector('#combat-description')!.textContent = `Controlled scene: stationary ${caster} casts S2 at Arthur through the real skill and area path. AI, waves and regeneration are disabled; the target's movement baseline is 3600. Remove the area to isolate slow expiry.`;
  }
}
function command(kind: Command['kind']) {
  if (kind === 'cast-s2' || kind === 'remove-pool') return prepared?.command(kind);
  if (kind === 'cast-spin' || kind === 'move-spin-caster') return spin?.command(kind);
  return fountain?.command(kind);
}
function advance(count: number, script?: readonly Command[]) {
  const started = performance.now();
  let cursor = 0;
  const replayCommands = () => {
    while (script && cursor < script.length && script[cursor].frame === frames) {
      command(script[cursor++].kind);
    }
  };
  seeded(() => {
    for (let i = 0; i < count && !game.matchResult; i++, frames++) {
      replayCommands();
      if (prepared) prepared.prepareInput();
      else if (fountain) fountain.prepareInput();
      else if (spin) spin.prepareInput();
      else {
        const moves = [{x: 1, y: -1}, {x: 0, y: -1}, {x: -1, y: 0}, {x: 0, y: 0}];
        game.setInput({move: moves[Math.floor(frames / 90) % 4], aim: {x: 1, y: -1}, pointerWorld: {x: 0, y: 0}, attack: true, targetMode: 'all'});
        if (frames % 45 === 0) game.castSkill(Math.floor(frames / 45) % 3);
      }
      game.updateNativeLogic(66); game.updateNativeActors(66);
    }
    replayCommands();
  });
  totalCpuMs += performance.now() - started;
}
function fingerprint() {
  const diagnostics = game.renderState();
  return JSON.stringify({scene: game.sceneState(), hud: game.snapshot(), frame: diagnostics.frame, slow: diagnostics.angelaSlow, control: diagnostics.angelaControl, afterglowSlow: diagnostics.afterglowSlow, fountain: diagnostics.fountain, spin: diagnostics.arthurSpin});
}
function show(message = '') {
  const scene = game.sceneState(), state = game.snapshot(), diagnostics = game.renderState();
  const slow = prepared?.report(diagnostics);
  const data = {scenario: scenarioKind, hero: scenarioHero, seed: scenarioSeed, frames, simulatedSeconds: state.time,
    simulationCpuMs: totalCpuMs, millisecondsPerTick: frames ? totalCpuMs / frames : 0,
    actors: scene.units.length, playerHealth: state.playerHealth, playerLevel: state.playerLevel,
    result: state.result, nativePhases: diagnostics.frame, slow, fountain: fountain?.report(diagnostics), spin: spin?.report(diagnostics), commands, message};
  report.textContent = JSON.stringify(data, null, 2);
  report.dataset.receipt = JSON.stringify(data);
  summary.textContent = `${state.time.toFixed(2)} s simulated · ${totalCpuMs.toFixed(1)} ms CPU · ${scene.units.length} actors${message ? ' · ' + message : ''}`;
  if (slow) document.querySelector('#combat-status')!.textContent = `Control ${slow.control.active ? 'active' : 'inactive'} · ${slow.control.remainingActionMs} ms remaining. Slow ${slow.slowPercent}% · movement ${slow.movementRaw} / ${slow.baselineMovementRaw} · active areas ${slow.activeAreas}`;
  if (fountain) {
    const f = fountain.report(diagnostics);
    document.querySelector('#fountain-status')!.textContent = `${f.inside ? 'Inside' : 'Outside'} fountain · HP ${f.health}/${f.maximumHealth} · mana ${f.mana}/${f.maximumMana} · next query in ${f.areas[0].clock.remainingMs} ms · ${f.hpPackets} HP packets`;
  }
  if(spin){
    const s=spin.report(diagnostics),cast=s.casts[0],clock=(ms:number|null|undefined)=>ms==null?'inactive':`${ms} ms`;
    document.querySelector('#spin-status')!.textContent=`Target HP ${s.targetHealth}/${s.targetMaximumHealth} · root ${clock(cast?.rootMs)} · child ${clock(cast?.childMs)} · ring ${clock(s.effects[0]?.actionMs)} · ${s.pendingHurts} pending hurt · ${s.hurtPackets} damage packets · caster ${s.animation||'ordinary'} · target ${s.targetAnimation||'ordinary'} · control ${s.targetControl?.entered?'active: '+s.targetControl.remainingActionMs+' ms remaining':'inactive'}`;
  }
  ctx.clearRect(0, 0, map.width, map.height);
  const controlled = prepared || fountain || spin;
  const mapPoint = (pos: {x: number; y: number}) => controlled
    ? {x: map.width / 2 + (pos.x - scene.player.pos.x) / 480 * map.width, y: map.height / 2 + (pos.y - scene.player.pos.y) / 480 * map.width}
    : {x: pos.x / scene.world.width * map.width, y: pos.y / scene.world.height * map.height};
  if (fountain) {
    const {center, radiusX, radiusY} = fountain.region, point = mapPoint(center), scale = map.width / 480;
    ctx.beginPath(); ctx.ellipse(point.x, point.y, radiusX * scale, radiusY * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#20675055'; ctx.fill(); ctx.strokeStyle = '#8edabb'; ctx.stroke();
  }
  if(spin)for(const area of scene.areas)if(area.nativeSpin){const point=mapPoint(area.pos),scale=map.width/480;
    ctx.beginPath();ctx.ellipse(point.x,point.y,spin.ringRadius.x*scale,spin.ringRadius.y*scale,0,0,Math.PI*2);ctx.strokeStyle='#e6ba57';ctx.stroke();}
  for (const unit of scene.units) {
    if (unit.dead) continue;
    ctx.fillStyle = unit.player ? '#ffe382' : unit.team === 'blue' ? '#6bd5fa' : unit.team === 'red' ? '#ff7f87' : '#8c9ca7';
    const {x, y} = mapPoint(unit.pos);
    ctx.beginPath(); ctx.arc(x, y, unit.player ? 5 : unit.kind === 'hero' ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
    if (prepared) { ctx.font = '14px system-ui'; ctx.fillText(unit.player ? 'Arthur target' : prepared.casterHero === 'angela' ? 'Angela caster' : 'Hou Yi caster', x + 10, y - 10); }
    if (fountain) {ctx.font = '14px system-ui'; ctx.fillText('Player', x + 10, y - 10);}
    if(spin){ctx.font='24px system-ui';ctx.textAlign=unit.player?'right':'left';ctx.fillText(unit.player?'Arthur':'Target',x+(unit.player?-16:16),y+(unit.player?-18:28));}
  }
}
function action(run: () => void) { try { run(); } catch (error) { summary.textContent = error instanceof Error ? error.message : String(error); } }
document.querySelector('#reset')!.addEventListener('click', () => action(() => { reset(); show(); }));
scenario.addEventListener('change', () => action(() => { reset(); show(); }));
rank.addEventListener('change', () => action(() => { reset(); show(); }));
spinTarget.addEventListener('change',()=>action(()=>{reset();show();}));
hero.addEventListener('change', () => action(() => { worldHero = hero.value as HeroId; reset(); show(); }));
for (const id of ['cast-s2', 'remove-pool', 'enter-fountain', 'leave-fountain', 'drain-resources', 'cast-spin', 'move-spin-caster'] as const) document.querySelector('#' + id)!.addEventListener('click', () => action(() => {
  const message = seeded(() => command(id)); if (message === undefined) return;
  commands.push({frame: frames, kind: id}); show(message);
}));
for (const [id, count] of [['step', 1], ['second', 16], ['minute', 910]] as const) {
  document.querySelector('#' + id)!.addEventListener('click', () => action(() => { advance(count); show(); }));
}
document.querySelector('#replay')!.addEventListener('click', () => action(() => {
  const previous = fingerprint(), count = frames, script = commands.map(command => ({...command}));
  scenario.value = scenarioKind; rank.value = String(scenarioRank); spinTarget.value=scenarioSpinTarget;hero.value = scenarioHero; seed.value = String(scenarioSeed);
  reset(); advance(count, script); commands = script;
  show(fingerprint() === previous ? 'Replay matched' : 'Replay mismatch');
}));
const initialScenario = new URLSearchParams(location.search).get('scenario');
if (initialScenario === 'angela-s2' || initialScenario === 'hou-yi-s2' || initialScenario === 'fountain' || initialScenario === 'arthur-s2') scenario.value = initialScenario;
reset(); show();
