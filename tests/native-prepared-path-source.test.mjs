import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const p=JSON.parse(readFileSync('public/reference/native-navigation/prepared-path-source.json')),mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
test('path cost encoding matches every retained adjacency word without mutating historical labels',()=>{
 assert.equal(p.capturedAdjacency.recordCount,2910);let count=0;for(const f of p.capturedAdjacency.records){const n=mesh.nodes[f.sourceNode];assert.equal(n.neighbors[f.sourceOrder],f.neighbor);assert.equal(n.neighborRawCostBits[f.sourceOrder],f.rawWord);assert.equal(f.costLow30,f.rawWord&0x3fffffff);assert.equal(f.sourceEdgeIndexHigh2,f.rawWord>>>30);assert.ok(f.sourceEdgeIndexHigh2<3);count++;}assert.equal(count,mesh.nodes.reduce((n,r)=>n+r.neighbors.length,0));
 const source=p.code.find(c=>c.rva==='0x4346254').instructions;assert.ok(source.some(i=>i.rva==='0x4346348'&&i.mnemonic==='and'&&i.operands==='w25, w9, #0x3fffffff'));assert.ok(source.some(i=>i.rva==='0x43462b4'&&i.mnemonic==='sub'&&i.operands==='x29, x20, #1'));
});
test('same-mesh destination route is separated from unresolved bot and queue policy',()=>{
 assert.equal(p.sourceSlots['0x4bb9458'],'0x3df903c');assert.equal(p.sourceSlots['0x4bf0a88'],'0x4346254');assert.equal(p.sourceSlots['0x4bb9150'],'0x3df34f8');assert.equal(p.admission.ordinarySourceDestinationRouteBound,true);for(const k of ['queueTieOrderingPorted','effectiveHeuristicModeBound','endpointProjectionPorted','funnelAndPathOutputPorted','botProducerUsesDestinationRouteEstablished','currentNativeQueryObserved','gameChangesMade'])assert.equal(p.admission[k],false);
});
test('prepared path source and historical dependency hashes remain coherent',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(readFileSync('public'+d.url)),d.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
