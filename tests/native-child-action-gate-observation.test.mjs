import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
test('guided context observation pins source and collector while retaining sequential/mode qualifications',()=>{
 const p=JSON.parse(readFileSync('public/reference/native-combat/child-action-gate-observation.json'));
 assert.equal(sha(readFileSync('public'+p.sourceProof.url)),p.sourceProof.sha256);assert.equal(sha(readFileSync(p.collector.path)),p.collector.sha256);
 assert.equal(p.observation.rawRootMode310,0);assert.equal(p.observation.contextD72Byte,0);assert.equal(p.observation.getterReturnsBit0,false);assert.equal(p.observation.stableUsedIdentityGateAndCodeBytes,true);assert.equal(p.observation.contextAndHostGenerationChecksPassed,true);assert.equal(p.observation.hostHeroCfgId,142);
 assert.ok(p.observation.frameBracket[1]>p.observation.frameBracket[0]);assert.equal(p.conclusion.atomicCastTimeObservation,false);assert.equal(p.conclusion.rawMode0NamesOrdinaryPvP,false);assert.equal(p.conclusion.universalOrFutureContextValue,false);assert.equal(p.conclusion.childOrImpactTimingMeasured,false);
});
