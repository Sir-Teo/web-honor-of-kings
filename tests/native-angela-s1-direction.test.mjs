import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-s1-direction.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('direction ledger binds immutable source/context proofs and retained native bytes',()=>{
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(new URL('../'+path,import.meta.url))),h);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(p.slotTargets['4bf0318'],'0x4334eb8');assert.equal(p.slotTargets['4bf13a0'],'0x434f9f0');
});
test('TargetPos publication key is exact initialized StringID identity',()=>{
 const q=n=>Buffer.from(p.captures['s1-direction-'+n].bytesHex,'hex').readBigUInt64LE(0);
 assert.equal(q('keyvalue-49b0be8'),q('keyptr-4a584d8'));
 assert.equal(Buffer.from(p.captures['s1-direction-targetpos-string'].bytesHex,'hex').toString().replaceAll('\0',''),'_TargetPos');
 assert.equal(p.conclusion.rootPositionKind2SupplierClosed,true);assert.equal(p.conclusion.selectedLiveRootKindObserved,false);
});
test('native prepared surrogate has no second division by1000',()=>{
 assert.equal(p.isolatedNativeFixtures.length,10);
 for(const f of p.isolatedNativeFixtures){
  assert.equal(f.flatBeforeNormalize[1],0);
  const k=Math.trunc(Math.imul(f.velocity,f.eventLength)/1000);
  assert.deepEqual(f.nativeDestinationBeforeNavHeight,f.enterPosition.map((v,i)=>(v+Math.imul(f.nativeNormalize1000[i],k))|0));
 }
 const f=p.isolatedNativeFixtures.find(f=>f.targetMinusEnterPosition[0]===0&&f.targetMinusEnterPosition[1]===0&&f.targetMinusEnterPosition[2]===10000&&f.velocity===13000);
 assert.deepEqual(f.nativeNormalize1000,[0,0,1000]);assert.deepEqual(f.nativeDestinationBeforeNavHeight,[10000,1000,8544000]);
});
test('target Y flattening precedes optional terrain height and current-point subtraction',()=>{
 const a=p.isolatedNativeFixtures.find(f=>f.targetMinusEnterPosition[1]===9000&&f.velocity===13000);
 const b=p.isolatedNativeFixtures.find(f=>f.targetMinusEnterPosition[1]===0&&f.targetMinusEnterPosition[2]===10000&&f.velocity===13000);
 assert.deepEqual(a.nativeNormalize1000,b.nativeNormalize1000);
 for(const f of p.isolatedNativeFixtures)assert.deepEqual(f.nativeLaterDirection,[-100,-7,-200]);
 assert.match(p.preparation.navHeight,/Success replaces Q.y/);assert.equal(p.defaults.bIgnoreYDir,false);
 assert.equal(p.conclusion.constantRayClaim,false);assert.equal(p.conclusion.actorHomingForOrdinaryOmittedDestId,false);
});
