import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bundle=await build({entryPoints:['src/native-beam-timing.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {NATIVE_BEAM_TIMING:timing}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('beam timing remains bound to exact native action events and scheduling instruction ledgers',async()=>{
  for(const [path,expected]of[
    ['public/reference/native-skills/actions.json',timing.source.actionsSha256],
    ['docs/native-beam-code.json',timing.source.schedulingProofSha256],
    ['docs/native-beam-clock.json',timing.source.boundaryClockProofSha256],
  ])assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),expected);
  const actions=JSON.parse(await readFile('public/reference/native-skills/actions.json','utf8'));
  const program=actions.programs.find(p=>p.key===timing.source.programKey);
  assert.equal(program.sourceSha256,timing.source.programSha256);
  const track=program.tracks.find(t=>t.index===timing.source.trackIndex),event=track.events[timing.source.eventIndex];
  assert.equal(track.type,'AGE::HitTriggerDuration');assert.equal(track.enabled,true);assert.equal(track.kind,0);assert.deepEqual(track.gates.conditions,[]);
  assert.equal(program.declaredLengthMs,timing.declaredActionSeconds*1000); assert.ok(timing.endSeconds<timing.declaredActionSeconds);
  assert.equal(event.startMs,timing.startSeconds*1000);assert.equal(event.durationMs,timing.activeSeconds*1000);
  assert.equal(event.values.triggerInterval,timing.intervalSeconds*1000);
  assert.equal(event.values.TargetSkillCombine_1,142300);
  assert.equal(timing.endInclusive,true);assert.equal(timing.checkOnCrossingEnd,false);assert.equal(timing.triggerOnLeave,false);
  assert.equal(timing.firstEligibleUpdateConsumesOvershootIntoAccumulator,false);
});
