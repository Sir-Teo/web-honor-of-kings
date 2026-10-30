import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-monster-overhead';export * from './src/native-monster-overhead-planner';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const guards=api.NATIVE_BROWSER_MONSTER_HUD_GUARDS;

test('all four source families retain whole affine cells, split frames and zero-width UV sampling',()=>{
 for(const [key,count]of [['7',2],['8',19],['4',19],['4:soulGrow',3]])for(const height of [640,900,1080])for(const fill of [0,.25,.75,1]){
  const plan=api.planNativeMonsterOverhead(key,{x:600,y:300},height,fill,guards),cells=api.nativeMonsterHudCanvasCells(plan);
  assert.equal(cells.length,count-(fill===0?1:0));assert.equal(cells.filter(c=>c.sampledTexture).length,key==='4'?6:0);
  assert.equal(cells.at(-1).role,fill===0?'background':'hp');
  for(const cell of cells){assert.equal(cell.sourceTriangles.length,6);assert.equal(cell.alpha,1);assert.ok(cell.clip.width>0&&cell.clip.height>0);assert.ok(cell.normalizedImageTransform.every(Number.isFinite));}
 }
 const p=api.planNativeMonsterOverhead('8',{x:0,y:0},1080,.75,guards),cells=api.nativeMonsterHudCanvasCells(p);
 assert.equal(cells.filter(c=>c.role==='background').length,18);assert.equal(cells.filter(c=>c.role==='hp').length,1);
 assert.ok(cells.some(c=>c.normalizedImageTransform[0]<0),'the mirrored patch must reverse image X');
});

test('exact monster keys and source mode gates select one profile without difficulty or suffix repair',()=>{
 assert.equal(api.resolveNativeMonsterOverhead('266023:1').profile,'7');assert.equal(api.resolveNativeMonsterOverhead('266010:1').profile,'8');
 assert.equal(api.resolveNativeMonsterOverhead('16410:1'),undefined);assert.equal(api.resolveNativeMonsterOverhead('266023:0'),undefined);
 assert.equal(api.resolveNativeMonsterOverhead('1660221:1'),undefined);
 assert.equal(api.resolveNativeMonsterOverhead('1660221:1',{isMengJingZhouHuiMap:false,isSoulGrow:false}).profile,'4');
 assert.equal(api.resolveNativeMonsterOverhead('1660221:1',{isMengJingZhouHuiMap:false,isSoulGrow:true}).profile,'4:soulGrow');
 assert.equal(api.resolveNativeMonsterOverhead('1660221:1',{isMengJingZhouHuiMap:true,isSoulGrow:true}),undefined);
});

test('canvas compositing rejects a nonrectangular, nonaffine or tinted mesh instead of stretching it',()=>{
 const original=api.planNativeMonsterOverhead('7',{x:20,y:30},900,.5,guards);
 const changed=()=>structuredClone(original);
 let p=changed();p[0].screenPositions[0][0]+=.1;assert.throws(()=>api.nativeMonsterHudCanvasCells(p),/rectangular/);
 p=changed();p[0].localMesh.colors[0][0]=.5;assert.throws(()=>api.nativeMonsterHudCanvasCells(p),/color/);
 p=changed();p[0].localMesh.triangles.pop();assert.throws(()=>api.nativeMonsterHudCanvasCells(p),/unpaired/);
 p=changed();p[0].pngUV[3][0]+=.1;assert.throws(()=>api.nativeMonsterHudCanvasCells(p),/Non-affine/);
});
