import * as THREE from 'three';
import {NATIVE_JUNGLE_EFFECT_PROFILE as PROFILE} from './native-jungle-effect-profile';
type TextureBinding={slot:string;scale:{x:number;y:number};offset:{x:number;y:number}};
type Source={source:{fileKey:string;pathId:string;sha256:string};textures:TextureBinding[];shaderSource:{source:{fileKey:string;pathId:string;sha256:string}};floats:Record<string,number>;colors:Record<string,{r:number;g:number;b:number;a:number}>};
const prepared=new WeakMap<THREE.Material,{uniforms:Record<string,{value:any}>;seconds:number}>();
/** Exact retained pass0/material-keyword effect branch. Runtime globals are explicit browser policy. */
export function configureNativeJungleEffect(material:THREE.MeshBasicMaterial,source:Source,textures:THREE.Texture[]):boolean{
 const id=source.source.fileKey+'-'+source.source.pathId;
 const bound=(PROFILE.materials as Record<string,any>)[id];if(!bound)return false;
 if(bound.source.sha256!==source.source.sha256)throw new Error('Changed native effect material');
 const definition=(PROFILE.shaders as Record<string,any>)[bound.shaderKey];if(definition.source.sha256!==source.shaderSource.source.sha256)throw new Error('Changed native effect shader');
 const additive=bound.shaderKey==='7f734b51cd46c2a5';
 const record=definition.records.find((r:any)=>r.blobIndex===(additive?10:2));if(!record)throw new Error('Missing exact effect program');
 if(JSON.stringify(bound.keywords)!==JSON.stringify(additive?['_TINTCOLOR_ON']:[]))throw new Error('Unadmitted effect keyword variant');
 const uniforms:Record<string,{value:any}>={_Time:{value:new THREE.Vector4()},g_ExposureScale:{value:new THREE.Vector4(1,1,1,1)},hlslcc_mtx4x4g_ColorMatrix:{value:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0])},_UVTime:{value:new THREE.Vector4()}};
 for(const p of definition.properties.m_Props){const c=source.colors[p.m_Name];const val=[0,1,2,3].map(i=>p[`m_DefValue[${i}]`]);uniforms[p.m_Name]={value:p.m_Type===0||p.m_Type===1?new THREE.Vector4(c?.r??val[0],c?.g??val[1],c?.b??val[2],c?.a??val[3]):source.floats[p.m_Name]??val[0]};}
 source.textures.forEach((binding,i)=>{const t=textures[i];if(!t)throw new Error('Unbound exact effect texture');t.colorSpace=THREE.NoColorSpace;uniforms[binding.slot]={value:t};uniforms[binding.slot+'_ST']={value:new THREE.Vector4(binding.scale.x,binding.scale.y,binding.offset.x,binding.offset.y)};});
 const state=definition.passes[0].state,resolve=(x:any)=>x.name==='<noninit>'?x.val:source.floats[x.name]??uniforms[x.name]?.value;
 const blend:Record<number,THREE.BlendingDstFactor>={0:THREE.ZeroFactor,1:THREE.OneFactor,3:THREE.SrcColorFactor,5:THREE.SrcAlphaFactor,10:THREE.OneMinusSrcAlphaFactor};
 material.transparent=true;material.blending=THREE.CustomBlending;material.blendEquation=material.blendEquationAlpha=THREE.AddEquation;
 material.blendSrc=blend[resolve(state.rtBlend0.srcBlend)]as THREE.BlendingSrcFactor;material.blendDst=blend[resolve(state.rtBlend0.destBlend)];
 material.blendSrcAlpha=state.rtBlend0.colMask.val===14?THREE.ZeroFactor:blend[resolve(state.rtBlend0.srcBlendAlpha)]as THREE.BlendingSrcFactor;material.blendDstAlpha=state.rtBlend0.colMask.val===14?THREE.OneFactor:blend[resolve(state.rtBlend0.destBlendAlpha)];
 if(material.blendSrc===undefined||material.blendDst===undefined||resolve(state.zTest)!==4||resolve(state.culling)!==0||resolve(state.zWrite)!==0)throw new Error('Unadmitted effect pipeline');
 material.depthWrite=false;material.depthTest=true;material.depthFunc=THREE.LessEqualDepth;material.side=THREE.DoubleSide;material.toneMapped=false;
 const varying=additive?'varying highp vec2 vs_TEXCOORD0;':'varying highp vec4 vs_TEXCOORD0;';
 const vertexHeader=`attribute vec4 nativeSourceColor;\n${varying}\nvarying mediump vec4 vs_TEXCOORD1;\nuniform vec4 _Time; uniform vec4 _MainTex_ST; uniform vec4 _MainTex1_ST; uniform vec4 _MainTex2_ST; uniform vec4 _UVTime; uniform vec4 _Color; uniform float _MMultiplier; uniform float _ScrollX; uniform float _ScrollY; uniform float _Scroll2X; uniform float _Scroll2Y;`;
 const vertex=additive?'vs_TEXCOORD0=uv*_MainTex_ST.xy+_MainTex_ST.zw+fract(_Time.xx*_UVTime.xy*0.00999999978)*100.0;vs_TEXCOORD1=nativeSourceColor;':'vs_TEXCOORD0.xy=uv*_MainTex1_ST.xy+_MainTex1_ST.zw+fract(_Time.xx*vec2(_ScrollX,_ScrollY));vs_TEXCOORD0.zw=uv*_MainTex2_ST.xy+_MainTex2_ST.zw+fract(_Time.xx*vec2(_Scroll2X,_Scroll2Y));vs_TEXCOORD1=_MMultiplier*_Color*nativeSourceColor;';
 let fragment=record.code.split('#ifdef FRAGMENT')[1];fragment=fragment.slice(fragment.indexOf('uniform ')).replace(/UNITY_LOCATION\(\d+\) /g,'').replace(/^in /gm,'varying ').replace(/^layout\(location = 0\) out mediump vec4 SV_Target0;\n/m,'').replaceAll('SV_Target0','gl_FragColor').replaceAll('texture(','texture2D(').replaceAll('#endif','');
 material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader=vertexHeader+'\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+vertex);shader.fragmentShader='precision highp float;\nprecision highp int;\n'+fragment;};
 material.customProgramCacheKey=()=>`native-jungle-source-effect-${bound.shaderKey}-${record.blobIndex}`;
 material.userData.nativeEffectProgram={shaderKey:bound.shaderKey,blobIndex:record.blobIndex,sha256:record.sha256,sourceUniforms:'serialized material/defaults; browserTime/20, no global keyword/fog/TAA, ColorMatrix transfer disabled'};
 material.userData.nativeMaterialPolicy='source effect pass0/material keyword/vertexRGBA/fragment equations/blend; selected runtime globals remain explicit browser policy';
 prepared.set(material,{uniforms,seconds:0});return true;
}
export function attachNativeJungleEffectColors(rendererId:string,mesh:THREE.Mesh){const source=(PROFILE.renderers as Record<string,any>)[rendererId];if(!source)return;if(mesh.geometry.getAttribute('position').count!==source.vertexCount)throw new Error('Changed source effect vertex layout');mesh.geometry.setAttribute('nativeSourceColor',new THREE.Float32BufferAttribute(source.rgba,4));}
export function advanceNativeJungleEffects(root:THREE.Object3D,dt:number){const seen=new Set<THREE.Material>();root.traverse(n=>{if(n instanceof THREE.Mesh)for(const m of Array.isArray(n.material)?n.material:[n.material]){if(seen.has(m))continue;seen.add(m);const state=prepared.get(m);if(state){state.seconds+=dt;state.uniforms._Time.value.set(state.seconds/20,state.seconds,state.seconds*2,state.seconds*3);}}});}
