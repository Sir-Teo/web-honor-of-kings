import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const output=await build({entryPoints:['src/native-shop-root-policy.ts','src/native-ui-geometry.ts','src/native-equipment-layout.ts'],bundle:true,write:false,format:'esm',platform:'node',outdir:'out'});
const module=async name=>import(`data:text/javascript;base64,${Buffer.from(output.outputFiles.find(x=>x.path.endsWith('/'+name+'.js')).text).toString('base64')}`);
const api=await module('native-shop-root-policy'),ui=await module('native-ui-geometry'),{nativeEquipmentLayout:layout}=await module('native-equipment-layout');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('native root expands logically at4:3/ultrawide while fit scale follows source',()=>{
 for(const [width,height,lw,lh,scale]of [[1280,720,1280,720,1],[1600,1200,1280,960,1.25],[2560,1080,2560/1.5,720,1.5],[720,1280,1280,1280/.5625,.5625]]){
  const r=api.solveNativeShopRoot({width,height});near(r.scale,scale);near(r.logicalWidth,lw);near(r.logicalHeight,lh);
 }
 assert.throws(()=>api.solveNativeShopRoot({width:0,height:720}));
});
test('all selected fixed Main descendants equal centered reference-stage adapter across aspects',()=>{
 for(const viewport of [{width:1280,height:720},{width:1600,height:1200},{width:2560,height:1080},{width:720,height:1280}]){
  const r=api.solveNativeShopRoot(viewport);
  for(const path of Object.keys(layout.selected)){
   if(path.endsWith('/Bg/Bg')) continue; // Runtime CUIFullScreenAdapter is proved separately.
   assert.ok(path.startsWith('Form_Battle_Equip/Center/Panel_Main'));
   const actual=ui.solveNativeUiRect(layout,path,viewport),reference=ui.solveNativeUiRect(layout,path,{width:1280,height:720});
   near(actual.cssBounds.left,r.referenceStage.left+reference.cssBounds.left*r.scale);
   near(actual.cssBounds.top,r.referenceStage.top+reference.cssBounds.top*r.scale);
   near(actual.cssBounds.width,reference.cssBounds.width*r.scale);near(actual.cssBounds.height,reference.cssBounds.height*r.scale);
  }
 }
});
test('source hash binds nonmodal and fixed local Main dimensions without asserting input passthrough',async()=>{
 const p=api.nativeShopRootPolicy;assert.equal(createHash('sha256').update(await readFile('public'+p.proofUrl)).digest('hex'),p.proofSha256);
 assert.equal(createHash('sha256').update(await readFile('public/reference/native-equipment-layout/layout.json')).digest('hex'),p.sourceLayoutSha256);
 assert.equal(p.isModal,0);assert.equal(p.fixedMain.width,1280);assert.equal(p.fixedMain.height,650);
 assert.ok(p.limits.some(x=>x.includes('interactivity')));
});

test('source fullscreen adapter mask covers every aspect while Main stays fixed',()=>{
 for(const viewport of [{width:1280,height:720},{width:1600,height:1200},{width:2560,height:1080},{width:720,height:1280}]){
  const r=api.solveNativeShopRoot(viewport),b=r.backdrop;
  assert.ok(b.left<=1e-7&&b.top<=1e-7);assert.ok(b.left+b.width>=viewport.width-1e-7&&b.top+b.height>=viewport.height-1e-7);
  near(b.width/b.height,1280/746.1240844726562);
 }
 assert.equal(api.nativeShopRootPolicy.fullscreenBackdrop.sourceRaycastTarget,1);
 assert.deepEqual(api.nativeShopRootPolicy.fullscreenBackdrop.sourceImageColor32,[0,0,0,128]);
 assert.equal(api.nativeShopRootPolicy.fullscreenBackdrop.component.data.m_pauseWhenDisabled,0);
});
