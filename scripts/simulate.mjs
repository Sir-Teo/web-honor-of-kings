import {parseArgs} from 'node:util';
import {writeFile, mkdir, readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
import {heroes, loadSimulation, compileSimulation, simulate, measureProjection} from './simulation.mjs';

const {values} = parseArgs({options: {
  hero: {type: 'string', default: 'all'}, seconds: {type: 'string', default: '60'},
  seed: {type: 'string', default: '1'}, perf: {type: 'boolean', default: false}, out: {type: 'string'},
  replay: {type: 'string'}, river: {type: 'boolean', default: false},
}});
if(values.replay&&process.argv.slice(2).some(a=>/^--(?:hero|seed|seconds|river)(?:=|$)/.test(a)))throw Error('--replay uses the saved hero, seed and frames; omit --hero/--seed/--seconds/--river');
const selected = values.hero === 'all' ? (values.river?[...heroes,'oriel']:heroes) : [values.hero];
const started = performance.now();
const module = values.replay ? await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';") : await loadSimulation();
const bundleAndLoadMs = performance.now() - started;
const replay=values.replay?JSON.parse(await readFile(values.replay,'utf8')):null;
const results = (values.replay ? [null] : selected).map(hero => {
  let game,report;
  if(values.replay){
    const result=module.SimulationSession.fromReplay(replay);
    game=result.session.game;report=result.session.report();
    report.expectedMatched=result.matched;
    report.replayDifference=result.difference;
    report.digest=createHash('sha256').update(result.session.fingerprint()).digest('hex');
    if(result.matched===false)process.exitCode=1;
  }else ({game,report}=simulate(module.Game,{hero,mode:values.river?'river':'practice',seconds:Number(values.seconds),seed:Number(values.seed)}));
  if (values.perf) {
    report.diagnostics = measureProjection(game, 'renderState');
    if (game.sceneState) report.scene = measureProjection(game, 'sceneState');
  }
  return report;
});
const output = {scope: 'Host CPU simulation; excludes GPU, assets, browser layout and mobile device performance',
  bundleAndLoadMs, totalMs: performance.now() - started, results};
const json = JSON.stringify(output, null, 2) + '\n';
if (values.out) { await mkdir(dirname(values.out), {recursive: true}); await writeFile(values.out, json); }
process.stdout.write(json);
