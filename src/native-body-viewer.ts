import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadNativeHero } from './native-hero';
import { loadNativeAnimations, NativeHeroAnimator } from './native-animation';
import { disposeNativeObject } from './native-assets';
import { createNativeHeroBodyMaterial, nativeHeroBodyMatricesFromThree, NATIVE_HERO_BODY_REFERENCE, type NativeHeroBodyInputs } from './native-hero-body-material';
import { HEROES, type HeroId } from './heroes';
import { NATIVE_BODY_OUTPUT_PROFILE } from './native-body-output-profile';
import { createNativeHeroOutlineMaterial, NATIVE_HERO_OUTLINE_REFERENCE } from './native-hero-outline-material';
import { addNativeHeroOutlineDraws } from './native-hero-outline';
import { createNativeLegacyPosePlayer, hasNativeLegacyPose, loadNativeLegacyPoseClip, type VerifiedNativeLegacyClip } from './native-legacy-pose-player';
import { NATIVE_HERO_LIGHT_DIRECTION_PROFILE } from './native-hero-light-direction-profile';
import { createNativePresentationRenderer } from './native-presentation-renderer';

interface SourceColor { r: number; g: number; b: number; a: number }
interface BodyPolicy {
  heroes: { hero: string; materialName: string; savedProperties: { m_Floats: [string, number][]; m_Colors: [string, SourceColor][] }; textures: { slot: string; scale: {x:number;y:number}; offset: {x:number;y:number} }[] }[];
  lightingSource: { authoredHighHeroGlobals: { _HeroEnvColor: number[]; _HeroEvnIntensity: number; _HeroMainLightColor: number[] } };
}
const matrixUniforms = ['hlslcc_mtx4x4unity_ObjectToWorld', 'hlslcc_mtx4x4unity_MatrixV', 'hlslcc_mtx4x4unity_MatrixVP'] as const;

/** GPU inspection of one explicit native program. Probe light/output choices
 * are visible inputs, never implied active game settings. */
export async function mountNativeBodyViewer(app: HTMLElement, selected: string) {
  app.innerHTML = `<main class="native-inspector native-body-inspector"><header><div><small>APK 12.1.1.6 · CONDITIONAL BODY + GEOOUTLINE PASSES</small><h1>Native body shader</h1></div><a href="/">Return to game</a></header><nav><label>Hero <select aria-label="Body shader hero">${HEROES.map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}</select></label><label>Animation <select aria-label="Body shader animation"><option value="">Saved pose</option></select></label><label>Sampling <select aria-label="Animation sampling"><option value="sampled">30 Hz export playback</option><option value="source">Source curve pose (legacy)</option></select></label><label>Source time <input type="range" aria-label="Native source clip time" min="0" max="1" step="0.001" value="0" disabled><output id="native-source-time">0.000s</output></label><label>Probe light <select aria-label="Probe light direction"><option value="authored">Authored HIGH direction</option><option value="up">Overhead (0,1,0)</option><option value="front">Front (0,0,1)</option></select></label><label>Output probe <select aria-label="Shader output branch"><option value="curve">Native output curve</option><option value="linear">Linear branch</option><option value="half">Half linear branch</option></select></label><label><input type="checkbox" aria-label="Native outline" checked> Native outline</label></nav><section class="native-stage"><canvas aria-label="Native body shader preview"></canvas><p id="native-status" role="status">Loading source program…</p></section><footer id="native-evidence"><b>Exact plain body pass 1 / program 6 · source material properties</b><small>Authored HIGH hero lights, including decoded direction; explicit direction/output probes. Active game globals, quality and keyword selection remain unproved.</small><small>Source weighted rig and encoded texture; reflection bridge retains native local-X height shaping. Reset/Gamma uses source mode −1; the other probes change consumed mode sentinels only. Source curve pose samples an explicit absolute time with ordinary legacy normalization; wrapping and native state arbitration remain separate. GEOOUTLINE uses a shared skeleton and source opaque → Vertex → transparent phase order. Postprocessing and other variants remain separate.</small></footer></main>`;
  const status = app.querySelector<HTMLElement>('#native-status')!, canvas = app.querySelector<HTMLCanvasElement>('canvas')!, stage = canvas.parentElement!;
  const heroSelect = app.querySelector<HTMLSelectElement>('[aria-label="Body shader hero"]')!;
  const clipSelect = app.querySelector<HTMLSelectElement>('[aria-label="Body shader animation"]')!;
  const lightSelect = app.querySelector<HTMLSelectElement>('[aria-label="Probe light direction"]')!;
  const outputSelect = app.querySelector<HTMLSelectElement>('[aria-label="Shader output branch"]')!;
  const outlineToggle = app.querySelector<HTMLInputElement>('[aria-label="Native outline"]')!;
  const samplingSelect=app.querySelector<HTMLSelectElement>('[aria-label="Animation sampling"]')!;
  const sourceTime=app.querySelector<HTMLInputElement>('[aria-label="Native source clip time"]')!;
  const sourceTimeText=app.querySelector<HTMLOutputElement>('#native-source-time')!;
  const renderer = createNativePresentationRenderer(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setClearColor('#102039');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35,1,.01,1000);
  const controls = new OrbitControls(camera,canvas); controls.enableDamping = true;
  let shaderError = false;
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    shaderError = true; status.textContent = 'Source shader GPU compilation failed; see browser diagnostics.';
    console.error('Native body shader',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));
  };
  const [policyText, programCode, outlineCode] = await Promise.all([NATIVE_HERO_BODY_REFERENCE.policyUrl,NATIVE_HERO_BODY_REFERENCE.programUrl,NATIVE_HERO_OUTLINE_REFERENCE.programUrl].map(async url=>{
    const response=await fetch(url); if(!response.ok)throw new Error(`Native body source ${response.status}`); return response.text();
  }));
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(policyText));
  if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==NATIVE_HERO_BODY_REFERENCE.policySha256)throw new Error('Native body policy hash mismatch');
  const policy = JSON.parse(policyText) as BodyPolicy;
  let model: THREE.Group | null = null, animator: NativeHeroAnimator | null = null, generation = 0;
  let materials: THREE.ShaderMaterial[] = [], currentHero:HeroId='arthur';
  let posePlayer:ReturnType<typeof createNativeLegacyPosePlayer>|null=null, sourcePose:VerifiedNativeLegacyClip|null=null, sourceGeneration=0;
  function applySourcePose(){
    if(!posePlayer||!sourcePose)return;
    const time=Number(sourceTime.value),result=posePlayer.sample(sourcePose,time);
    sourceTimeText.value=`${time.toFixed(3)}s`;
    if(!shaderError)status.textContent=`${sourcePose.clip.name} · source curves + ordinary normalization · ${result.poses.length} bindings, ${result.skipped.length} absent-source skips · explicit single-state pose`;
  }
  async function setAnimation(){
    const own=++sourceGeneration;sourcePose=null;sourceTime.disabled=true;animator?.mixer.stopAllAction();
    if(samplingSelect.value!=='source'){
      posePlayer?.restore();if(clipSelect.value)animator?.play(clipSelect.value);
      if(!shaderError)status.textContent='Body 6 + outline 1 · 30 Hz export playback';return;
    }
    if(!posePlayer||!hasNativeLegacyPose(currentHero))return;
    if(!clipSelect.value)clipSelect.value='Idle';
    const source=await loadNativeLegacyPoseClip(currentHero,clipSelect.value);
    if(own!==sourceGeneration)return;
    sourcePose=source;sourceTime.min=String(source.clip.start);sourceTime.max=String(source.clip.stop);sourceTime.value=String(source.clip.start);sourceTime.disabled=false;applySourcePose();
  }
  function lightDirection():[number,number,number] {
    return lightSelect.value==='up'?[0,1,0]:lightSelect.value==='front'?[0,0,1]:[...NATIVE_HERO_LIGHT_DIRECTION_PROFILE.authoredHigh.mainLightDir];
  }
  function outputProbe() {
    const profile=NATIVE_BODY_OUTPUT_PROFILE;
    const mode=outputSelect.value==='curve'?profile.modes.gamma:outputSelect.value==='half'?profile.modes.linearJuNeiHdd:profile.modes.linear;
    const matrix=new THREE.Matrix4().fromArray(profile.reset.colorMatrixColumnMajor);
    const exposure:[number,number,number,number]=[...profile.reset.exposureScale];
    // Program6 reads only these mode sentinels. Other probes keep the reset
    // RGB/matrix inputs and change only consumed .w, not a whole camera profile.
    matrix.elements[15]=mode;exposure[3]=mode;
    return{matrix,exposure};
  }
  function probes() {
    const {matrix,exposure}=outputProbe();
    for(const material of materials) {
      material.uniforms._MainLightDir?.value.fromArray(lightDirection());
      material.uniforms.g_ExposureScale?.value.fromArray(exposure);
      (material.uniforms.hlslcc_mtx4x4g_ColorMatrix.value as Float32Array).set(matrix.elements);
      material.uniformsNeedUpdate=true;
    }
  }
  async function select(hero: HeroId) {
    const own = ++generation; ++sourceGeneration; sourcePose=null;posePlayer=null;currentHero=hero; heroSelect.value=hero; clipSelect.disabled=true; status.textContent=`Loading ${hero} source body…`;
    const row = policy.heroes.find(item=>item.hero===hero); if(!row)throw new Error('Native body material unresolved');
    const group=await loadNativeHero(hero), animations=await loadNativeAnimations(hero);
    if(own!==generation){disposeNativeObject(group);return;}
    const floats=new Map(row.savedProperties.m_Floats), colors=new Map(row.savedProperties.m_Colors), texture=row.textures.find(item=>item.slot==='_MainTex')!;
    const number=(name:string)=>{const v=floats.get(name);if(v===undefined)throw new Error(`Missing source float ${name}`);return v;};
    const color=(name:string):[number,number,number,number]=>{const v=colors.get(name);if(!v)throw new Error(`Missing source color ${name}`);return[v.r,v.g,v.b,v.a];};
    const lighting=policy.lightingSource.authoredHighHeroGlobals, vector3=(v:number[]):[number,number,number]=>[v[0],v[1],v[2]], output=outputProbe();
    const newMaterials:THREE.ShaderMaterial[]=[];
    const meshes:THREE.Mesh[]=[]; group.traverse(object=>{if(object instanceof THREE.Mesh)meshes.push(object);});
    for(const mesh of meshes){
      if(!(mesh.material instanceof THREE.MeshBasicMaterial)||!mesh.material.map)throw new Error('Source body texture unavailable');
      const old=mesh.material;
      const values:NativeHeroBodyInputs={passIndex:1,blobIndex:6,programCode,localSpace:'reflected-x',
        matrices:nativeHeroBodyMatricesFromThree(mesh.matrixWorld,camera.matrixWorldInverse,camera.projectionMatrix,{local:'reflected-x',world:'reflected-x'}),
        globals:{_MainLightDir:lightDirection(),_HeroEnvColor:vector3(lighting._HeroEnvColor),_HeroEvnIntensity:lighting._HeroEvnIntensity,_HeroMainLightColor:vector3(lighting._HeroMainLightColor),g_ExposureScale:output.exposure,g_ColorMatrix:output.matrix},
        material:{_MainTex_ST:[texture.scale.x,texture.scale.y,texture.offset.x,texture.offset.y],_HightOffset:color('_HightOffset'),_FresnelPow:number('_FresnelPow'),_FresnelIntension:number('_FresnelIntension'),_RimColor:color('_RimColor'),_HurtColor:color('_HurtColor'),_TriggerLevelOffset:number('_TriggerLevelOffset'),_ConstCloudShadowColor:vector3(color('_ConstCloudShadowColor')),_MulColor:number('_MulColor'),_PlayerId:number('_PlayerId')},
        mainTexture:old.map!,sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}};
      const material=await createNativeHeroBodyMaterial(values); mesh.material=material; old.map?.dispose();old.dispose();newMaterials.push(material);
      mesh.onBeforeRender=(_r,_s,c)=>{
        const matrices=nativeHeroBodyMatricesFromThree(mesh.matrixWorld,c.matrixWorldInverse,c.projectionMatrix,{local:'reflected-x',world:'reflected-x'});
        [matrices.objectToWorld,matrices.view,matrices.viewProjection].forEach((matrix,index)=>(material.uniforms[matrixUniforms[index]].value as Float32Array).set(matrix.elements));
        material.uniformsNeedUpdate=true;
      };
    }
    const outlineMaterial=await createNativeHeroOutlineMaterial({passIndex:0,blobIndex:1,programCode:outlineCode,localSpace:'reflected-x',
      matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals:{g_ColorMatrix:output.matrix},
      material:{_OutlineColor:color('_OutlineColor'),_OutlineSize:number('_OutlineSize')}});
    addNativeHeroOutlineDraws(group,outlineMaterial).forEach(draw=>{draw.visible=outlineToggle.checked;});newMaterials.push(outlineMaterial);
    if(own!==generation){disposeNativeObject(group);return;}
    animator?.dispose();if(model){scene.remove(model);disposeNativeObject(model);} model=group;scene.add(group);materials=newMaterials;probes();
    posePlayer=hasNativeLegacyPose(hero)?createNativeLegacyPosePlayer(group,hero):null;
    samplingSelect.options[1].disabled=!posePlayer;
    if(!posePlayer)samplingSelect.value='sampled';
    sourceTime.disabled=true;
    animator=new NativeHeroAnimator(group,animations);clipSelect.replaceChildren(new Option('Saved pose',''));
    for(const clip of animations.clips){const option=new Option(clip.name,clip.name);option.disabled=!!clip.property_tracks?.length||!!animator.missingBindings.get(clip.name)?.length;clipSelect.append(option);}clipSelect.disabled=false;
    const box=new THREE.Box3().setFromObject(group),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),radius=Math.max(size.x,size.y,size.z);
    camera.position.copy(center).add(new THREE.Vector3(radius*.15,radius*.35,radius*1.8));camera.near=Math.max(.001,radius/1000);camera.far=radius*100;camera.updateProjectionMatrix();controls.target.copy(center);controls.update();
    const url=new URL(location.href);url.searchParams.set('inspectBody',hero);history.replaceState(null,'',url);
    if(!shaderError)status.textContent=`${row.materialName} · exact body 6 + outline 1 · explicit lighting/output probe`;
    if(samplingSelect.value==='source')await setAnimation();
  }
  heroSelect.addEventListener('change',()=>{void select(heroSelect.value as HeroId).catch(error=>{status.textContent=String(error);console.error(error);});});
  const animationError=(error:unknown)=>{status.textContent=String(error);console.error(error);};
  clipSelect.addEventListener('change',()=>{void setAnimation().catch(animationError);});
  samplingSelect.addEventListener('change',()=>{void setAnimation().catch(animationError);});
  sourceTime.addEventListener('input',()=>{try{applySourcePose();}catch(error){animationError(error);}});
  outlineToggle.addEventListener('change',()=>{model?.traverse(object=>{if(object.userData.nativeOutlineFor)object.visible=outlineToggle.checked;});});
  lightSelect.addEventListener('change',probes);outputSelect.addEventListener('change',probes);
  new ResizeObserver(()=>{renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);camera.updateProjectionMatrix();}).observe(stage);
  let last=performance.now();
  function frame(now:number){const delta=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(samplingSelect.value!=='source')animator?.mixer.update(delta);controls.update();renderer.render(scene,camera);requestAnimationFrame(frame);}requestAnimationFrame(frame);
  await select(HEROES.some(hero=>hero.id===selected)?selected as HeroId:'arthur');
}
