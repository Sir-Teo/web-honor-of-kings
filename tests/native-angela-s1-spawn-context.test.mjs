import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-s1-spawn-context.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('spawn context joins immutable spawn math and receipt bytes',()=>{
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(new URL('../'+path,import.meta.url))),h);
 assert.equal(p.dependencies['public/reference/native-combat/angela-s1-spawn-space.json'],'cb07cae26ac1717d94c203fc04cef70048531e6c60eebe79998913467eaa349f');
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(p.sourcePrograms.length,6);
});
test('fresh reset clears1ea while preserving different neighboring flag1eb',()=>{
 const b=Buffer.from(p.isolatedEmulation.resetOutput14Bytes,'hex');
 assert.equal(b[2],0);assert.equal(b[3],1);
 assert.equal(p.freshExecution.resetDoesNotAssumeZeroAllocatedMemory,true);
 assert.equal(p.slotTargets['4bd71c8'],'0x40a630c');
});
test('actual BulletContext virtualF0 copies both false and true parent override flags',()=>{
 assert.equal(p.slotTargets['4ae83c8'],'0x2f854c4');assert.equal(p.slotTargets['4ae89c8'],'0x2f8f288');
 for(const f of p.isolatedEmulation.copyFixtures){assert.equal(f.parentFlag1ea,f.childFlag1ea);assert.equal(f.all14BytesPreserved,true);}
 assert.deepEqual(p.isolatedEmulation.copyFixtures.map(f=>f.parentFlag1ea),[0,1,127,255]);
});
test('ordinary applicability retains the standard fresh-context and observation limits',()=>{
 assert.equal(p.conclusion.standardFreshCastOverride1ea,false);
 assert.equal(p.conclusion.ordinarySpawnMathApplicableUnderStandardFreshContext,true);
 assert.equal(p.conclusion.arbitraryExternalContextEstablished,false);assert.equal(p.conclusion.activeSelectedCastObserved,false);
 assert.match(p.selectedChild.overrideResult,/another caller/);
});
