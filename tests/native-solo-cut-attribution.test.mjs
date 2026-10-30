import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public/reference/native-navigation/solo-cut-attribution.json'));
const source=JSON.parse(readFileSync('public/reference/native-navigation/pvp16-lowest-artist-graph.json')).meshes.find(x=>x.name==='Nav');
const live=JSON.parse(readFileSync('public/reference/native-navigation/solo-geometry-comparison.json')).capturedMeshes[0];
const key=v=>v.join(',');const base=new Set(source.verticesRawInt3.map(key));const added=new Set(live.verticesRawInt3.map(key).filter(x=>!base.has(x)));
test('native original backups match every source byte rather than just cardinality',()=>{
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 for(const b of p.backupJoins){const k={vertices:'verticesRawInt3',indices:'triangleIndices',flags:'layerFlags'}[b.name];const v=b.name==='vertices'?source[k].flat():source[k];const raw=Buffer.alloc(v.length*4);v.forEach((n,i)=>raw.writeInt32LE(n,i*4));assert.equal(sha(raw),b.sha256);assert.equal(raw.length,b.rawBytes);assert.equal(b.byteIdenticalToPackagedNav,true);}
 assert.equal(p.privateCapture.stableAllUsedBytes,true);assert.equal(p.admission.byteExactOriginalBaseBackups,true);
});
test('all25 typed registered polygons match both design variants and explain124 exact added coordinates',()=>{
 assert.equal(p.registeredCuts.count,25);assert.equal(p.registeredCuts.orderedPolygonMatches.length,50);
 for(const s of p.registeredCuts.sourceDesigns){const matches=p.registeredCuts.orderedPolygonMatches.filter(x=>x.sourceDesign===s.rootSourceKey);assert.equal(matches.length,25);assert.equal(new Set(matches.map(x=>x.registeredCutIndex)).size,25);assert.ok(matches.every(x=>x.exactOrderedPolygonEquality));}
 const all=new Set(p.registeredCuts.orderedPolygonMatches.flatMap(x=>x.orderedRawInt3Polygon.map(key)));assert.equal([...added].filter(x=>all.has(x)).length,124);assert.equal(added.size,152);assert.equal(p.registeredCuts.directAddedVerticesRawInt3.length,124);
});
test('remaining28 edge supports remain corroboration, not an invented native clipping helper',()=>{
 function d(p,a,b){const x=b[0]-a[0],z=b[2]-a[2],norm=x*x+z*z,t=Math.max(0,Math.min(1,norm?((p[0]-a[0])*x+(p[2]-a[2])*z)/norm:0));return Math.hypot(p[0]-a[0]-t*x,p[2]-a[2]-t*z);}
 const first=p.registeredCuts.sourceDesigns[0].rootSourceKey;const cuts=p.registeredCuts.orderedPolygonMatches.filter(x=>x.sourceDesign===first);
 assert.equal(p.registeredCuts.remainingAddedVertexSupport.length,28);
 for(const s of p.registeredCuts.remainingAddedVertexSupport){assert.ok(added.has(key(s.addedVertexRawInt3)));const [a,b]=s.baseEdgeVertexIds.map(i=>source.verticesRawInt3[i]);assert.ok(d(s.addedVertexRawInt3,a,b)<.5);const c=cuts.find(x=>x.registeredCutIndex===s.registeredCutIndex).orderedRawInt3Polygon;assert.ok(d(s.addedVertexRawInt3,c[s.cutEdgeIndex],c[(s.cutEdgeIndex+1)%c.length])<.5);}
 assert.equal(p.helper,null);for(const k of ['all152AddedVerticesNativeArithmeticReplayed','allChangedTriangleNativeTriangulationReplayed','uniqueCarrierOrDesignVariantSelected','temporalMutationEventObserved','nativeWalkQueryResultOrRadiusSelection'])assert.equal(p.admission[k],false);
});
