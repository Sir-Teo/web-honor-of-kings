import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/alternative-cost.json')),mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
const b=await build({stdin:{contents:"export * from './src/native-navigation-alternative-cost';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('request34true full-prefix cost matches706 whole native consumer fixtures',()=>{
 assert.equal(p.fixtures.length,706);const branches={};for(const f of p.fixtures){const r=m.nativeAlternativePreparedPathCost(mesh,f.parentChainNodeIds,f.candidateNodeId,f.startRawInt3,f.targetRawInt3);assert.equal(r.status,'resolved');assert.equal(r.costUnsigned32,f.result.costUnsigned32);branches[r.branch]=(branches[r.branch]??0)+1;}assert.deepEqual(branches,{'no-parent-direct':96,'funnel-sum':211,'ancestor-rejected':393,'depth-limit':1,'funnel-false-direct':5});
});
test('source no-parent and failed-funnel scores ignoreY and return direct request endpoint distance',()=>{
 const a=m.nativeAlternativePreparedPathCost(mesh,[0],4,[10,20000,20],[3010,-50000,4020]);assert.equal(a.status,'resolved');assert.equal(a.costUnsigned32,5000);assert.equal(a.branch,'no-parent-direct');
 const controls=p.fixtures.filter(f=>f.deliberateFunnelFalseControl);assert.equal(controls.length,5);for(const f of controls){assert.equal(f.result.funnelUsed,false);assert.deepEqual(f.result.pointsRawInt3,[]);assert.ok(f.result.scratchCorridorNodeIds.length>0);}
});
test('prepared prefix domain and sourceFFFFFFFF sentinel are explicitly distinct',()=>{
 const cost=(ids,candidate=1322)=>m.nativeAlternativePreparedPathCost(mesh,ids,candidate,[0,0,0],[1000,0,1000]);assert.equal(cost([]).status,'unsupported');assert.equal(cost([0,0]).status,'unsupported');assert.equal(cost(Array.from({length:512},(_,i)=>i)).status,'unsupported');assert.equal(cost(Array.from({length:1023},(_,i)=>i)).costUnsigned32,0xffffffff);assert.equal(cost([0,4],0).branch,'ancestor-rejected');assert.equal(cost([0,4],0).costUnsigned32,0xffffffff);
 const guard=p.fixtures.find(f=>f.diagnosticControl);assert.equal(guard.result.diagnosticCount,1);assert.equal(p.admission.activeMode34FlagObservedDuringQuery,false);assert.equal(p.admission.activeScratchContextObservedDuringQuery,false);assert.equal(p.admission.gameChangesMade,false);
});
test('alternative cost code and funnel dependencies remain pinned independently',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(readFileSync('public'+d.url)),d.sha256);for(const h of p.helpers)assert.equal(sha(readFileSync(h.path)),h.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);assert.equal(p.sourceSlots['0x4bddd50'],'0x40fb558');assert.equal(p.sourceSlots['0x4bb9190'],'0x3df3a50');
});
