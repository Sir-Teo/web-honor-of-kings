import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadNativeAnimations, NativeHeroAnimator } from './native-animation';
import { loadNativeHero } from './native-hero';
import { loadNativeMap, disposeNativeObject } from './native-assets';

interface NativeMeshRecord {
  id: string;
  name: string;
  mesh: string;
  meshSha256: string;
  vertices: number;
  faces: number;
  sourceFileKey: string;
  sourcePathId: string;
  texture?: string;
  pose: string;
}
interface NativeManifest { apkVersion: string; apkSha256: string; assets: NativeMeshRecord[] }

/** Inspector for validating recovered geometry before it enters the game renderer.
 * Inspection lights/framing are explicitly not the recovered native scene.
 */
export async function mountNativeViewer(app: HTMLElement, selected = 'arthur') {
  const manifest = await fetch('/assets/native/heroes/manifest.json').then((response) => {
    if (!response.ok) throw new Error(`Native asset manifest: ${response.status}`);
    return response.json() as Promise<NativeManifest>;
  });
  app.innerHTML = `<main class="native-inspector"><header><div><small>APK ${manifest.apkVersion} · GEOMETRY VALIDATION</small><h1>Recovered native meshes</h1></div><div class="native-inspection-links"><a href="/?inspectBody=arthur">Native body shader</a><a href="/?inspectNative=hero-105">More native heroes</a><a href="/">Return to game</a></div></header><nav aria-label="Recovered hero mesh">${[{ id: 'map-high', name: 'Valley High', mesh: '', meshSha256: '', vertices: 0, faces: 0, sourceFileKey: '', sourcePathId: '', pose: '' }, { id: 'map', name: 'Valley Low', mesh: '', meshSha256: '', vertices: 0, faces: 0, sourceFileKey: '', sourcePathId: '', pose: '' }, ...manifest.assets].map((asset) => `<button data-native-hero="${asset.id}">${asset.id === 'map-high' ? 'Valley High' : asset.id === 'map' ? 'Valley Low' : asset.id === 'hou-yi' ? 'Hou Yi' : asset.id[0].toUpperCase() + asset.id.slice(1)}</button>`).join('')}<label>Animation <select id="native-animation" aria-label="Native animation"><option value="">Saved pose</option></select></label><label><input id="native-wireframe" type="checkbox"/> Wireframe</label></nav><section class="native-stage"><canvas id="native-canvas" aria-label="Recovered native hero geometry"></canvas><p id="native-status" role="status">Loading source geometry…</p></section><footer id="native-evidence"></footer></main>`;
  const canvas = document.querySelector<HTMLCanvasElement>('#native-canvas')!;
  const stage = canvas.parentElement!;
  const status = document.querySelector<HTMLElement>('#native-status')!;
  const footer = document.querySelector<HTMLElement>('#native-evidence')!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#102039');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .01, 1000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight('#daeaff', '#5d4b38', 2));
  const key = new THREE.DirectionalLight('#fff1d5', 3);
  key.position.set(-3, -4, 6); scene.add(key);
  let animator: NativeHeroAnimator | null = null;
  const animationSelect = document.querySelector<HTMLSelectElement>('#native-animation')!;
  let model: THREE.Group | null = null;
  let generation = 0;
  let wireframe = false;
  const disposeModel = disposeNativeObject;
  async function select(asset: NativeMeshRecord) {
    const ownGeneration = ++generation;
    status.textContent = `Loading ${asset.name}…`;
    animator?.dispose(); animator = null;
    animationSelect.replaceChildren(new Option('Saved pose', '')); animationSelect.disabled = true;
    if (asset.id === 'map' || asset.id === 'map-high') {
      const recovered = await loadNativeMap((loaded, total) => {
        if (ownGeneration === generation) status.textContent = `Loading valley geometry ${loaded}/${total}…`;
      }, asset.id === 'map-high' ? 'high' : 'low');
      if (ownGeneration !== generation) { disposeModel(recovered.group); return; }
      if (model) { scene.remove(model); disposeModel(model); }
      model = recovered.group;
      // The inspection camera orbits outside the sky enclosure. Hide this
      // source object here only; its native sky shader is not reconstructed.
      model.children.filter((child) => child.name === 'PGD_M_MYHDSkyBox_03').forEach((child) => { child.visible = false; });
      scene.add(model); camera.up.set(0, 1, 0);
      const center = recovered.bounds.getCenter(new THREE.Vector3());
      const extent = recovered.bounds.getSize(new THREE.Vector3());
      const radius = Math.max(extent.x, extent.y, extent.z);
      camera.position.copy(center).add(new THREE.Vector3(0, radius * 1.3, radius * .65));
      camera.near = .1; camera.far = radius * 10; camera.updateProjectionMatrix();
      controls.target.copy(center); controls.update();
      status.textContent = `${recovered.manifest.objects.length} native scene objects · source diffuse bindings · inspection camera; sky enclosure hidden`;
      footer.replaceChildren();
      const label = document.createElement('b'); label.textContent = recovered.manifest.variant; footer.append(label);
      for (const limit of recovered.manifest.limits) { const note = document.createElement('small'); note.textContent = limit; footer.append(note); }
      document.querySelectorAll<HTMLElement>('[data-native-hero]').forEach((button) => button.classList.toggle('active', button.dataset.nativeHero === asset.id));
      return;
    }
    camera.up.set(0, 1, 0);
    const group = await loadNativeHero(asset.id);
    const animationSource = await loadNativeAnimations(asset.id).catch((error: unknown) => { disposeModel(group); throw error; });
    if (ownGeneration !== generation) { disposeModel(group); return; }
    if (model) { scene.remove(model); disposeModel(model); }
    group.traverse((object) => {
      if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshBasicMaterial) object.material.wireframe = wireframe;
    });
    model = group; scene.add(group);
    animator = new NativeHeroAnimator(group, animationSource);
    for (const name of animator.clips.keys()) animationSelect.append(new Option(name, name));
    animationSelect.disabled = false;
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    const extent = box.getSize(new THREE.Vector3());
    const radius = Math.max(extent.x, extent.y, extent.z);
    // Frame the exact exported coordinates without baking a guessed import transform.
    camera.position.copy(center).add(new THREE.Vector3(radius * .15, radius * .35, radius * 1.8));
    camera.near = Math.max(.001, radius / 1000); camera.far = radius * 100;
    camera.updateProjectionMatrix(); controls.target.copy(center); controls.update();
    status.textContent = 'Native rig, skin weights, diffuse texture and decoded clips · native shader/controller transitions unverified';
    footer.innerHTML = `<b>${asset.name}</b><span>${asset.vertices.toLocaleString()} exported vertices · ${asset.faces.toLocaleString()} faces</span><span>Source file ${asset.sourceFileKey} · path ID ${asset.sourcePathId}</span><code>OBJ SHA-256 ${asset.meshSha256}</code><small>Inspection camera, lights, and material are not a parity claim. Recovered native hierarchy and skinning are loaded. Decoded clips are available above; native controller transitions, shaders, and camera parity remain unverified.</small>`;
    document.querySelectorAll<HTMLElement>('[data-native-hero]').forEach((button) => button.classList.toggle('active', button.dataset.nativeHero === asset.id));
  }
  document.querySelectorAll<HTMLButtonElement>('[data-native-hero]').forEach((button) => button.addEventListener('click', () => {
    const asset = button.dataset.nativeHero?.startsWith('map') ? { id: button.dataset.nativeHero, name: 'Valley', mesh: '', meshSha256: '', vertices: 0, faces: 0, sourceFileKey: '', sourcePathId: '', pose: '' } : manifest.assets.find((entry) => entry.id === button.dataset.nativeHero)!;
    void select(asset).catch((error: unknown) => { status.textContent = String(error); });
  }));
  animationSelect.addEventListener('change', () => {
    if (!animator) return;
    if (animationSelect.value) animator.play(animationSelect.value);
    else { animator.mixer.stopAllAction(); animator.mixer.update(0); }
  });
  document.querySelector<HTMLInputElement>('#native-wireframe')!.addEventListener('change', (event) => {
    wireframe = (event.target as HTMLInputElement).checked;
    model?.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material instanceof THREE.MeshNormalMaterial || material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial) material.wireframe = wireframe;
      }
    });
  });
  const resize = new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect();
    renderer.setSize(width, height, false); camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix();
  });
  resize.observe(stage);
  let previousFrame = performance.now();
  renderer.setAnimationLoop((now) => { const dt = Math.min(.1, Math.max(0, (now - previousFrame) / 1000)); previousFrame = now; animator?.mixer.update(dt); controls.update(); renderer.render(scene, camera); });
  const initialSelection = selected.startsWith('map') ? { id: selected, name: 'Valley', mesh: '', meshSha256: '', vertices: 0, faces: 0, sourceFileKey: '', sourcePathId: '', pose: '' } : manifest.assets.find((asset) => asset.id === selected) ?? manifest.assets[0];
  window.addEventListener('pagehide', () => {
    generation++; resize.disconnect(); renderer.setAnimationLoop(null);
    animator?.dispose(); controls.dispose(); if (model) disposeModel(model); renderer.dispose();
  }, { once: true });
  await select(initialSelection).catch((error: unknown) => { status.textContent = String(error); });
}
