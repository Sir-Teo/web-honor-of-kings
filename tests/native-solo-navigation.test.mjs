import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(readFileSync('public/reference/native-navigation/solo-walking-endpoint.json'));
test('fresh Solo fallback qualifies unadmitted context array slots separately from stored selection indices',()=>{
 assert.equal(p.context.hero,169);assert.equal(p.context.generation,14);
 assert.equal(p.movementFallback.entityExtension138,'0x0');assert.equal(p.movementFallback.entityModeByteE5,0);
 assert.equal(p.movementFallback.bothContextSlotEndpoints.length,2);
 for(const c of p.movementFallback.bothContextSlotEndpoints){assert.equal(c.backend.rva,'0x2a12b10');assert.equal(c.count,0);}
 assert.equal(p.admission.currentMovementFallbackImplementationEstablished,false);
 assert.equal(p.admission.currentMovementQueryExecuted,false);
 assert.equal(p.admission.exactThreadSelectedContextIdentityEstablished,false);
});
test('Solo installed primary geometry is distinct from retained PVP16 ground',()=>{
 const g=p.navigation.instances.find(x=>x.instance===0&&x.key===0);
 assert.equal(g.vertexCount,1132);assert.equal(g.indexCount,3969);assert.equal(g.layerCount,1323);
 assert.deepEqual(g.flags1acTo1af,[0,0,0,0]);assert.equal(g.enabled,1);
 assert.equal(p.admission.currentPrimaryGroundMatchesRetainedLowestArtistGround,false);
 assert.equal(p.admission.walkingPrimaryNavVsNav2SelectionEstablished,false);
});
test('Solo source/captures and fresh camera dependency remain hash bound',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const s of p.sourceCode)assert.equal(sha(Buffer.from(s.bytesHex,'hex')),s.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(sha(readFileSync('public'+p.context.cameraDependency.url)),p.context.cameraDependency.sha256);
});
test('finite active geometry positively includes all base vertices without claiming carrier or cut producer',()=>{
 const g=JSON.parse(readFileSync('public/reference/native-navigation/solo-geometry-comparison.json'));
 const a=g.capturedMeshes.find(x=>x.instance===0&&x.key===0),c=a.sourceComparisons.find(x=>x.sourceName==='Nav');
 assert.equal(a.verticesRawInt3.length,1132);assert.equal(c.commonVertices,980);assert.equal(c.sourceVID,'11');
 assert.equal(c.commonCoordinateTriangles,962);assert.equal(c.equalCoordinateTriangleSets,false);
 for(const [key,name]of [[5,'ExtraLandNav'],[6,'ExtraLandNav2'],[13,'LizardNav01'],[14,'LizardNav02']]){
  const m=g.capturedMeshes.find(x=>x.instance===0&&x.key===key).sourceComparisons.find(x=>x.sourceName===name);
  assert.equal(m.equalVertexSets,true);assert.equal(m.equalCoordinateTriangleSets,true);
 }
 assert.equal(g.admission.sourceSceneOrCarrierSelected,false);assert.equal(g.admission.dynamicCutProducerEstablished,false);
 for(const c of Object.values(g.captures))assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);
 for(const d of Object.values(g.dependencies))assert.equal(createHash('sha256').update(readFileSync('public'+d.url)).digest('hex'),d.sha256);
});
