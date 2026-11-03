import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createNativePresentationRenderer} from './native-presentation-renderer';
import {NATIVE_SPARKFORGED_VISUAL_PROFILE as P} from './native-sparkforged-visual-profile';
import {prepareSparkforgedRibbonFixture,sparkforgedAtlasTile} from './native-sparkforged-visual';
import {assertNativeProjectileVisualGeometry,createNativeSourceAdditiveMaterial,loadNativeSourceAdditiveAssets,
  nativeProjectileMatricesFromThree,updateNativeAngelaS3Material} from './native-angela-s3-material';

/** Inspect original prepared mesh bytes and atlas tiles, independently of
 * unimplemented live beam geometry, attachment and presentation scheduling. */
export async function mountNativeSparkforgedViewer(app:HTMLElement){
  app.innerHTML=`<main class="native-inspector sparkforged-inspector"><header><div><small>APK 12.1.1.6 · RECOVERED BEAM INPUTS</small><h1>Sparkforged beam</h1></div><a href="/">Return to game</a></header><nav><label>Shape<select aria-label="Beam shape"></select></label><label>Atlas frame<select aria-label="Beam atlas frame"></select></label><label>Background<select aria-label="Beam background"><option value="#102039">Dark</option><option value="#999999">Gray</option><option value="#000000">Black</option></select></label></nav><section class="native-stage"><canvas aria-label="Sparkforged source beam preview"></canvas><p id="native-status" role="status">Loading authenticated beam assets…</p></section><footer id="native-evidence"><b>Original ribbon vertices · recovered texture and shader · manual atlas frame</b><small>Drag to orbit the fixed mesh. White vertex color and identity geometry matrices are prepared inputs. Active LOD, live camera geometry, actor attachment and automatic animation remain separate.</small><small>The game’s bounce damage is integrated; this inspection does not add its beam presentation to matches.</small></footer></main>`;
  const shape=app.querySelector<HTMLSelectElement>('[aria-label="Beam shape"]')!,frame=app.querySelector<HTMLSelectElement>('[aria-label="Beam atlas frame"]')!;
  const backdrop=app.querySelector<HTMLSelectElement>('[aria-label="Beam background"]')!;
  const names=['6 metre line','Translated line','Rotated line','Diagonal line','30 metre line','Coincident ends'];
  for(const [select,labels]of [[shape,names],[frame,P.atlas.map(tile=>'Frame '+tile.index)]] as const){
    labels.forEach((label,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=label;select.append(option);});
  }
  const canvas=app.querySelector<HTMLCanvasElement>('canvas')!,stage=app.querySelector<HTMLElement>('.native-stage')!,status=app.querySelector<HTMLElement>('#native-status')!;
  const renderer=createNativePresentationRenderer(canvas);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.01,300),controls=new OrbitControls(camera,canvas);
  const globals={_Time:[0,0,0,0]as const,_UVTime:[0,0,0,0]as const};
  let disposed=false,failed=false,assets:Awaited<ReturnType<typeof loadNativeSourceAdditiveAssets>>|undefined;
  let material:THREE.ShaderMaterial|undefined,geometry:THREE.BufferGeometry|undefined;
  const events=new AbortController();let observer:ResizeObserver|undefined;
  const dispose=()=>{
    if(disposed)return;disposed=true;events.abort();observer?.disconnect();controls.dispose();
    geometry?.dispose();for(const texture of material?.userData.nativeExtraTextures??[])texture.dispose();
    material?.dispose();assets?.texture.dispose();renderer.dispose();
  };
  window.addEventListener('pagehide',dispose,{once:true});
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
    failed=true;status.textContent='Beam shader compilation failed; inspect browser diagnostics.';
    console.error('Sparkforged source shader',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));
  };
  try{
    assets=await loadNativeSourceAdditiveAssets(P.material);
    if(disposed){assets.texture.dispose();return;}
    material=await createNativeSourceAdditiveMaterial({layer:'beam',passIndex:0,blobIndex:P.material.variant.blobIndex,
      keywords:P.material.variant.keywords,rgbWriteMaskContract:'opaque-default-no-alpha-bits',programCode:assets.programCode,
      localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals,mainTexture:assets.texture,
      sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}},P.material);
    if(disposed){for(const texture of material.userData.nativeExtraTextures??[])texture.dispose();material.dispose();return;}
    geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));
    geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(new Float32Array(16),4));
    geometry.setAttribute('nativeParticleColor',new THREE.Uint8BufferAttribute(new Uint8Array(16),4,true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(6),1));
    const mesh=new THREE.Mesh(geometry,material);scene.add(mesh);
    mesh.onBeforeRender=()=>updateNativeAngelaS3Material(material!,nativeProjectileMatricesFromThree(mesh.matrixWorld,
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),{local:'unity-native',world:'unity-native'}),globals);
    function draw(){
      if(disposed||!material)return;
      const tile=sparkforgedAtlasTile(Number(frame.value));
      (material.uniforms._MainTex_ST.value as THREE.Vector4).set(tile.scale[0],tile.scale[1],tile.offset[0],tile.offset[1]);
      const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
      renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setClearColor(backdrop.value);
      renderer.render(scene,camera);
      const gl=renderer.getContext(),alphaBits=gl.getParameter(gl.ALPHA_BITS);
      canvas.dataset.sparkforged=JSON.stringify({shape:Number(shape.value),frame:tile.index,drawCalls:renderer.info.render.calls,alphaBits,failed});
      if(!failed)status.textContent=`Frame ${tile.index} · 4 native vertices · 2 triangles · ${renderer.info.render.calls} draw · ALPHA_BITS=${alphaBits}`;
    }
    function fit(){
      const bounds=geometry!.boundingSphere!,radius=Math.max(bounds.radius,.6),aspect=Math.max(1,stage.clientWidth)/Math.max(1,stage.clientHeight);
      controls.target.copy(bounds.center);camera.position.copy(bounds.center).add(new THREE.Vector3(0,0,radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))/Math.min(1,aspect)*1.2));
      controls.update();
    }
    function changeShape(){
      const source=prepareSparkforgedRibbonFixture(Number(shape.value));
      for(const [name,array]of [['position',source.positions],['nativeParticleUV',source.uv],['nativeParticleColor',source.colors]] as const){
        const attribute=geometry!.getAttribute(name);(attribute.array as Float32Array|Uint8Array).set(array);attribute.needsUpdate=true;
      }
      const indices=geometry!.getIndex()!;(indices.array as Uint16Array).set(source.indices);indices.needsUpdate=true;
      assertNativeProjectileVisualGeometry(geometry!);geometry!.computeBoundingSphere();fit();draw();
    }
    shape.addEventListener('change',changeShape,{signal:events.signal});
    for(const select of[frame,backdrop])select.addEventListener('change',draw,{signal:events.signal});
    controls.addEventListener('change',draw);changeShape();
    observer=new ResizeObserver(()=>{fit();draw();});observer.observe(stage);
  }catch(error){dispose();throw error;}
}
