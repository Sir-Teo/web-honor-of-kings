import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-s1-spawn-space.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const round=v=>Math.trunc((v+(v<0?-500:500))/1000);
const cross=(a,b)=>[round(a[1]*b[2]-a[2]*b[1]),round(a[2]*b[0]-a[0]*b[2]),round(a[0]*b[1]-a[1]*b[0])];
test('spawn proof binds exact source, initialized slots and isolated helper bytes',()=>{
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(new URL('../'+path,import.meta.url))),h);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(p.slotTargets['s1-spawn-cross-slot'],'0x4334b1c');assert.equal(p.slotTargets['s1-spawn-affine-slot'],'0x4334c68');
});
test('ordinary basis formula matches25 isolated native ARM64 fixture results',()=>{
 assert.equal(p.nativeEmulation.fixtures.length,25);
 for(const f of p.nativeEmulation.fixtures){
  assert.deepEqual(cross(f.up,f.parentForward),f.right);
  const [x,y,z]=f.localTranslation;assert.deepEqual(f.parentPosition.map((v,i)=>v+round(x*f.right[i]+y*f.up[i]+z*f.parentForward[i])),f.nativePosition);
 }
});
test('quantized forward remains unchanged and output mapping preserves float32 conversion',()=>{
 const f=p.nativeEmulation.fixtures.find(x=>x.parentForward[0]===716&&x.localTranslation[0]===0);
 assert.deepEqual(f.right,[698,0,-716]);assert.deepEqual(f.nativePosition,[8568,2200,-11396]);
 for(const f of p.nativeEmulation.fixtures)assert.deepEqual(f.nativePosition.map(x=>Math.fround(Math.fround(x)*Math.fround(.001))),f.mappedUnityLocalPosition);
 assert.equal(p.positionReceiverAndDisplay.floatFactorBits,'0x3a83126f');
});
test('context override, render parent and selected bullet receiver gaps remain explicit',()=>{
 assert.equal(p.ordinaryBranch.childContextApplicabilityClosed,false);assert.equal(p.ordinaryBranch.requiredContextOverrideFlag1ea,false);
 assert.equal(p.math.noParentScaleInPositionFormula,true);assert.match(p.positionReceiverAndDisplay.worldQualification,/localPosition/);
});
