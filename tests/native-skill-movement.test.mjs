import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const result = await build({ entryPoints:['src/native-skill-movement.ts'], bundle:true, write:false, format:'esm', platform:'node' });
const { NATIVE_SKILL_MOVEMENT, NATIVE_SKILL_MOVEMENT_PROOF } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text+'\n//# sourceURL=virtual:native-skill-movement\n').toString('base64')}`);
test('movement locks join unconditional self-targeted native action windows and retain separate dispatch uncertainty', async () => {
  const bytes = await readFile('public/reference/native-skills/actions.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), NATIVE_SKILL_MOVEMENT_PROOF.actionsSha256);
  const timingBytes = await readFile('public/reference/native-skills/timing.json');
  assert.equal(createHash('sha256').update(timingBytes).digest('hex'), NATIVE_SKILL_MOVEMENT_PROOF.timingSha256);
  const actions = JSON.parse(bytes), timing = JSON.parse(timingBytes);
  assert.deepEqual(Object.fromEntries(Object.entries(NATIVE_SKILL_MOVEMENT).map(([id,v])=>[id,v.seconds])), {'14210':.35,'14220':.3,'14230':3.3,'16630':.95,'16920':.6,'16930':.7});
  for (const [id, restriction] of Object.entries(NATIVE_SKILL_MOVEMENT)) {
    assert.deepEqual(restriction.windows, timing.skills[id].movementForbidWindows);
    for (const window of restriction.windows) {
      const program = actions.programs.find(p=>p.key===window.proof.programKey);
      const track = program.tracks.find(t=>t.index===window.proof.trackIndex);
      const event = track.events[window.proof.eventIndex];
      assert.equal(track.kind,0); assert.equal(track.enabled,true); assert.deepEqual(track.gates.conditions,[]);
      assert.equal(track.type,'AGE::ForbidAbilityDuration'); assert.equal(event.values.attackerId,0); assert.equal(event.values.forbidMove,true);
    }
  }
  assert.equal(timing.skills['14210'].parentToChildDispatchDelayMs,null);
  assert.equal(timing.skills['14210'].absoluteInputToFlightDelayMs,null);
});
