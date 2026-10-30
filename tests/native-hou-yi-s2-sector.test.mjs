import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/hou-yi-s2-sector.json'),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2-sector.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const point=p=>({x:p[0],y:p[1],z:p[2]});
const input=f=>({sectorCenterRaw:point(f.sectorCenterRaw),targetSphereCenterRaw:point(f.targetSphereCenterRaw),forwardRaw:point(f.forwardRaw),effectiveSectorRadiusRaw:f.effectiveSectorRadiusRaw,effectiveSphereRadiusRaw:f.effectiveSphereRadiusRaw,installedTriggerKind:3,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true,sourceDegreeRaw:360,sourceInnerRadiusRaw:0,sourceHeightRaw:10000,sourceRotationRaw:0});
test('source query/default/dispatch evidence is pinned independently of current actor state',async()=>{
 assert.equal(sha(bytes),api.NATIVE_HOU_YI_S2_SECTOR_PROOF.sha256);
 for(const [name,s]of Object.entries(p.dependencies))assert.equal(sha(await readFile('public'+s.url)),s.sha256,name);
 assert.equal(p.dispatch.omitted2DDefault,false);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(p.captures['sector-sine2046'].bytesHex,'1f000000');assert.equal(p.captures['sector-cosine2046'].bytesHex,'f0d8ffff');
});
test('boundary construction retains exact source angle quantization and normalization',()=>{
 for(const f of p.boundaryFixtures){const b=api.nativeHouYiS2SectorBoundaries(point(f.forwardRaw));assert.deepEqual(b.boundary98,point(f.boundary98));assert.deepEqual(b.boundaryA8,point(f.boundaryA8));}
 const b=api.nativeHouYiS2SectorBoundaries({x:0,y:0,z:1000});assert.deepEqual(b.boundary98,{x:3,y:0,z:-1000});assert.deepEqual(b.boundaryA8,{x:-3,y:0,z:-1000});
});
test('all368 full native Sector3D fixtures match including strict tangencies and rear gap',()=>{
 assert.equal(p.fixtures.length,368);
 for(const [i,f]of p.fixtures.entries())assert.equal(api.nativeHouYiS2SectorSphere3D(input(f)),f.overlap3D,JSON.stringify({i,...f}));
 const base=input(p.fixtures[0]);const call=(pos,r=350)=>api.nativeHouYiS2SectorSphere3D({...base,effectiveSectorRadiusRaw:3000,targetSphereCenterRaw:point(pos),effectiveSphereRadiusRaw:r});
 assert.equal(call([3350,0,0]),false);assert.equal(call([3349,0,0]),true);
 assert.equal(call([0,5350,0]),false);assert.equal(call([0,5349,0]),true);
 assert.equal(call([0,0,-2500],0),false);assert.equal(call([0,0,-2500],1),false);assert.equal(call([0,0,-2500],10),true);
});
test('unadmitted shape/update/frame/field branches reject instead of guessing a circle',()=>{
 const base=input(p.fixtures[0]);for(const flags of[1,8,9])assert.throws(()=>api.nativeHouYiS2SectorSphere3D({...base,targetShapeFlags:flags}));
 for(const patch of[{installedTargetKind:1},{sourceDegreeRaw:359},{sourceHeightRaw:8000},{initializedCommonFrame:false},{effectiveSectorRadiusRaw:1600}])assert.throws(()=>api.nativeHouYiS2SectorSphere3D({...base,...patch}));
 assert.throws(()=>api.nativeHouYiS2SectorBoundaries({x:0,y:1000,z:0}));
});
