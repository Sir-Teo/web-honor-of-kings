import {assertSourceBinding} from './helpers/source-history.mjs';
import {ANGELA_AUXILIARY_STAGE} from './helpers/angela-auxiliary-stage.mjs';
import {ANGELA_MOVEMENT_STAGE} from './helpers/angela-movement-stage.mjs';
import {withHistoricalGame} from './helpers/historical-source-tree.mjs';
import {join} from 'node:path';
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-history.mjs';import {ANGELA_BEAM_STAGE as stage} from './helpers/angela-beam-stage.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Game beam successor binds exact self-effect predecessor, source contracts and unchanged HUD',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,...p.previousSelfEffectImplementationUnchanged,p.generator,p.historicalSourceSnapshot,p.unchangedHud]){if(r.path==='src/game.ts')await assertImplementationSupersessions({proofPath:stage.proofPath,proofSha256:stage.proofSha256,collection:'implementation',row:r,stages:[ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]});else await assertSourceBinding(r);}
 const c=p.supersessions[0],h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]}),JSON.parse(await readFile(ANGELA_AUXILIARY_STAGE.proofPath)).implementation.find(r=>r.role==='game'));
 assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('beam integration reproduces and preserves deferred child, independent marks and runtime limits',async()=>{
 const successor=JSON.parse(await readFile(ANGELA_MOVEMENT_STAGE.proofPath)),frozen=gunzipSync(await readFile(successor.historicalSourceSnapshot.path));
 assert.equal(sha(frozen),p.implementation.find(r=>r.role==='game').sha256);
 await withHistoricalGame(frozen,async root=>{const run=spawnSync('python3',[join(root,p.generator.path)],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).sha256,stage.proofSha256);});
 assert.match(p.policies.auxiliary,/D73false/);assert.match(p.policies.mark,/no HURT\/TRIGGERMARK/);assert.match(p.policies.history,/no life suffix/);
 assert.match(p.limits.join(' '),/S1 and S2 producers are not connected/);assert.match(p.limits.join(' '),/unobserved admissions/);
});
