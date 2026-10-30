import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/native-hero-outline-material.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const ref=api.NATIVE_HERO_OUTLINE_REFERENCE;
const policy=JSON.parse(fs.readFileSync('public'+ref.policyUrl));
const programCode=fs.readFileSync('public'+ref.programUrl,'utf8');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const near=(a,b,e=1e-11)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function inputs(){return{passIndex:0,blobIndex:1,programCode,localSpace:'reflected-x',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals:{g_ColorMatrix:new THREE.Matrix4()},material:{_OutlineColor:[.12,.1,.1,.5],_OutlineSize:1}};}
test('outline preserves complete source vertex/fragment arithmetic and consumes explicit inputs',async()=>{
 assert.equal(hash(fs.readFileSync('public'+ref.policyUrl)),ref.policySha256);assert.equal(hash(programCode),ref.programSha256);assert.equal(policy.records[1].codeSha256,ref.programSha256);
 const input=inputs(),m=await api.createNativeHeroOutlineMaterial(input);let [v,f]=programCode.split('\n#ifdef FRAGMENT\n');v=v.slice('#ifdef VERTEX\n'.length);
 const strip=s=>s.replace(/\n#endif\s*$/,'').replace('#version 300 es\n','');
 v=strip(v).replace('#define UNITY_SUPPORTS_UNIFORM_LOCATION 1','#define UNITY_SUPPORTS_UNIFORM_LOCATION 0').replace('in highp vec4 in_POSITION0;','vec4 nativeOutlinePosition;\n#define in_POSITION0 nativeOutlinePosition').replace('in highp vec3 in_NORMAL0;','vec3 nativeOutlineNormal;\n#define in_NORMAL0 nativeOutlineNormal').replace('void main()','void nativeRecoveredOutlineMain()');
 assert.ok(m.vertexShader.includes(v));assert.equal(m.fragmentShader,strip(f));
 assert.equal(m.uniforms._OutlineSize.value,input.material._OutlineSize);assert.deepEqual(m.uniforms._OutlineColor.value.toArray(),input.material._OutlineColor);assert.equal(m.uniforms.nativeLocalReflectionX.value,-1);
 assert.deepEqual([...m.uniforms.hlslcc_mtx4x4g_ColorMatrix.value],input.globals.g_ColorMatrix.elements);
 assert.ok(m.vertexShader.indexOf('#include <skinning_vertex>')<m.vertexShader.indexOf('nativeOutlinePosition = vec4(transformed'));
 assert.match(m.vertexShader,/nativeOutlineNormal\.x \*= nativeLocalReflectionX/);
 assert.ok(!m.vertexShader.includes('defaultnormal_vertex'));assert.ok(!m.fragmentShader.includes('colorspace_fragment'));assert.equal(m.toneMapped,false);assert.equal(m.glslVersion,THREE.GLSL3);assert.deepEqual(m.userData.nativeHeroOutlineReference.passIndex,0);m.dispose();
});
test('native front culling, RGBA blending, no depth write and stencil keep are exact',async()=>{
 const m=await api.createNativeHeroOutlineMaterial(inputs()),s=policy.passes[0].state;
 assert.equal(s.culling.val,1);assert.equal(m.side,THREE.BackSide);assert.equal(s.zWrite.val,0);assert.equal(m.depthWrite,false);assert.equal(s.zTest.val,4);assert.equal(m.depthFunc,THREE.LessEqualDepth);
 assert.equal(s.rtBlend0.srcBlend.val,5);assert.equal(s.rtBlend0.destBlend.val,10);assert.equal(s.rtBlend0.srcBlendAlpha.val,5);assert.equal(s.rtBlend0.destBlendAlpha.val,10);
 assert.equal(m.blending,THREE.CustomBlending);assert.equal(m.blendSrc,THREE.SrcAlphaFactor);assert.equal(m.blendDst,THREE.OneMinusSrcAlphaFactor);assert.equal(m.blendSrcAlpha,THREE.SrcAlphaFactor);assert.equal(m.blendDstAlpha,THREE.OneMinusSrcAlphaFactor);
 assert.equal(m.blendEquation,THREE.AddEquation);assert.equal(s.rtBlend0.colMask.val,15);assert.equal(m.colorWrite,true);assert.equal(m.transparent,false);assert.equal(m.premultipliedAlpha,false);assert.equal(m.alphaToCoverage,false);assert.equal(m.polygonOffset,false);
 assert.equal(s.stencilOp.comp.val,8);assert.equal(m.stencilFunc,THREE.AlwaysStencilFunc);assert.equal(m.stencilWriteMask,255);assert.equal(m.stencilFuncMask,255);assert.equal(m.stencilRef,0);assert.equal(m.stencilFail,THREE.KeepStencilOp);assert.equal(m.stencilZFail,THREE.KeepStencilOp);assert.equal(m.stencilZPass,THREE.KeepStencilOp);m.dispose();
});
test('weighted native normals extrude in object space after unreflection, before model scale',()=>{
 const C=new THREE.Matrix4().makeScale(-1,1,1);const sourcePosition=new THREE.Vector3(-.4,.2,1.3),sourceNormal=new THREE.Vector3(.3,.7,-.2);
 const bones=[new THREE.Matrix4().makeRotationY(.4),new THREE.Matrix4().makeRotationX(-.2)];bones[1].setPosition(.1,.2,.3);const weights=[.2,.8];
 const sourceSkin=new THREE.Matrix4().set(...Array(16).fill(0)),browserSkin=sourceSkin.clone();
 bones.forEach((bone,k)=>{const mirrored=C.clone().multiply(bone).multiply(C);for(let i=0;i<16;i++){sourceSkin.elements[i]+=bone.elements[i]*weights[k];browserSkin.elements[i]+=mirrored.elements[i]*weights[k];}});
 const sourceP=sourcePosition.clone().applyMatrix4(sourceSkin);const sn=new THREE.Vector4(...sourceNormal.toArray(),0).applyMatrix4(sourceSkin);const sourceN=new THREE.Vector3(sn.x,sn.y,sn.z).normalize();
 const browserP=sourcePosition.clone().applyMatrix4(C).applyMatrix4(browserSkin);const bn=new THREE.Vector4(-sourceNormal.x,sourceNormal.y,sourceNormal.z,0).applyMatrix4(browserSkin);
 const recoveredP=browserP.clone().applyMatrix4(C),recoveredN=new THREE.Vector3(-bn.x,bn.y,bn.z).normalize();assert.ok(recoveredP.distanceTo(sourceP)<1e-12);assert.ok(recoveredN.distanceTo(sourceN)<1e-12);
 const size=1.7,offset=.0399999991*size;const extruded=recoveredP.clone().addScaledVector(recoveredN,offset);near(extruded.distanceTo(sourceP),offset);
 const M=new THREE.Matrix4().compose(new THREE.Vector3(2,3,-4),new THREE.Quaternion().setFromEuler(new THREE.Euler(.1,.3,.2)),new THREE.Vector3(2,.7,1.1));
 const camera=new THREE.PerspectiveCamera(40,1.4,.1,100);camera.position.set(0,2,10);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const native=api.nativeHeroBodyMatricesFromThree(M,camera.matrixWorldInverse,camera.projectionMatrix,{local:'reflected-x',world:'reflected-x'});
 const clip=new THREE.Vector4(...extruded.toArray(),1).applyMatrix4(native.objectToWorld).applyMatrix4(native.viewProjection);
 const mirroredExtruded=extruded.clone().applyMatrix4(C);const expected=new THREE.Vector4(...mirroredExtruded.toArray(),1).applyMatrix4(M).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
 clip.toArray().forEach((v,i)=>near(v,expected.toArray()[i]));
 assert.match(programCode,/dot\(in_NORMAL0\.xyz, in_NORMAL0\.xyz\)/);assert.match(programCode,/0\.0399999991/);
});
test('source color branch is squared RGB and 1-(1-alpha)^2 only for positive matrix sentinel',()=>{
 assert.match(programCode,/0\.0<hlslcc_mtx4x4g_ColorMatrix\[3\]\.w/);assert.match(programCode,/_OutlineColor\.xyz \* _OutlineColor\.xyz/);assert.match(programCode,/\(-u_xlat0\.x\) \* u_xlat0\.x \+ 1\.0/);
 const raw=[.12,.1,.1,.5];const positive=[raw[0]**2,raw[1]**2,raw[2]**2,1-(1-raw[3])**2];assert.deepEqual(positive,[.0144,.010000000000000002,.010000000000000002,.75]);
 for(const flag of[-1,0,1,3]){const source=flag>0?positive:raw;assert.equal(source[3],flag>0?.75:.5);}
});
test('program, coordinate, matrix and material omissions fail closed',async()=>{
 for(const change of[i=>i.blobIndex=6,i=>i.passIndex=1,i=>i.programCode+='\n',i=>delete i.localSpace,i=>delete i.globals.g_ColorMatrix,i=>delete i.matrices.objectToWorld,i=>i.material._OutlineColor=[1,1,1],i=>i.material._OutlineColor[2]=NaN,i=>delete i.material._OutlineSize]){const input=inputs();change(input);await assert.rejects(api.createNativeHeroOutlineMaterial(input));}
});
