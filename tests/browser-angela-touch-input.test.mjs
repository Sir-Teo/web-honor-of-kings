import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const out=await build({entryPoints:['src/browser-angela-touch-input.ts'],bundle:true,write:false,platform:'node',format:'esm'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const axes=(delta,width,height)=>m.browserAngelaS1ActiveTouchAxes(delta,{width,height});
test('canonical browser policy maps CSS drag through source radius110 without fixed85 divisor',()=>{
 const r=axes({x:55,y:27.5},1136,640);assert.equal(r.formScale,1);assert.equal(r.cursorRadiusForm,110);assert.equal(r.x,.5);assert.equal(r.y,.25);assert.equal(r.outerClamp,false);
 assert.equal(axes({x:110,y:0},1136,640).x,1);assert.equal(axes({x:220,y:0},1136,640).x,1);
});
test('equal form-distance drags preserve axes across scale and alternate aspect ratios',()=>{
 const baseline=axes({x:55,y:27.5},1136,640);
 for(const[width,height,scale]of[[2272,1280,2],[1600,640,1],[1136,800,1],[1280,720,1.125]]){
  const r=axes({x:55*scale,y:27.5*scale},width,height);assert.equal(r.formScale,scale);assert.ok(Math.abs(r.formDistance-baseline.formDistance)<=baseline.formDistance*2**-23);assert.equal(r.x,baseline.x);assert.equal(r.y,baseline.y);
 }
});
test('adapter preserves signs and zero, applies radial cap, and leaves activation policy external',()=>{
 const q=axes({x:-132,y:176},1136,640);assert.equal(q.x,Math.fround(-.6));assert.equal(q.y,Math.fround(.8));assert.equal(q.outerClamp,true);
 assert.equal(axes({x:0,y:0},1136,640).x,0);assert.equal(axes({x:1,y:0},1136,640).x,Math.fround(1/110));
 const p=m.BROWSER_ANGELA_S1_ACTIVE_TOUCH_POLICY;assert.equal(p.center,'press-origin');assert.equal(p.minimumStrength,'external');assert.equal(p.freshActivation,'external');assert.equal(p.cameraStage,'external');
 assert.throws(()=>axes({x:1,y:0},0,640),RangeError);
});
