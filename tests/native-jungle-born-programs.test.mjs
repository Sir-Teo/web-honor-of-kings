import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const bytes=await readFile('public/reference/native-entities/jungle-born-programs.json');
const p=JSON.parse(bytes),program=k=>p.programs.find(v=>v.key===k);
test('configured birth graph preserves separate passive application and born removal programs',()=>{
 assert.equal(p.profiles.length,26); assert.equal(p.programs.length,18);
 const lizard=p.profiles.find(v=>v.identity==='266013:1');
 assert.equal(lizard.hasConfiguredPassive50028,true);assert.equal(lizard.iBornTime,0);
 const tick=program(lizard.bornProgramKey).tracks.find(v=>v.eventClass==='AGE::RemoveBuffTick').events[0];
 assert.equal(tick.startRaw,2500);assert.deepEqual(tick.properties.find(v=>v.name==='buffIds').value,[900032]);
 assert.equal(p.passive50028.dwPassiveEventType,1);assert.equal(p.passive50028.iPassiveEventParam2,1);
 const hit=program('136ceff7a1c899f3').tracks[0].events[0];
 assert.equal(hit.properties.find(v=>v.name==='SelfSkillCombineID_1').value,900032);
});
test('authored forbid duration and combine duration remain distinct and cannot imply runtime availability',()=>{
 const t=program('23c060639115b7ab').tracks[0];
 assert.equal(t.eventClass,'AGE::ForbidAbilityDuration');assert.equal(t.events[0].durationRaw,4000);
 assert.equal(p.combine900032.iDuration,2000);assert.equal(p.runtimeSpawnAdmitted,false);
 for(const name of ['forbidCollisionDetection','forbidSelect'])assert.equal(t.events[0].properties.find(v=>v.name===name).value,true);
 assert.match(p.passiveTableIdentity,/outstanding/);
});
test('new immutable configured graph remains pinned',()=>assert.equal(createHash('sha256').update(bytes).digest('hex'),'1dff27c24232312993e4a1d96dce1f126c1dfcea6c894463dba8cb117d782c08'));
