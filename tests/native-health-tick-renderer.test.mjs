import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bundled=await build({stdin:{contents:"export * from './src/native-health-ticks';export * from './src/native-health-tick-profile';export {planNativeOverhead} from './src/native-overhead';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const bytes=await readFile('public/reference/native-hud-overhead/health-ticks.json'),proof=JSON.parse(bytes);
test('ordinary health-tick helper pins proof/profile and matches42 source-native float32 mesh fixtures',async()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),m.NATIVE_HEALTH_TICK_PROFILE.proofSha256);
  assert.equal(createHash('sha256').update(await readFile('public/reference/native-hud-overhead/render-profile.json')).digest('hex'),m.NATIVE_HEALTH_TICK_PROFILE.renderProfileSha256);
  assert.equal(proof.hostFixtures.fixtures.length,42);
  for(const f of proof.hostFixtures.fixtures){
    const actual=m.nativeHealthTickMesh(f.role,f.maxBarValue,f.fill);
    for(const key of ['space','visibleExtent','count','quads'])assert.deepEqual(actual[key],f[key],`${f.role} max${f.maxBarValue} fill${f.fill} ${key}`);
  }
});
test('health-tick draw crops the partiallast sprite and uses its own source world rectangle',()=>{
  const anchor={x:400,y:200},state={maxBarValue:4950,fill:1};
  const commands=m.planNativeOverhead('heroDefault',anchor,900,1,'self',undefined,undefined,state);
  const big=commands.find(c=>c.role==='largeTicks'),quad=m.nativeHealthTickMesh('largeTicks',4950,1).quads[0];
  assert.ok(quad.uvLerpT>0&&quad.uvLerpT<1);
  assert.equal(big.url,'/assets/native/overhead/Battle_Mpline.png');
  assert.equal(big.source.width,2*quad.uvLerpT);assert.equal(big.source.height,8);
  assert.equal(big.destination.x,anchor.x+quad.left*9);assert.equal(big.destination.y,anchor.y-quad.top*9);
  assert.equal(big.destination.width,(quad.right-quad.left)*9);assert.equal(big.destination.height,(quad.top-quad.bottom)*9);
  const exact=m.planNativeOverhead('heroDefault',anchor,900,1,'self',undefined,undefined,{maxBarValue:5000,fill:1});
  assert.equal(exact.filter(c=>c.role==='smallTicks').length,5);assert.equal(exact.filter(c=>c.role==='largeTicks').length,1);
});
test('ticks require explicit ordinary denominator admission and do not spread to nonhero variants',()=>{
  const roleList=(profile,health)=>m.planNativeOverhead(profile,{x:0,y:0},900,1,'self',undefined,undefined,health).map(c=>c.role);
  assert.deepEqual(roleList('heroDefault',undefined),['background','hp']);
  assert.deepEqual(roleList('soldierDefault',{maxBarValue:5000,fill:1}),['background','hp']);
  assert.deepEqual(roleList('heroDefault',{maxBarValue:5000,fill:0}),['background','hp']);
  for(const max of [0,-1,Infinity,NaN])assert.throws(()=>m.nativeHealthTickMesh('smallTicks',max,1),/Positive finite/);
  assert.throws(()=>m.nativeHealthTickMesh('smallTicks',5000,NaN),/finite fill/);
});
