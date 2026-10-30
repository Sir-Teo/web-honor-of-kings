import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const r=await build({entryPoints:['src/native-movement.ts','src/native-movement-profile.ts'],bundle:true,write:false,format:'esm',platform:'node',outdir:'test'});
const load=async name=>import('data:text/javascript;base64,'+Buffer.from(r.outputFiles.find(x=>x.path.endsWith('/'+name+'.js')).text).toString('base64'));
const m=await load('native-movement'),p=await load('native-movement-profile');
const fixture=JSON.parse(await readFile('public/reference/native-combat/movement-arithmetic.json','utf8'));
const pt=a=>({x:a[0],y:a[1],z:a[2]});
test('uniform point step matches isolated ARM64 execution of retained native bytes, including wrap boundaries',()=>{
 for(const f of fixture.moveTowards)assert.deepEqual(m.nativeMoveTowardsRaw(pt(f.current),pt(f.target),f.travelRaw),pt(f.expected),JSON.stringify(f));
});
test('native speed×milliseconds uses32-bit product and signed truncation',()=>{
 for(const f of fixture.travel)assert.equal(m.nativeUniformTravelRaw(f.speedRaw,f.deltaMs),f.expected,JSON.stringify(f));
 assert.deepEqual(m.nativeUniformMovementRaw(pt([0,0,0]),pt([1000,0,0]),3850,33),pt([127,0,0]));
});
test('integer norm uses native signed64 floor sqrt, and display conversion matches ARM float32 output bits',()=>{
 for(const f of fixture.squareRoot)assert.equal(m.nativeFloorSquareRoot64(BigInt(f.inputBits)),BigInt(f.outputUnsigned32));
 const view=new DataView(new ArrayBuffer(4));
 for(const f of fixture.display)for(let i=0;i<3;i++){
  view.setFloat32(0,m.nativeDisplayLocalComponent(f.raw[i]),true);assert.equal(view.getUint32(0,true),f.expectedFloat32Bits[i]);
 }
});
test('source hero bases and callback floor retain exact table/proof associations',async()=>{
 assert.deepEqual(Object.fromEntries(Object.entries(p.NATIVE_HERO_MOVEMENT).map(([k,v])=>[k,v.baseSpeedRaw])),{arthur:3850,angela:3600,'hou-yi':3700});
 assert.equal(m.nativeMovementBaseSpeed(0),1200);assert.equal(m.nativeMovementBaseSpeed(3850),3850);
 for(const [path,sha]of Object.entries(p.NATIVE_MOVEMENT_PROFILE_PROOF.sourceFiles))assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),sha,path);
 assert.throws(()=>m.nativeUniformTravelRaw(3850,.5),RangeError);
 assert.throws(()=>m.nativeMoveTowardsRaw(pt([NaN,0,0]),pt([1,0,0]),1),RangeError);
});
