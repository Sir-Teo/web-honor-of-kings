import * as THREE from 'three';
import {createNativePresentationRenderer}from'./native-presentation-renderer';
import {NATIVE_ANGELA_S1_PARTICLE_PROFILE as profile}from'./native-projectile-visual-profile';
import {createNativeProjectileVisualMaterial,assertNativeProjectileVisualGeometry,nativeProjectileMatricesFromThree,updateNativeProjectileVisualMaterial}from'./native-projectile-visual-material';
import {loadNativeProjectileVisualAssets}from'./native-projectile-visual-assets';

/** GPU probe of authenticated source shader/texture on explicitly prepared
 * test geometry. This does not claim native ParticleSystem mesh generation. */
export async function mountNativeProjectileViewer(app:HTMLElement){
  app.innerHTML=`<main class="native-inspector native-projectile-inspector"><header><div><small>APK 12.1.1.6 · CONDITIONAL LOD4 MATERIAL</small><h1>Angela S1 particle shader</h1></div><a href="/">Return to game</a></header><nav style="flex-wrap:wrap;gap:16px"><label style="margin-left:0">Shader _Time.x <input aria-label="Particle shader Time x" type="number" value="0" step=".1" style="width:65px"></label><label style="margin-left:0">_UVTime.x <input aria-label="Particle UV time x" type="number" value="0" step=".1" style="width:65px"></label><label style="margin-left:0">_UVTime.y <input aria-label="Particle UV time y" type="number" value="0" step=".1" style="width:65px"></label><label style="margin-left:0">Prepared vertex alpha <input aria-label="Particle vertex alpha" type="range" min="0" max="1" step=".01" value="1"></label><label style="margin-left:0">Prepared quad size <input aria-label="Particle quad size" type="number" min=".01" max="4" step=".05" value=".85" style="width:65px"></label><label style="margin-left:0"><input aria-label="Particle texture flip Y" type="checkbox" checked> Flip image Y</label><label style="margin-left:0">Backdrop <select aria-label="Particle backdrop"><option value="#102039">Dark</option><option value="#999999">Gray</option><option value="#000000">Black</option></select></label></nav><section class="native-stage"><canvas aria-label="Native particle shader preview"></canvas><p id="native-status" role="status">Loading authenticated source program and texture…</p></section><footer id="native-evidence"><b>Source AlphaBlend pass0 / blob12 · Tint enabled · encoded texture · one cull-disabled draw</b><small>Prepared square positions/UV and white vertex RGB; alpha and size are explicit probes. Native billboard/stretch/cutout generation, particles, clocks, UV globals and active quality remain separate.</small><small>_Time and _UVTime components shown above are supplied directly; unused components are explicitly zero. This is a material GPU check, not native particle simulation.</small></footer></main>`;
  const canvas=app.querySelector<HTMLCanvasElement>('canvas')!,stage=app.querySelector<HTMLElement>('.native-stage')!,status=app.querySelector<HTMLElement>('#native-status')!;
  const input=(label:string)=>app.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!;
  const time=input('Particle shader Time x'),uvX=input('Particle UV time x'),uvY=input('Particle UV time y'),alpha=input('Particle vertex alpha'),size=input('Particle quad size'),flip=input('Particle texture flip Y');
  const backdrop=app.querySelector<HTMLSelectElement>('[aria-label="Particle backdrop"]')!;
  const renderer=createNativePresentationRenderer(canvas);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(backdrop.value);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.01,100);camera.position.set(0,0,3);camera.lookAt(0,0,0);
  let shaderError=false,disposed=false;
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
    shaderError=true;status.textContent='Source particle GPU compilation failed; see browser diagnostics.';
    console.error('Native particle shader',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));
  };
  const {programCode,texture}=await loadNativeProjectileVisualAssets();
  const geometry=new THREE.PlaneGeometry(1,1),uv=geometry.getAttribute('uv'),rgba=new Float32Array(geometry.getAttribute('position').count*4),nativeUv=new Float32Array(uv.count*4);
  for(let i=0;i<uv.count;i++){nativeUv[i*4]=uv.getX(i);nativeUv[i*4+1]=uv.getY(i);rgba.set([1,1,1,1],i*4);}
  geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(nativeUv,4));geometry.setAttribute('nativeParticleColor',new THREE.BufferAttribute(rgba,4));assertNativeProjectileVisualGeometry(geometry);
  const globals=()=>({_Time:[Number(time.value),0,0,0]as const,_UVTime:[Number(uvX.value),Number(uvY.value),0,0]as const});
  const mesh=new THREE.Mesh(geometry);mesh.scale.setScalar(Number(size.value));mesh.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const matrices=()=>nativeProjectileMatricesFromThree(mesh.matrixWorld,new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),{local:'unity-native',world:'unity-native'});
  const material=await createNativeProjectileVisualMaterial({passIndex:0,blobIndex:12,keywords:profile.variant.keywords,programCode,localSpace:'unity-native',matrices:matrices(),globals:globals(),mainTexture:texture,
    sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:flip.checked,colorDomain:'native-encoded-rgb'}});
  mesh.material=material;scene.add(mesh);mesh.onBeforeRender=()=>updateNativeProjectileVisualMaterial(material,matrices(),globals());
  function draw(){
    if(disposed)return;
    const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
    const numbers=[time,uvX,uvY,alpha,size].map(n=>Number(n.value));if(numbers.some(n=>!Number.isFinite(n))||numbers[4]<=0){status.textContent='Finite probe values and positive quad size required.';return;}
    mesh.scale.setScalar(numbers[4]);mesh.updateMatrixWorld(true);
    const color=geometry.getAttribute('nativeParticleColor');for(let i=0;i<color.count;i++)color.setW(i,Math.max(0,Math.min(1,numbers[3])));color.needsUpdate=true;
    const sampled=material.uniforms._MainTex.value as THREE.Texture;if(sampled.flipY!==flip.checked){sampled.flipY=flip.checked;sampled.needsUpdate=true;}
    renderer.setClearColor(backdrop.value);renderer.render(scene,camera);
    if(!shaderError)status.textContent=`Authenticated blob12 · ${renderer.info.render.calls} draw · prepared white RGB / alpha${Number(alpha.value).toFixed(2)} · explicit time/UV probes`;
  }
  const events=new AbortController();for(const control of[time,uvX,uvY,alpha,size,flip,backdrop])control.addEventListener('input',draw,{signal:events.signal});
  const observer=new ResizeObserver(draw);observer.observe(stage);draw();
  function dispose(){if(disposed)return;disposed=true;events.abort();observer.disconnect();geometry.dispose();for(const owned of material.userData.nativeExtraTextures??[])owned.dispose();material.dispose();texture.dispose();renderer.dispose();}
  window.addEventListener('pagehide',dispose,{once:true});
}
