import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-projectile-kinematics.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('projectile helpers bind independent projectile consumers and replay raw velocity/direction fixtures',async()=>{
 const raw=await readFile('public/reference/native-combat/projectile-integration.json');assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_PROJECTILE_KINEMATICS_SOURCE.proofSha256);
 assert.equal(createHash('sha256').update(await readFile('public/reference/native-combat/angela-s1-trajectory.json')).digest('hex'),m.NATIVE_PROJECTILE_KINEMATICS_SOURCE.trajectorySha256);
 for(const f of JSON.parse(raw).fixtures){
  const d={x:f.direction[0],y:f.direction[1],z:f.direction[2]},p={x:10000,y:1200,z:-10000};
  const result=m.nativeProjectileNoCapStep(p,d,f.velocityBefore,f.acceleration,f.deltaMs);
  assert.equal(result.velocityAfter,f.velocityAfter);assert.equal(result.distance,f.distance);
  assert.deepEqual(Object.values(result.displacement),f.rawDisplacement);
  assert.deepEqual(Object.values(result.position),Object.values(p).map((x,i)=>(x+f.rawDisplacement[i])|0));
 }
});
test('per-frame native truncation changes accumulated distance and retains constant-speed MUL W overflow',()=>{
 const whole=m.nativeProjectileNoCapScalar(13000,20000,66),first=m.nativeProjectileNoCapScalar(13000,20000,33),second=m.nativeProjectileNoCapScalar(first.velocityAfter,20000,33);
 assert.equal(whole.distance,901);assert.equal(first.distance+second.distance,900);assert.equal(whole.velocityAfter,second.velocityAfter);
 assert.equal(m.nativeProjectileNoCapScalar(2147483647,0,2).distance,0,'constant-speed product wraps to−2 before truncation');
 assert.throws(()=>m.nativeProjectileNoCapScalar(13000,20000,-1),/Nonnegative/);
 assert.throws(()=>m.nativeProjectileNoCapScalar(13000,20000,.5),/signed32/);
 assert.throws(()=>m.nativeProjectileNoCapScalar(1,2147483647,2147483647),/Signed64 overflow/);
});
