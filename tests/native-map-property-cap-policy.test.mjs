import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('public/reference/native-combat/map-property-cap-policy.json'));
test('Map property cap policy source and executable receipts remain exact',()=>{
 assert.equal(sha(read(p.generator.path)),p.generator.sha256);
 for(const d of p.dependencies)assert.equal(sha(read(d.path)),d.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(sha(Buffer.from(p.source.rowBytesHex,'hex')),p.source.rowSha256);
 assert.equal(sha(Buffer.from(p.capTable.bytesHex,'hex')),p.capTable.sha256);
});
test('Original map selector transfer binds Map20011 policy0 and property19 upper4000',()=>{
 assert.equal(p.source.mapId,20011);assert.equal(p.source.configuredPolicy,0);
 assert.equal(p.source.field.name,'bValuePropertyIndex');assert.equal(p.source.field.rawOffset,0x1b9);
 assert.equal(Buffer.from(p.source.rowBytesHex,'hex')[8+0x1b9],0);
 assert.equal(p.fixtures.length,78);
 for(const f of p.fixtures){assert.equal(f.nativeContext556,f.sourcePolicy);assert.equal(f.nativeGetter,f.sourcePolicy);}
 assert.equal(p.capTable.property19Rows.find(r=>r.policy===0).upper,4000);
});
test('Whole ordinary hero copy clears static policy override86 for142/166/169',()=>{
 assert.equal(p.heroStaticOverrideFixtures.length,6);
 assert.deepEqual([...new Set(p.heroStaticOverrideFixtures.map(f=>f.heroId))],[142,166,169]);
 for(const f of p.heroStaticOverrideFixtures){assert.equal(f.result,1);assert.equal(f.static84Word,0);assert.equal(f.static86Override,0);}
});
