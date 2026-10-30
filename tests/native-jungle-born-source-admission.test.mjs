import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const bytes=await readFile('public/reference/native-entities/jungle-born-source-admission.json'),p=JSON.parse(bytes);
test('new source addendum joins actual registered/table126 identity to the unchanged physical startup row',async()=>{
 const s=JSON.parse(await readFile('public/reference/native-entities/jungle-born-action-startup.json'));assert.equal(p.passive50028.rowSha256,s.row50028.sha256);assert.equal(createHash('sha256').update(Buffer.from(s.row50028.bytesHex,'hex')).digest('hex'),p.passive50028.rowSha256);assert.deepEqual(p.passive50028.eventParams,[0,1,0,0,0,0,0]);assert.equal(p.passive50028.ageImmediateRaw,1);
});
test('configured14-profile join does not promote current monster installation',async()=>{
 const old=JSON.parse(await readFile('public/reference/native-entities/jungle-born-programs.json'));assert.deepEqual(p.configuredMonsterProfilesWith50028,old.profiles.filter(v=>v.hasConfiguredPassive50028).map(v=>v.identity));assert.equal(p.sourcePassiveIdentityAdmitted,true);assert.equal(p.currentMonsterInstallationAdmitted,false);assert.match(old.passiveTableIdentity,/outstanding/);
 for(const d of p.dependencies)assert.equal(createHash('sha256').update(await readFile('public'+d.url)).digest('hex'),d.sha256);
});
