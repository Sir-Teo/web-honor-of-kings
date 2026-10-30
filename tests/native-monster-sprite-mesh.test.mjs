import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const raw=await readFile('public/reference/native-hud-overhead/monster-sprite-mesh.json'),proof=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-monster-overhead-planner.ts','src/native-monster-sprite-mesh.ts'],bundle:true,write:false,outdir:'out',format:'esm',platform:'node'});
const load=async name=>import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles.find(f=>f.path.endsWith(name+'.js')).text).toString('base64'));
const {nativeMonsterSpriteMesh:mesh}=await load('native-monster-sprite-mesh'),{planNativeMonsterOverhead:plan}=await load('native-monster-overhead-planner');
const guards={ordinaryOriginalMethodsNoHotfix:true,preparedMeshDimensionsAndPixelScale:true,spriteInfoPresentAndUvCacheAbsent:true,managedBuffersAvailable:true,defaultTriangleTemplateAdmitted:true};
const plannerGuards={...guards,selectedProfileAdmitted:true,visibilityAdmitted:true,ordinaryDefaultNodeTransforms:true,hpFillSetterApplied:true,ordinaryOrthographic50:true,authoredWhiteRgbAndNoRuntimeTintOverride:true};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`),nearUV=(a,b)=>a.forEach((v,i)=>near(v,b[i]));

test('all authored monster BG and HP plus source branch fixtures reproduce complete original mesh arrays',()=>{
 assert.equal(proof.fixtures.length,77);
 for(const f of proof.fixtures)assert.deepEqual(mesh(f.input,guards),f.output);
 const authored=proof.fixtures.filter(f=>f.authoredNode);
 assert.equal(authored.length,28);assert.equal(new Set(authored.map(f=>f.authoredNode.profileKey+':'+f.authoredNode.role)).size,8);
});

test('SplitHorizontal retains sliced independent patches and simple shared seam rather than flipped whole-quad UVs',()=>{
 const authored=(key,role)=>proof.fixtures.find(f=>f.authoredNode?.profileKey===key&&f.authoredNode.role===role&&f.input.fill===1);
 for(const key of ['8','4']){const o=authored(key,'background').output;assert.equal(o.positions.length,32);assert.equal(o.triangles.length,108);
  assert.equal(Math.max(...o.triangles.slice(0,54)),15);assert.equal(Math.min(...o.triangles.slice(54)),16);
  assert.deepEqual(o.positions[3],o.positions[16]);assert.deepEqual(o.positions[15],o.positions[28]);
  assert.deepEqual(o.uvs[0],o.uvs[19]);assert.deepEqual(o.uvs[3],o.uvs[16]);}
 const soul=authored('4:soulGrow','background').output;assert.equal(soul.positions.length,6);assert.equal(soul.triangles.length,12);
 assert.deepEqual(soul.uvs[0],soul.uvs[2]);assert.notDeepEqual(soul.uvs[0],soul.uvs[1]);
 assert.equal(authored('7','background').output.positions.length,4);
});

test('source small slice, rotated PVE atlas and right-anchored fill preserve their distinct arithmetic',()=>{
 const small=proof.fixtures.find(f=>!f.authoredNode&&f.input.kind==='sliced'&&f.input.width===10&&f.input.mirror===0);
 const o=mesh(small.input,guards),f=Math.fround;
 assert.equal(o.positions[1][0],f(o.positions[0][0]+f(f(o.positions[3][0]-o.positions[0][0])*f(3/22))));
 const reverse=proof.fixtures.find(f=>f.input.kind==='fill'&&f.input.reverse&&f.input.fill===.25),forward=proof.fixtures.find(f=>f.input.kind==='fill'&&!f.input.reverse&&f.input.fill===.25&&!f.authoredNode);
 assert.deepEqual(reverse.output.uvs,forward.output.uvs);assert.ok(reverse.output.positions[0][0]>forward.output.positions[0][0]);
 const rotated=proof.fixtures.find(f=>f.authoredNode?.profileKey==='4'&&f.authoredNode.role==='background');assert.equal(rotated.input.rotation,true);
 assert.notEqual(rotated.output.uvs[0][0],rotated.output.uvs[4][0]);assert.equal(rotated.output.uvs[0][0],rotated.output.uvs[1][0]);
});

test('prepared planner preserves original local meshes and gives top-left PNG UV plus explicit orthographic screen bridge',()=>{
 for(const key of ['7','8','4','4:soulGrow']){
  const rows=plan(key,{x:500,y:300},720,.5,plannerGuards);assert.equal(rows.length,2);
  for(const row of rows){const fixture=proof.fixtures.find(f=>f.authoredNode?.profileKey===key&&f.authoredNode.role===row.role&&f.input.fill===(row.role==='hp'?.5:1));
   assert.deepEqual(row.localMesh,fixture.output);assert.equal(row.pngUV.length,row.localMesh.positions.length);
   assert.ok(row.pngUV.every(uv=>uv.every(Number.isFinite)));nearUV(row.pngUV[0],[0,0]);
   assert.equal(row.screenPositions.length,row.localMesh.positions.length);
  }
  const zero=plan(key,{x:0,y:0},720,0,plannerGuards);assert.equal(zero.find(r=>r.role==='hp').screenPositions.length,0);
 }
 const pve=plan('4',{x:0,y:0},1080,1,plannerGuards).find(r=>r.role==='background');
 nearUV(pve.pngUV[3],[1,0]);nearUV(pve.pngUV[16],[1,0]);nearUV(pve.pngUV[19],[0,0]);
 const first=plan('8',{x:100,y:80},720,.5,plannerGuards),second=plan('8',{x:100,y:80},1440,.5,plannerGuards);
 first.forEach((r,i)=>r.screenPositions.forEach(([x,y],j)=>{near(second[i].screenPositions[j][0]-100,(x-100)*2);near(second[i].screenPositions[j][1]-80,(y-80)*2);}));
});

test('unsupported source branches and absent runtime/profile/tint admissions do not silently fall back',()=>{
 const input=proof.fixtures[0].input;
 for(const key of Object.keys(guards))assert.throws(()=>mesh(input,{...guards,[key]:false}),/guards/);
 for(const key of Object.keys(plannerGuards))assert.throws(()=>plan('8',{x:0,y:0},720,1,{...plannerGuards,[key]:false}),/guards/);
 assert.throws(()=>mesh({...input,mirror:2},guards),/mirror/);assert.throws(()=>mesh({...input,kind:'fill',mirror:1},guards),/branch/);
 assert.throws(()=>mesh({...input,uv:[0,1]},guards),/SpriteInfo/);assert.throws(()=>mesh({...input,fill:NaN},guards),/Finite/);
 assert.throws(()=>plan('4:mengjing',{x:0,y:0},720,1,plannerGuards),/profile/);
 assert.throws(()=>plan('8',{x:0,y:0},0,1,plannerGuards),/viewport/);
});

test('geometry source bytes, immutable profile dependency and implementations are bound without active rendering claims',async()=>{
 assert.equal(sha(raw),'13f21c3538b81eaa7d2e7d1770cc8ff65e45136832830b5d3a993998a34456cd');
 for(const s of proof.source){const b=Buffer.from(s.bytesHex,'hex');assert.equal(b.length,s.length);assert.equal(sha(b),s.sha256);}
 for(const s of proof.jumpTables)assert.equal(sha(Buffer.from(s.bytesHex,'hex')),s.sha256);
 for(const d of [...proof.dependencies,...proof.implementations])assert.equal(sha(await readFile(d.path)),d.sha256);
 assert.equal(proof.contract.targetCalls,0);assert.equal(proof.contract.gameEdits,false);
 assert.equal(proof.contract.actualCurrentHudVisibilityObserved,false);assert.equal(proof.contract.materialCompositingEstablished,false);
 assert.equal(proof.contract.wholeOriginalSlicedOuterAndInner,true);assert.equal(proof.contract.templateCopyProviderExternal,true);
 assert.match(proof.findings.join(' '),/left\/right\/top\/bottom/);assert.match(proof.limits.join(' '),/runtime RGB tint/);
});
