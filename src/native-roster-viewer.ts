import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { NativeHeroAnimator, type NativeAnimationSource } from './native-animation';
import { disposeNativeObject } from './native-assets';
import { loadNativeRosterModel, type NativeRosterIndex } from './native-roster-model';
import { nativePrefabPreviewBinding, validateNativePrefabPreview } from './native-roster-property-preview';

/** Asset validation before the remaining heroes gain source-backed gameplay. */
export async function mountNativeRosterViewer(app: HTMLElement, selected: string) {
  app.innerHTML = `<main class="native-inspector native-roster-inspector"><header><div><small>PACKAGED DEFAULT MODELS · GEOMETRY VALIDATION</small><h1>Additional native heroes</h1></div><a href="/?inspectNative=arthur">Original heroes and valley</a><a href="/">Return to game</a></header><nav><label>Hero <select id="roster-model" aria-label="Native hero model"></select></label><label>Animation <select id="roster-animation" aria-label="Native hero animation"><option value="">Saved pose</option></select></label><label><input id="roster-wireframe" type="checkbox"> Wireframe</label></nav><section class="native-stage"><canvas id="roster-canvas" aria-label="Recovered native hero model"></canvas><p id="native-status" role="status">Loading source model index…</p></section><footer id="native-evidence"></footer></main>`;
  const status = app.querySelector<HTMLElement>('#native-status')!;
  const response = await fetch('/assets/native/full-roster/index.json');
  if (!response.ok) { status.textContent = `Native model index unavailable: ${response.status}`; return; }
  const index = await response.json() as NativeRosterIndex;
  const modelSelect = app.querySelector<HTMLSelectElement>('#roster-model')!;
  const animationSelect = app.querySelector<HTMLSelectElement>('#roster-animation')!;
  const footer = app.querySelector<HTMLElement>('#native-evidence')!;
  for (const entry of index.models) modelSelect.append(new Option(`${entry.name} · ${entry.nativeHeroId}`, entry.id));
  const canvas = app.querySelector<HTMLCanvasElement>('#roster-canvas')!, stage = canvas.parentElement!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor('#102039'); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, .01, 1000);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = true;
  let model: Awaited<ReturnType<typeof loadNativeRosterModel>> | null = null;
  let modelHash = '';
  let animator: NativeHeroAnimator | null = null, generation = 0, animationGeneration = 0, wireframe = false;
  const note = (text: string, tag = 'small') => { const element = document.createElement(tag); element.textContent = text; footer.append(element); };
  function applyWireframe() {
    model?.root.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material])
        if (material instanceof THREE.MeshBasicMaterial || material instanceof THREE.ShaderMaterial)
          material.wireframe = wireframe || !!material.userData.nativeWireframeOnly;
    });
  }
  function resetAnimation() { animationGeneration++; animator?.dispose(); animator = null; }
  async function selectModel(id: string) {
    const entry = index.models.find(model => model.id === id);
    if (!entry) throw new Error(`Unresolved native model ${id}`);
    const ownGeneration = ++generation;
    resetAnimation(); animationSelect.replaceChildren(new Option('Saved pose', '')); animationSelect.disabled = true;
    modelSelect.value = id; status.textContent = `Loading ${entry.name}…`;
    const loaded = await loadNativeRosterModel(entry.url);
    if (generation !== ownGeneration) { disposeNativeObject(loaded.root); return; }
    if (model) { scene.remove(model.root); disposeNativeObject(model.root); }
    model = loaded; modelHash = entry.sha256; scene.add(loaded.root); applyWireframe();
    const locationUrl = new URL(location.href); locationUrl.searchParams.set('inspectNative', id);
    history.replaceState(null, '', locationUrl);
    loaded.data.clips.forEach((clip, clipIndex) => {
      const prefabOnly = nativePrefabPreviewBinding(loaded.data.id, modelHash, clip);
      const supported = !!clip.url && clip.supportedTransformBinding && (clip.unsupportedPropertyTrackCount === 0 || !!prefabOnly);
      const duplicate = loaded.data.clips.filter(other => other.name === clip.name).length > 1;
      const label = duplicate ? `${clip.name} · ${loaded.data.nodes[clip.animationOwner.rootNode].name}` : clip.name;
      const option = new Option(prefabOnly ? `${label} · prefab-only` : supported ? label : `${label} · requires further bindings`, String(clipIndex));
      option.disabled = !supported; animationSelect.append(option);
    });
    animationSelect.disabled = false;
    const bounds = new THREE.Box3().setFromObject(loaded.root), center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z);
    camera.position.copy(center).add(new THREE.Vector3(radius * .15, radius * .35, radius * 1.8));
    camera.near = Math.max(.001, radius / 1000); camera.far = radius * 100;
    camera.updateProjectionMatrix(); controls.target.copy(center); controls.update();
    const available = loaded.data.clips.filter(clip => clip.url && clip.supportedTransformBinding && (clip.unsupportedPropertyTrackCount === 0 || nativePrefabPreviewBinding(loaded.data.id, modelHash, clip))).length;
    status.textContent = `${loaded.data.nodes.length} shared nodes · ${loaded.data.renderers.length} renderers · ${available}/${loaded.data.clips.length} source clips available`;
    footer.replaceChildren(); note(entry.name, 'b');
    note(`APK ${index.apkVersion} · authored quality slot4 · config IDs ${loaded.data.aliasConfigIds.join(', ')}`, 'span');
    for (const warning of loaded.warnings) note(warning);
    note('Inspection framing and materials; gameplay, native shader passes and controller transitions remain incomplete.');
    const clipNote = document.createElement('small'); clipNote.id = 'roster-clip-note'; footer.append(clipNote);
  }
  async function selectAnimation(value: string) {
    resetAnimation();
    if (!value || !model) {
      if (model) status.textContent = `${model.data.name} · saved source pose`;
      const clipNote = footer.querySelector('#roster-clip-note'); if (clipNote) clipNote.textContent = '';
      return;
    }
    const ownGeneration = generation, ownAnimation = animationGeneration, loaded = model;
    const clip = loaded.data.clips[Number(value)];
    const prefabOnly = clip && nativePrefabPreviewBinding(loaded.data.id, modelHash, clip);
    if (!clip?.url || !clip.supportedTransformBinding || (clip.unsupportedPropertyTrackCount !== 0 && !prefabOnly)) throw new Error('Unsupported native animation binding');
    const response = await fetch(clip.url);
    if (!response.ok) throw new Error(`Native animation ${response.status}`);
    const source = await response.json() as NativeAnimationSource['clips'][number];
    if (generation !== ownGeneration || animationGeneration !== ownAnimation) return;
    if (prefabOnly) validateNativePrefabPreview(loaded.data, clip, source, prefabOnly);
    const owner = loaded.nodes[clip.animationOwner.rootNode], node = loaded.data.nodes[clip.animationOwner.rootNode];
    if (!owner || node.id !== clip.animationOwner.rootTransformId || node.fileKey !== clip.animationOwner.rootTransformFileKey)
      throw new Error('Native animation owner identity mismatch');
    owner.userData.nativeAnimationRootPathId = node.id;
    owner.userData.nativeAnimationRootFileKey = node.fileKey;
    const next = new NativeHeroAnimator(owner, { clips: [prefabOnly ? { ...source, property_tracks: [] } : source] });
    if (next.missingBindings.get(source.name)?.length) { next.dispose(); throw new Error('Native animation has unbound paths'); }
    animator = next; animator.play(source.name);
    status.textContent = `${loaded.data.name} · ${source.name} · exact Animation component root · ${source.duration.toFixed(3)}s${prefabOnly ? ' · prefab-only' : ''}`;
    footer.querySelector<HTMLElement>('#roster-clip-note')!.textContent = prefabOnly ? 'The absent source property target is a proved no-op for this retained prefab. Runtime-created effects remain unverified.' : '';
  }
  modelSelect.addEventListener('change', () => void selectModel(modelSelect.value).catch(error => { status.textContent = String(error); }));
  animationSelect.addEventListener('change', () => void selectAnimation(animationSelect.value).catch(error => { status.textContent = String(error); }));
  app.querySelector<HTMLInputElement>('#roster-wireframe')!.addEventListener('change', event => { wireframe = (event.target as HTMLInputElement).checked; applyWireframe(); });
  const resize = new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect();
    renderer.setSize(width, height, false); camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix();
  });
  resize.observe(stage); let previous = performance.now();
  renderer.setAnimationLoop(now => { const dt = Math.min(.1, Math.max(0, (now - previous) / 1000)); previous = now; animator?.mixer.update(dt); controls.update(); renderer.render(scene, camera); });
  window.addEventListener('pagehide', () => {
    generation++; resetAnimation(); resize.disconnect(); renderer.setAnimationLoop(null);
    controls.dispose(); if (model) disposeNativeObject(model.root); renderer.dispose();
  }, { once: true });
  await selectModel(index.models.some(model => model.id === selected) ? selected : index.models[0].id).catch(error => { status.textContent = String(error); });
}
