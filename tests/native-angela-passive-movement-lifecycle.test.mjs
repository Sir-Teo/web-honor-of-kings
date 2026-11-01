import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync(new URL('public/reference/native-combat/angela-passive-movement-lifecycle.json',root)));

test('movement lifecycle successor binds immutable dependencies and original source code',()=>{
 for(const d of [...p.dependencies,...p.extractionInputs,p.generator])assert.equal(sha(readFileSync(new URL(d.path,root))),d.sha256,d.path);
 for(const c of p.code){let b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256,c.rva);}
 const row=Buffer.from(p.combine.rowHex,'hex');assert.equal(sha(row),p.combine.rowSha256);assert.equal(row.readInt32LE(0),142901);
 assert.equal(row[0x57],4);assert.equal(row.readInt32LE(0xa0),3000);assert.equal(row[0x3b1],1);assert.equal(row[0x3b2],1);
 assert.equal(p.bindings['0x4ab8500'],'0x2b2fee0');assert.equal(p.bindings['0x4bee310'],'0x430e710');assert.equal(p.bindings['0x4addec8'],'0x2eaccdc');
 const jump=Buffer.from(p.jumpTable.bytesHex,'hex');assert.equal(0x2b2f470+4*jump.readUInt16LE(6),0x2b2f558);
});

test('own rule4 replaces prior eligible context, increments through10 and preserves10 at cap',()=>{
 assert.deepEqual(p.admissionFixtures.map(f=>f.incomingOverlay),[1,2,3,10,10,1,1,1]);
 assert.equal(p.admissionFixtures.every(f=>f.admitted),true);
 for(const f of p.admissionFixtures.slice(1,5))assert.deepEqual(f.events,[{operation:'stopOld',index:0,arg1:0,arg2:0},{operation:'setIncomingOverlay',value:f.incomingOverlay}]);
 for(const f of [p.admissionFixtures[0],...p.admissionFixtures.slice(5)])assert.deepEqual(f.events,[{operation:'setIncomingOverlay',value:1}]);
 assert.match(p.findings.join(' '),/does not inherit mark14200 count or timer/);
});

test('full original amount and generic percent handler save200 per own layer and undo saved contribution',()=>{
 assert.deepEqual(p.amountFixtures.map(f=>f.nextPercent64),[200,400,600,1800,2000]);
 for(const f of p.amountFixtures){assert.equal(f.amountProvider,'original430e710');assert.equal(f.explicit224,0);assert.equal(f.saved114,200*f.ownBuffOverlay);assert.deepEqual(f.propertyArguments,[f.saved114]);}
 assert.deepEqual(p.exitFixtures.map(f=>f.nextPercent64),[0,500,1000]);
 for(const f of p.exitFixtures){assert.equal(f.ownBuffOverlay,1);assert.equal(f.state,2);assert.deepEqual(f.propertyArguments,[f.saved114]);assert.equal(f.nextPercent64,f.previousPercent64-f.saved114);}
 assert.match(p.prepared.join(' '),/hooks\/caps\/stat readback outside fixture/);
});

test('independent3000ms Duration dispatches once on enter, leaves once and uses strict Action crossing',()=>{
 assert.deepEqual(p.durationPhases.map(f=>f.SSFStateDispatches),[[0],[],[2]]);
 assert.equal(p.baseDurationFixture,3000);assert.deepEqual(p.setDurationFixture,{requested:3000,actionLength:3000,eventStart:0,eventDuration:3000});
 assert.deepEqual(p.completionFixtures.map(f=>f.storedCurrentMs),[2999,3000,3000]);
 assert.deepEqual(p.completionFixtures.map(f=>f.events),[[['tracks',2999]],[['tracks',3000]],[['tracks',3000],['request-stop',1]]]);
 assert.match(p.limits.join(' '),/no actual passive142901 activation/i);assert.match(p.prepared.join(' '),/virtual78 stop records call/);
});
