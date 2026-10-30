import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s3-instance-arithmetic.json'),p=JSON.parse(bytes);const b=await build({entryPoints:['src/native-angela-s3-instance.ts'],bundle:true,write:false,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const branch={sourceAlignmentRaw:2,alignmentBasisOverrideBit29:false,size3D:false,rotation3D:false,particleRotation:0,incomingRotation:0,flip:[0,0,0],pivot:[0,0,0]};
const equal=(a,b,label)=>{assert.equal(a.length,b.length,label);for(let i=0;i<a.length;i++)assert.ok(a[i]===b[i],`${label}[${i}]: ${a[i]} != ${b[i]}`);};
test('prepared instance reproduces independent ARM64 fixtures including quaternion, cache position and nonuniform scalar inputs',()=>{
 assert.equal(api.NATIVE_ANGELA_S3_INSTANCE_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(p.fixtures.length,8);
 for(const f of p.fixtures){const o=api.prepareNativeAngelaS3Alignment2Instance({...f.inputs,...branch},'unity-native');equal(o.alignmentBasis,f.alignmentBasis,'basis');equal(o.normalBasis,f.normalBasis,'normal');equal(o.matrix,f.matrix,'matrix');assert.equal(o.particleSimulation,false);assert.equal(o.nativeBirthObserved,false);}
});
test('reflection changes both source coordinate bases exactly once',()=>{
 const input={...p.fixtures[4].inputs,...branch};const a=api.prepareNativeAngelaS3Alignment2Instance(input,'unity-native'),r=api.prepareNativeAngelaS3Alignment2Instance(input,'reflected-x');
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)assert.equal(r.matrix[j*4+i],(i===0?-1:1)*(j===0?-1:1)*a.matrix[j*4+i]);
 assert.equal(r.matrix[12],-a.matrix[12]);assert.equal(r.matrix[13],a.matrix[13]);assert.equal(r.matrix[15],1);
});
test('unsupported rotation/flip/selector states are rejected without defaults or birth inference',()=>{
 const i={...p.fixtures[0].inputs,...branch},run=x=>api.prepareNativeAngelaS3Alignment2Instance(x,'unity-native');
 for(const change of[{particleRotation:1},{incomingRotation:.5},{rotation3D:true},{size3D:true},{sourceAlignmentRaw:0},{alignmentBasisOverrideBit29:true},{flip:[0,1,0]},{pivot:[1,0,0]}])assert.throws(()=>run({...i,...change}),/supported/);
 assert.throws(()=>run({...i,cachedMatrix3c:undefined}),/Explicit/);assert.throws(()=>run({...i,particleSize:NaN}),/finite/);assert.throws(()=>api.prepareNativeAngelaS3Alignment2Instance(i),/coordinate/);
});
