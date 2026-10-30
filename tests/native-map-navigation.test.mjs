import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bundle = await build({entryPoints:['src/native-map-navigation.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const bytes = await readFile('public/reference/native-navigation/pvp16-lowest-artist-graph.json');
const p = JSON.parse(bytes), ground = p.meshes.find(x=>x.name==='Nav');
test('native sidecar graph stays geometry/consumer bound and qualifies runtime/pathfinder gaps',()=>{
 assert.equal(p.source.computedFull64Key,'be9aa14d0c4975df');
 assert.equal(ground.verticesRawInt3.length,980); assert.equal(ground.triangleIndices.length/3,1131);
 assert.deepEqual(p.derivedGroundGraph.connectedComponentSizes,[1131]);
 assert.equal(p.derivedGroundGraph.boundaryEdges.length,907);
 assert.equal(p.admission.sourceIntegerVertexIndexConsumerEstablished,true);
 assert.equal(p.admission.activeNativeMapOrQueryObserved,false);
 assert.equal(p.admission.nativePathSearchAlgorithmEstablished,false);
 assert.equal(p.meshes.find(x=>x.name==='Nav2').authoredFields.wallNavMesh[0],1);
 assert.equal(ground.authoredFields.wallNavMesh[0],0);
 assert.ok(p.crossSidecarCorroboration.meshes.filter(x=>['Nav','Nav2'].includes(x.name)).every(x=>Object.values(x.equalSemanticFields).every(Boolean)));
});
test('source ground membership admits fountain and middle, rejects out of surface bounds',()=>{
 const fountain=m.sourceNavigationTriangleAtXZ(ground,{x:-56299,z:-52382});
 assert.equal(fountain.triangleIndex,8); assert.equal(fountain.heightRawNumerator,0n);
 assert.equal(m.sourceNavigationTriangleAtXZ(ground,{x:0,z:0}).triangleIndex,521);
 assert.equal(m.sourceNavigationTriangleAtXZ(ground,{x:60000,z:60000}),null);
 assert.throws(()=>m.sourceNavigationTriangleAtXZ(ground,{x:0.5,z:0}),RangeError);
});
test('query preserves exact inclusive edges, winding and rational height without native rounding claims',()=>{
 const mesh={verticesRawInt3:[[0,0,0],[10,10,0],[0,0,10]],triangleIndices:[0,1,2]};
 const x=m.sourceNavigationTriangleAtXZ(mesh,{x:3,z:2});
 assert.equal(x.heightRawNumerator,300n); assert.equal(x.denominator,100n);
 assert.ok(m.sourceNavigationTriangleAtXZ(mesh,{x:10,z:0}));
 assert.equal(m.sourceNavigationTriangleAtXZ(mesh,{x:10,z:1}),null);
 assert.equal(m.sourceNavigationTriangleAtXZ({...mesh,triangleIndices:[2,1,0]},{x:3,z:2}).heightRawNumerator,300n);
});
test('derived corridor crosses real authored adjacency and never substitutes an outside destination',()=>{
 const start={x:-56299,z:-52382},end={x:56000,z:52000};
 const corridor=m.sourceNavigationCorridor(ground,p.derivedGroundGraph.neighbors,start,end);
 assert.ok(corridor?.length>1); assert.equal(corridor[0],8);
 for(let i=1;i<corridor.length;i++)assert.ok(p.derivedGroundGraph.neighbors[corridor[i-1]].includes(corridor[i]));
 assert.equal(m.sourceNavigationCorridor(ground,p.derivedGroundGraph.neighbors,start,{x:60000,z:60000}),null);
});
test('exported source code and passive receipt payloads remain hash bound',()=>{
 const sha=x=>createHash('sha256').update(Buffer.from(x,'hex')).digest('hex');
 for(const c of p.sourceCode)assert.equal(sha(c.bytesHex),c.sha256,c.name);
 for(const c of p.captures)assert.equal(sha(c.bytesHex),c.receipt.sha256,c.receipt.output);
});
