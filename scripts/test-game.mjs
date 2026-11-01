import {readdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';

const filters = process.argv.slice(2);
// The short loop exercises browser gameplay. npm test retains all source/evidence checks.
const files = (await readdir(new URL('../tests/', import.meta.url)))
  .filter(name => name.startsWith('browser-') && name.endsWith('.test.mjs'))
  .filter(name => !filters.length || filters.some(filter => name.includes(filter)))
  .sort().map(name => 'tests/' + name);
if (!files.length) throw new Error('No browser gameplay tests match: ' + filters.join(', '));
const child = spawn(process.execPath, ['--import', './scripts/reference-fixtures.mjs', '--test',
  '--test-concurrency=4', ...files], {stdio: 'inherit'});
child.on('error', error => { console.error(error); process.exitCode = 1; });
child.on('exit', (code, signal) => { process.exitCode = signal ? 1 : (code ?? 1); });
