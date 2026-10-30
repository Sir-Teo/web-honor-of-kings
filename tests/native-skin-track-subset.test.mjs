import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const p=JSON.parse(readFileSync(new URL('../public/reference/native-projectiles/skin-track-subset.json',import.meta.url)));
test('ordinary kind9/11 flags implement whitelist/blacklist for all-low source IDs',()=>{
 assert.equal(p.listClassification.thresholdInclusive,9999999);for(const x of p.fixtures){assert.ok(x.ids.every(id=>id<=p.listClassification.thresholdInclusive));assert.equal(x.specialProviderPredicate,false);const expected=x.ids.length===0?true:(x.kind&2)?!x.ids.includes(x.effectiveSkinKey):x.ids.includes(x.effectiveSkinKey);assert.equal(x.allowed,expected);}
 assert.equal(p.fixtures.find(x=>x.kind===11&&x.ids.length===1&&x.effectiveSkinKey===14200).allowed,true);assert.equal(p.fixtures.find(x=>x.kind===11&&x.ids.length===1&&x.effectiveSkinKey===14211).allowed,false);
});
test('earlier special branch and actor-context installation remain explicit blockers to default admission',()=>{
 assert.match(p.specialBranch.condition,/22f3390/);assert.match(p.specialBranch.result,/bypassed/);assert.match(p.specialBranch.knownGap,/do not conclude default142/);assert.match(p.scope,/not admitted/);
 assert.equal(p.relocations['0x4bb28e0'],'0x3da0ec8');assert.equal(p.relocations['0x4bb28d0'],'0x3da0e74');assert.equal(p.relocations['0x4a52dd0'],'0x235ea04');
});
test('selected native gate code retains fresh passive byte identity and hashes',()=>{
 assert.equal(p.code.length,10);for(const c of p.code){assert.equal(c.runtimeEqualsRetainedLiveCode,true);assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);assert.equal(c.receipt.pid,3236);}
});
