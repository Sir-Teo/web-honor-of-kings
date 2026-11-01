import {parseArgs} from 'node:util';
import {writeFile, mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import {heroes, loadSimulation, simulate, measureProjection} from './simulation.mjs';

const {values} = parseArgs({options: {
  hero: {type: 'string', default: 'all'}, seconds: {type: 'string', default: '60'},
  seed: {type: 'string', default: '1'}, perf: {type: 'boolean', default: false}, out: {type: 'string'},
}});
const selected = values.hero === 'all' ? heroes : [values.hero];
const started = performance.now();
const {Game} = await loadSimulation();
const bundleAndLoadMs = performance.now() - started;
const results = selected.map(hero => {
  const {game, report} = simulate(Game, {hero, seconds: Number(values.seconds), seed: Number(values.seed)});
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
