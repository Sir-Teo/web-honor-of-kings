import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const{nativeRouteProjectionRaw:project,nativeRouteDistanceRaw:distance,nativeRouteWaypointAdvanceRaw:advance}=await compileSimulation("export*from'./native-route-distance';export*from'./native-route-waypoint';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/route-distance.json','utf8'));
const raw=([x,y,z])=>({x,y,z});
test('route-distance registration, original consumers and existing waypoint/movement inputs stay source-bound',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256,c.rva);}
 assert.equal(proof.methodBinding.sourceThunk.entryRva,'0x373915c');assert.equal(proof.methodBinding.sourceThunk.leafRva,'0x2d0a5a4');
 assert.equal(proof.dispatch['0x4b2aa50'],'0x3593c68');assert.equal(proof.dispatch['0x4acb0a8'],'0x2cb7e3c');assert.equal(proof.dispatch['0x4bf1478'],'0x43510ec');assert.equal(proof.dispatch['0x4bf13a0'],'0x434f9f0');
 const table=await readFile('public/reference/native-jungle-combat/xml-method-crc-table.bin'),bytes=Buffer.from('GetDistanceByRouteWay');let crc=0xffffffff;
 for(const c of [...bytes,bytes.length])crc=(table.readUInt32LE(((crc^c)&255)*4)^(crc>>>8))>>>0;
 assert.equal(proof.methodBinding.hash,crc);
});
test('477 whole original route-distance executions agree with projection, signed floor distance and updated segment',()=>{
 assert.equal(proof.fixtures.length,477);let advanced=0,double=0;
 for(const f of proof.fixtures){const p=raw(f.position),a=raw(f.previous),b=raw(f.current);
  assert.deepEqual(project(p,a,b),raw(f.projection),JSON.stringify(f));assert.equal(distance(p,a,b),f.distanceRaw,JSON.stringify(f));
  assert.deepEqual(f.measuredPosition,f.position);assert.deepEqual(f.current,f.points[f.selectedIndex]);assert.deepEqual(f.previous,f.points[Math.max(0,f.selectedIndex-1)]);
  if(f.selectedIndex!==f.index)advanced++;if(f.selectedIndex===f.index+2)double++;
 }
 assert.ok(advanced>100);assert.ok(double>10);assert.ok(proof.fixtures.some(f=>f.position.includes(-2147483648)));
 const overflow=proof.fixtures.find(f=>f.position.every(v=>v===0)&&f.current.every(v=>v===2147483647));
 assert.ok(overflow);assert.equal(overflow.distanceRaw,0); // Wrapped signed64 squared sum is negative.
});
test('source projection selects its fraction in XZ, interpolates Y and rounds signed deltas at the previous endpoint',()=>{
 assert.deepEqual(project(raw([1,999,0]),raw([0,0,0]),raw([2,1,0])),raw([1,1,0]));
 assert.deepEqual(project(raw([1,999,0]),raw([0,0,0]),raw([2,-1,0])),raw([1,-1,0]));
 assert.deepEqual(project(raw([1,999,0]),raw([2,1,0]),raw([0,0,0])),raw([1,0,0]));
 assert.deepEqual(project(raw([-1,999,0]),raw([0,1000,0]),raw([2,2000,0])),raw([0,1000,0]));
 assert.deepEqual(project(raw([3,999,0]),raw([0,1000,0]),raw([2,2000,0])),raw([2,2000,0]));
 assert.equal(distance(raw([1,1000,0]),raw([0,0,0]),raw([2,1000,0])),500);
 const zeroXZ=proof.fixtures.filter(f=>f.points.length===2&&f.points[0][1]===1000&&f.points[1][1]===2000&&f.points[0][0]===0&&f.points[1][0]===0);
 assert.equal(zeroXZ.length,8);assert.equal(new Set(zeroXZ.map(f=>f.defaultProjectionDenominator)).size,4);
 for(const f of zeroXZ){assert.deepEqual(f.projection,[0,1000,0]);assert.equal(f.distanceRaw,4000);}
});
test('pursuit boundary compares integer floor distance, retaining equality and just-above-Euclidean cases',()=>{
 const a=raw([0,0,0]),b=raw([20000,0,0]);
 for(const [y,z,expected]of [[0,9999,9999],[0,10000,10000],[0,10001,10001],[10000,1,10000],[10000,141,10000],[10000,142,10001]]){
  const value=distance(raw([10000,y,z]),a,b);assert.equal(value,expected);assert.equal(value>10000,expected===10001);
 }
});
test('distance uses the segment AFTER both ordered waypoint stages and falls back to the current goal at route start',()=>{
 const f=proof.fixtures.find(f=>f.position[0]===10000&&f.position[2]===200&&f.points.length===3&&f.index===0);
 assert.ok(f);const p=raw(f.position),points=f.points.map(raw);
 assert.equal(advance(p,points[0],points[1],f.baseSpeedRaw,true),2);assert.equal(f.selectedIndex,2);assert.equal(f.distanceRaw,0);
 assert.equal(distance(p,points[0],points[1]),200);assert.equal(distance(p,points[1],points[2]),0);
 const first=proof.fixtures.find(f=>f.position[0]===-1500&&f.position[2]===-10000&&f.points.length===2);
 assert.equal(first.selectedIndex,0);assert.deepEqual(first.previous,first.current);assert.equal(first.distanceRaw,10111);
 const single=proof.fixtures.find(f=>f.position[0]===3000&&f.position[1]===4000&&f.points.length===1);assert.equal(single.distanceRaw,5000);
});
