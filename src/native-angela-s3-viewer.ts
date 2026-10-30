import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createNativePresentationRenderer} from './native-presentation-renderer';
import {NATIVE_ANGELA_S3_MATERIAL_PROFILES as profiles} from './native-angela-s3-material-profile';
import {prepareNativeAngelaS3BeamMesh} from './native-angela-s3-prepared-mesh';
import {prepareNativeAngelaS3FixtureGeometry} from './native-angela-s3-fixture-geometry';
import {NATIVE_ANGELA_S3_CONDITIONAL_ALIGNMENT2_FIXTURE as fixture} from './native-angela-s3-particle-stage-profile';
import {assertNativeProjectileVisualGeometry,assertNativeS3OpaquePresentation,createNativeAngelaS3Material,loadNativeAngelaS3MaterialAssets,nativeProjectileMatricesFromThree,updateNativeAngelaS3Material} from './native-angela-s3-material';

/** Conditional source-mesh/material probe. No particle instance, hierarchy,
 * An optional prepared instance uses an explicit synthetic cache/particle fixture;
 * current native birth, hierarchy/attachment, UV script and clock stay separate. */
export async function mountNativeAngelaS3Viewer(app:HTMLElement){
  app.innerHTML=`<main class="native-inspector"><header><div><small>APK 12.1.1.6 · CONDITIONAL LOD4 INPUTS</small><h1>Angela ultimate shader</h1></div><a href="/">Return to game</a></header><nav style="flex-wrap:wrap;gap:14px"><label>Component <select aria-label="Ultimate component"><option value="beam">Source beam mesh</option><option value="glow">Glow on prepared square</option></select></label><label>Geometry stage <select aria-label="Ultimate geometry stage"><option value="source">Uninstanced input</option><option value="prepared">Prepared source fixture</option></select></label><label>_Time.x <input aria-label="Ultimate shader Time x" type="number" value="0" step=".1" style="width:65px"></label><label>_UVTime.x <input aria-label="Ultimate UV time x" type="number" value="0" step=".1" style="width:65px"></label><label>_UVTime.y <input aria-label="Ultimate UV time y" type="number" value="0" step=".1" style="width:65px"></label><label>Prepared alpha <input aria-label="Ultimate prepared alpha" type="range" min="0" max="1" step=".01" value="1"></label><label><input aria-label="Ultimate texture flip Y" type="checkbox" checked> Flip image Y</label><label>Backdrop <select aria-label="Ultimate backdrop"><option value="#102039">Dark</option><option value="#999999">Gray</option><option value="#000000">Black</option></select></label></nav><section class="native-stage"><canvas aria-label="Native ultimate material preview"></canvas><p id="native-status" role="status">Loading authenticated source materials…</p></section><footer id="native-evidence"><b>Beam: source eight vertices / four triangles · Glow: prepared square · white RGB / explicit alpha</b><small>Drag to orbit. Native particle size11, AGE scale1.6, hierarchy/attachment, emission, UV-scroll script and active quality are separate. This is an uninstanced source-mesh/material probe.</small><small>Source RGB-only mask requires this opaque default framebuffer to have ALPHA_BITS=0. Time and UV inputs are explicit probes, not native clock values.</small></footer></main>`;
  const canvas=app.querySelector<HTMLCanvasElement>('canvas')!,stage=app.querySelector<HTMLElement>('.native-stage')!,status=app.querySelector<HTMLElement>('#native-status')!;
  const input=(name:string)=>app.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
  const time=input('Ultimate shader Time x'),uvX=input('Ultimate UV time x'),uvY=input('Ultimate UV time y'),alpha=input('Ultimate prepared alpha'),flip=input('Ultimate texture flip Y');
  const geometryStage=app.querySelector<HTMLSelectElement>('[aria-label="Ultimate geometry stage"]')!;
  const component=app.querySelector<HTMLSelectElement>('[aria-label="Ultimate component"]')!,backdrop=app.querySelector<HTMLSelectElement>('[aria-label="Ultimate backdrop"]')!;
  const renderer=createNativePresentationRenderer(canvas);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  try{assertNativeS3OpaquePresentation(renderer);}catch(error){renderer.dispose();throw error;}
  const gl=renderer.getContext(),alphaBits=gl.getParameter(gl.ALPHA_BITS) as number;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.01,100);camera.position.set(.75,.55,1.25);
  const controls=new OrbitControls(camera,canvas);controls.target.set(0,.2977,0);controls.update();
  let disposed=false,shaderError=false;
  renderer.debug.onShaderError=(context,program,vertex,fragment)=>{shaderError=true;status.textContent='Source ultimate GPU compilation failed; inspect browser diagnostics.';console.error('Native ultimate shader',context.getProgramInfoLog(program),context.getShaderInfoLog(vertex),context.getShaderInfoLog(fragment));};
  const entries:{layer:'beam'|'glow';mesh:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;texture:THREE.Texture}[]=[];
  const globals=()=>({_Time:[Number(time.value),0,0,0]as const,_UVTime:[Number(uvX.value),Number(uvY.value),0,0]as const});
  try{
    for(const layer of ['beam','glow']as const){
      const assets=await loadNativeAngelaS3MaterialAssets(layer),geometry=new THREE.BufferGeometry();
      try{
        if(layer==='beam'){
          const source=prepareNativeAngelaS3BeamMesh('unity-native',[1,1,1,1]);
          geometry.setAttribute('position',new THREE.BufferAttribute(source.positions,3));geometry.setIndex(new THREE.BufferAttribute(source.indices,1));
          const uv=new Float32Array(source.uv0.length*2);for(let i=0;i<source.uv0.length/2;i++){uv[i*4]=source.uv0[i*2];uv[i*4+1]=source.uv0[i*2+1];}
          geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(uv,4));geometry.setAttribute('nativeParticleColor',new THREE.BufferAttribute(source.colors,4));
        }else{
          const square=new THREE.PlaneGeometry(.6,.6);geometry.copy(square);square.dispose();geometry.translate(0,.3,0);
          const uv=geometry.getAttribute('uv'),nativeUv=new Float32Array(uv.count*4),rgba=new Float32Array(uv.count*4).fill(1);
          for(let i=0;i<uv.count;i++){nativeUv[i*4]=uv.getX(i);nativeUv[i*4+1]=uv.getY(i);}
          geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(nativeUv,4));geometry.setAttribute('nativeParticleColor',new THREE.BufferAttribute(rgba,4));
        }
        assertNativeProjectileVisualGeometry(geometry);
        const profile=profiles[layer],material=await createNativeAngelaS3Material({layer,passIndex:0,blobIndex:profile.variant.blobIndex,keywords:profile.variant.keywords,rgbWriteMaskContract:'opaque-default-no-alpha-bits',programCode:assets.programCode,localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals:globals(),mainTexture:assets.texture,sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}});
        const mesh=new THREE.Mesh(geometry,material);scene.add(mesh);entries.push({layer,mesh,texture:assets.texture});
        mesh.onBeforeRender=()=>updateNativeAngelaS3Material(material,nativeProjectileMatricesFromThree(mesh.matrixWorld,new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),{local:'unity-native',world:'unity-native'}),globals());
      }catch(error){geometry.dispose();assets.texture.dispose();throw error;}
    }
  }catch(error){for(const entry of entries)disposeEntry(entry);controls.dispose();renderer.dispose();throw error;}
  function disposeEntry(entry:typeof entries[number]){entry.mesh.geometry.dispose();for(const texture of entry.mesh.material.userData.nativeExtraTextures??[])texture.dispose();entry.mesh.material.dispose();entry.texture.dispose();}
  function updateGeometryStage(){
    const prepared=geometryStage.value==='prepared'&&component.value==='beam';
    geometryStage.disabled=component.value!=='beam';
    const beam=entries.find(entry=>entry.layer==='beam')!;
    const source=prepareNativeAngelaS3BeamMesh('unity-native',[1,1,1,1]);
    const preparedSource=prepared?prepareNativeAngelaS3FixtureGeometry():null;
    beam.mesh.geometry.setAttribute('position',new THREE.BufferAttribute(preparedSource?.positions??source.positions,3));
    beam.mesh.geometry.setAttribute('nativeParticleColor',preparedSource?
      new THREE.Uint8BufferAttribute(preparedSource.colors,4,true):new THREE.BufferAttribute(source.colors,4));
    beam.mesh.geometry.computeBoundingSphere();
    const mesh=entries.find(entry=>entry.layer===component.value)!.mesh;
    mesh.geometry.computeBoundingSphere();const sphere=mesh.geometry.boundingSphere!;
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).add(new THREE.Vector3(.8,.65,1).normalize().multiplyScalar(sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.25));
    controls.update();
    app.querySelector<HTMLElement>('#native-evidence')!.innerHTML=prepared?
      '<b>Prepared alignment2 instance · CPU baked source arithmetic · packed RGBA255/234/223/198</b><small>Explicit identity parent/root, source child pose, staged size17.6 and zero-position/rotation particle. Cache and birth inputs are prepared, not live observations. The fixed original packed-position decode is source matched. Complete emission, attachment and clock remain separate.</small><small>CPU positions use exact source float32/FMA staging; the shader receives identity ObjectToWorld. Native current program/gates and active draw are unobserved.</small>':
      '<b>Beam: source eight vertices / four triangles · Glow: prepared square · white RGB / explicit alpha</b><small>Uninstanced source inputs. Native particle birth, instance/cache inputs, hierarchy/attachment, emission, UV script and active quality remain separate.</small><small>Source RGB-only mask requires opaque default framebuffer ALPHA_BITS=0; time and UV values are explicit probes.</small>';
    canvas.dataset.nativeUltimateGeometry=prepared?'conditional-prepared-instance':'uninstanced-source';
  }
  function draw(){
    if(disposed)return;
    const values=[time,uvX,uvY,alpha].map(control=>Number(control.value));if(values.some(n=>!Number.isFinite(n))){status.textContent='Finite explicit probe values required.';return;}
    const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setClearColor(backdrop.value);
    for(const entry of entries){entry.mesh.visible=entry.layer===component.value;const color=entry.mesh.geometry.getAttribute('nativeParticleColor');for(let i=0;i<color.count;i++)color.setW(i,Math.max(0,Math.min(1,values[3]))*(entry.layer==='beam'&&geometryStage.value==='prepared'?fixture.hostMode4WhiteMeshColorOutputRgba[3]/255:1));color.needsUpdate=true;const texture=entry.mesh.material.uniforms._MainTex.value as THREE.Texture;if(texture.flipY!==flip.checked){texture.flipY=flip.checked;texture.needsUpdate=true;}}
    renderer.render(scene,camera);
    if(!shaderError)status.textContent=`Authenticated ${component.value} blob${profiles[component.value as 'beam'|'glow'].variant.blobIndex} · ${renderer.info.render.calls} draw · ALPHA_BITS=${alphaBits} · ${component.value==='beam'&&geometryStage.value==='prepared'?'prepared source instance / packed RGBA':'prepared white RGB'} / alpha scale${values[3].toFixed(2)}`;
  }
  const events=new AbortController();for(const control of[time,uvX,uvY,alpha,flip,component,backdrop])control.addEventListener('input',draw,{signal:events.signal});
  for(const control of[geometryStage,component])control.addEventListener('input',()=>{updateGeometryStage();draw();},{signal:events.signal});
  controls.addEventListener('change',draw);updateGeometryStage();const observer=new ResizeObserver(draw);observer.observe(stage);draw();
  window.addEventListener('pagehide',()=>{if(disposed)return;disposed=true;events.abort();observer.disconnect();controls.dispose();for(const entry of entries)disposeEntry(entry);renderer.dispose();},{once:true});
}
