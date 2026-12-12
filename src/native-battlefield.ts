import {createOriel,animateOriel} from './oriel-model';
import {mistPockets,mistRadius,riverRadius,watchGap} from './river-watch';
import * as THREE from 'three';
import {loadNativeJungleEntity,cloneNativeJungleEntity,disposeNativeJungleEntity,NativeJungleAnimator,nativeJungleModelForCfg,type NativeJungleEntity} from './native-jungle';
import type {NativeConfiguredJungleKey} from './native-jungle-configured';
import {NATIVE_JUNGLE_RENDER_INPUTS} from './native-jungle-configured-registry';
import { loadNativeSkinnedEntity } from './native-entity';
import { NATIVE_WAVE_UNITS } from './native-wave-profile';
import { NATIVE_HERO_PROFILE } from './native-hero-profile';
import { nativeCameraOffset } from './native-camera-profile';
import { NATIVE_HERO_FOLLOW_FIELDS, nativeHeroFollowTargetHeight } from './native-camera-follow-profile';
import { NativeOverheadRenderer, resolveNativeNonheroOverhead } from './native-overhead';
import {NativeMonsterOverheadRenderer,resolveNativeMonsterOverhead} from './native-monster-overhead';
import {NATIVE_CURRENT_MONSTER_OVERHEAD_MODE} from './native-monster-overhead-mode-profile';
import { loadNativeHero, cloneNativeHero } from './native-hero';
import { disposeNativeObject, loadNativeMap, loadNativeScene } from './native-assets';
import { loadNativeAnimations, NativeHeroAnimator, type NativeAnimationSource } from './native-animation';
import {browserPresentationAnimatorMoving} from './browser-presentation-motion';
import { Game } from './game';
import { getHero, HEROES } from './heroes';
import { OBJ_GROUND_EXTENT } from './native-layout';
import { nativeBridgeYaw } from './native-ground-metric';
import { nativeEnergyHudState } from './native-energy-hud-policy';
import { applyNativePracticeBody, bindNativeBodyDrawMatrices } from './native-practice-body';
import { NATIVE_HERO_LIGHT_DIRECTION_PROFILE } from './native-hero-light-direction-profile';
import { addNativeHeroOutlineDraws } from './native-hero-outline';
import { createNativePresentationRenderer } from './native-presentation-renderer';
import { NativeProjectileVisualLayer } from './native-projectile-visual-layer';
import { NativeAngelaS3VisualLayer } from './native-angela-s3-visual-layer';
import type {NativeSparkforgedVisualLayer} from './native-sparkforged-visual-layer';
import type { Point } from './types';

type SceneState = ReturnType<Game['sceneState']>;
type InspectedSceneState = ReturnType<Game['renderState']>;
/** Native packaged scene with a provisional bridge to the existing simulation.
 * Exact art is retained. Active camera settings, physics scaling, shaders and
 * animation must be calibrated independently before any parity claim. */
export class NativeBattlefield {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  // Serialized FOV/pitch are corroborated by the stationary tutorial camera.
  // Device adaptations, later overrides and follow trajectories remain separate.
  private camera = new THREE.PerspectiveCamera(30, 1, .3, 1000);
  private terrainBounds = new THREE.Box3();
  private terrainGroup:THREE.Group|null=null;
  private staticPrototypes = new Map<string, THREE.Group>();
  private staticActors = new Map<number, THREE.Group>();
  private entityPrototypes = new Map<string, THREE.Group>();
  private heroPrototypes = new Map<string, THREE.Group>();
  private heroOutlineMaterials = new Map<string, THREE.ShaderMaterial>();
  private animationSources = new Map<string, NativeAnimationSource>();
  private animators = new Map<number, NativeHeroAnimator|NativeJungleAnimator>();
  private junglePrototypes=new Map<string,NativeJungleEntity>();
  private jungleInstances=new Map<number,NativeJungleEntity>();
  private deathTimes = new Map<number, number>();
  private actorPositions = new Map<number, Point>();
  private actorMoving=new Map<number,boolean>();
  private lastSceneTime = 0;
  private nativePitchDegrees = 42;
  // Explicit browser emulation choice: original height0, no device-feature21
  // adaptation, no extra height. Active native battle settings remain unobserved.
  private readonly cameraSettings = { cameraHeight: 0 as const, screenAdaptationEnabled: false, highSettingExtraHeight: 0 };
  private actors = new Map<number, THREE.Group>();
  private raycaster = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private width = 1; private height = 1;
  private closed = false;
  private readonly loadAbort = new AbortController();
  private ready = false;
  private overhead = new NativeOverheadRenderer();
  private monsterOverhead = new NativeMonsterOverheadRenderer();
  private projectileVisuals:NativeProjectileVisualLayer|null=null;
  private beamVisuals:NativeAngelaS3VisualLayer|null=null;
  private sparkforgedVisuals:NativeSparkforgedVisualLayer|null=null;
  private sparkforgedLoadStarted=false;
  private minimapImage = document.createElement('canvas');
  readonly canvas = document.createElement('canvas');

  constructor() {
    this.canvas.className = 'native-battlefield';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.renderer = createNativePresentationRenderer(this.canvas);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor('#142724');
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1.7));
    const light = new THREE.DirectionalLight(0xffffff, 1.5); light.position.set(-15, 30, 15); this.scene.add(light);
  }

  async load(progress: (message: string) => void) {
    const response = await fetch('/reference/native-scene/config.json', {signal:this.loadAbort.signal});
    if (!response.ok) throw new Error(`Native scene configuration: ${response.status}`);
    const nativeConfig = await response.json() as { camera: { serializedVerticalFovDegrees: number; nearClip: number; farClip: number; settings: { rotation: { defualtRotation: { x: number } } } } };
    this.camera.fov = nativeConfig.camera.serializedVerticalFovDegrees;
    this.camera.near = nativeConfig.camera.nearClip; this.camera.far = nativeConfig.camera.farClip;
    this.nativePitchDegrees = nativeConfig.camera.settings.rotation.defualtRotation.x;
    this.camera.updateProjectionMatrix();
    if (this.closed) return;
    const recovered = await loadNativeMap((loaded, total) => progress(`Loading valley ${loaded}/${total}`), 'low', this.loadAbort.signal);
    if (this.closed) { disposeNativeObject(recovered.group); return; }
    this.terrainBounds.copy(recovered.bounds);
    if (Math.abs(this.terrainBounds.min.x - OBJ_GROUND_EXTENT.minX) > .0001 || Math.abs(this.terrainBounds.max.x - OBJ_GROUND_EXTENT.maxX) > .0001 || Math.abs(this.terrainBounds.min.z - OBJ_GROUND_EXTENT.minZ) > .0001 || Math.abs(this.terrainBounds.max.z - OBJ_GROUND_EXTENT.maxZ) > .0001) {
      disposeNativeObject(recovered.group); throw new Error('Native layout source extent changed; regenerate layout before rendering');
    }
    this.scene.add(recovered.group);
    this.terrainGroup=recovered.group;
    // Sky is rendered by a native shader with independent camera behavior.
    // Keep the unresolved enclosure out of the reconstruction for now.
    recovered.group.children.filter((child) => child.name === 'PGD_M_MYHDSkyBox_03').forEach((child) => { child.visible = false; });
    for (const hero of HEROES) {
      progress(`Loading ${hero.name}`);
      const group = await loadNativeHero(hero.id);
      if (this.closed) { disposeNativeObject(group); return; }
      let outlineMaterial: THREE.ShaderMaterial;
      try { ({outlineMaterial} = await applyNativePracticeBody(group, hero.id, NATIVE_HERO_LIGHT_DIRECTION_PROFILE.authoredHigh.mainLightDir)); }
      catch (error) { disposeNativeObject(group); throw error; }
      if (this.closed) { outlineMaterial.dispose(); disposeNativeObject(group); return; }
      this.heroOutlineMaterials.set(hero.id, outlineMaterial);
      this.heroPrototypes.set(hero.id, group);
      const animationSource = await loadNativeAnimations(hero.id,'source-curves');
      if (this.closed) return;
      this.animationSources.set(hero.id, animationSource);
    }
    progress('Loading native overhead UI');
    await Promise.all([this.overhead.load(),this.monsterOverhead.load()]);
    if (this.closed) { this.overhead.dispose();this.monsterOverhead.dispose();return; }
    progress('Loading source fireball material');
    const projectileVisuals=await NativeProjectileVisualLayer.create();
    if(this.closed){projectileVisuals.dispose();return;}
    this.projectileVisuals=projectileVisuals;this.scene.add(projectileVisuals.group);this.canvas.dataset.nativeProjectileVisual='source-lod4-fresh-local-cutout';
    const beamVisuals=await NativeAngelaS3VisualLayer.create(this.renderer);
    if(this.closed){beamVisuals.dispose();return;}
    this.beamVisuals=beamVisuals;this.scene.add(beamVisuals.group);this.canvas.dataset.nativeUltimateVisual='source-lod4-prepared-main';
    const minionIds = [...new Set(Object.values(NATIVE_WAVE_UNITS).map((unit) => unit.templateId))];
    for (const id of minionIds) {
      progress('Loading native lane units');
      const entity = await loadNativeSkinnedEntity(id);
      if (this.closed) { disposeNativeObject(entity.group); return; }
      this.entityPrototypes.set(id, entity.group); this.animationSources.set(id, entity.animations);
    }
    for (const id of ['tower-blue', 'tower-red', 'station-blue', 'station-red']) {
      const entity = await loadNativeScene(`/assets/native/entities/${id}/`, undefined, this.loadAbort.signal);
      if (this.closed) { disposeNativeObject(entity.group); return; }
      this.staticPrototypes.set(id, entity.group);
    }
    const center = this.terrainBounds.getCenter(new THREE.Vector3()), extent = this.terrainBounds.getSize(new THREE.Vector3());
    const overview = new THREE.OrthographicCamera(-extent.x / 2, extent.x / 2, extent.z / 2, -extent.z / 2, .3, 1000);
    overview.up.set(0, 0, 1); overview.position.copy(center).add(new THREE.Vector3(0, 200, 0)); overview.lookAt(center);
    this.renderer.setSize(200, 200, false); this.renderer.render(this.scene, overview);
    this.minimapImage.width = this.minimapImage.height = 200;
    this.minimapImage.getContext('2d')!.drawImage(this.canvas, 0, 0, 200, 200);
    this.resize(this.width, this.height);
    this.ready = true;
  }

  resize(width: number, height: number) {
    this.width = width; this.height = height;
    this.renderer.setSize(width, height, false); this.camera.aspect = width / Math.max(1, height); this.camera.updateProjectionMatrix();
  }
  /** Development inspection only; normal gameplay keeps the terrain visible.
   * This does not implement the native foliage/occlusion fade policy. */
  setTerrainVisibleForInspection(visible:boolean){
    if(typeof visible!=='boolean')throw new RangeError('Explicit inspection visibility required');
    if(this.terrainGroup)this.terrainGroup.visible=visible;
    this.canvas.dataset.terrainInspectionVisible=String(visible);
  }
  private nativePoint(point: Point, state: SceneState, elevation = 0) {
    const size = this.terrainBounds.getSize(new THREE.Vector3());
    return new THREE.Vector3(this.terrainBounds.max.x - point.x / state.world.width * size.x,
      elevation, this.terrainBounds.max.z - point.y / state.world.height * size.z);
  }
  private project(point: Point, state: SceneState, elevation = 0): Point {
    const p = this.nativePoint(point, state, elevation).project(this.camera);
    return { x: (p.x + 1) * this.width / 2, y: (1 - p.y) * this.height / 2 };
  }
  screenToWorld(point: Point, state: SceneState): Point | null {
    if (!this.ready) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(point.x / this.width * 2 - 1, 1 - point.y / this.height * 2), this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.plane, new THREE.Vector3());
    if (!hit) return null;
    const size = this.terrainBounds.getSize(new THREE.Vector3());
    return { x: (this.terrainBounds.max.x - hit.x) / size.x * state.world.width,
      y: (this.terrainBounds.max.z - hit.z) / size.z * state.world.height };
  }
  private ring(ctx: CanvasRenderingContext2D, point: Point, radius: number, state: SceneState, color: string, fill = false) {
    ctx.beginPath();
    for (let part = 0; part <= 64; part++) {
      const angle = part / 64 * Math.PI * 2;
      const p = this.project({ x: point.x + Math.cos(angle) * radius, y: point.y + Math.sin(angle) * radius }, state, .05);
      if (part === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    if (fill) { ctx.globalAlpha = .18; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; }
  }

  private worldRadiusRing(ctx:CanvasRenderingContext2D,point:Point,radiusWorld:number,state:SceneState,color:string,fill=false){
    const center=this.nativePoint(point,state,.05);ctx.beginPath();
    for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,p=new THREE.Vector3(center.x+Math.cos(a)*radiusWorld,center.y,center.z+Math.sin(a)*radiusWorld).project(this.camera);
      const x=(p.x+1)*this.width/2,y=(1-p.y)*this.height/2;if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
    if(fill){const alpha=ctx.globalAlpha;ctx.globalAlpha=alpha*.18;ctx.fillStyle=color;ctx.fill();ctx.globalAlpha=alpha;}
  }
  private writeDiagnostics(state: InspectedSceneState) {
    this.canvas.dataset.nativeNavigationStatus=state.navigation.status??'idle';
    this.canvas.dataset.nativeNavigationContact=String(state.navigation.contacted??false);
    this.canvas.dataset.nativeNavigationResolved=String(state.navigation.resolvedSteps);
    this.canvas.dataset.nativeNavigationEntry=state.navigation.entry??'';
    this.canvas.dataset.nativeNavigationSegmentEntries=String(state.navigation.segmentEntrySteps);
    this.canvas.dataset.nativeNavigationUnsupported=String(state.navigation.unsupportedSteps);
    this.canvas.dataset.nativeNavigationReason=state.navigation.reason??'';
    this.canvas.dataset.nativeArthurMovementPercent=String(state.arthurSelf?.movementPercentBasisPoints??0);
    this.canvas.dataset.nativeArthurIndicator=String(state.arthurSelf?.indicatorPresent??false);
    this.canvas.dataset.nativeArthurMovementMs=String(state.arthurSelf?.movementActionMs??'');
    this.canvas.dataset.nativeArthurPendingSelfRoots=String(state.arthurSelf?.pendingRoots??0);
    this.canvas.dataset.nativeArthurBasicQueries=String(state.arthurBasic.queryWorkers);
    this.canvas.dataset.nativeArthurBasicHits=String(state.arthurBasic.acceptedVictims);
    this.canvas.dataset.nativeArthurBasicHurts=String(state.arthurBasic.appliedPrimaryHurts);
    this.canvas.dataset.nativeArthurBasicUnsupported=String(state.arthurBasic.unsupportedRoots);
    this.canvas.dataset.nativeArthurMarkAdds=String(state.arthurMarks.markAdds);
    this.canvas.dataset.nativeArthurP5Requests=String(state.arthurMarks.p5Requests);
    this.canvas.dataset.nativeArthurMarkDamageRequests=String(state.arthurMarks.appliedMagicalRequests);
    this.canvas.dataset.nativeArthurAuraQueries=String(state.arthurMarks.auraQueries);
    this.canvas.dataset.nativeArthurAuraPercent=String(state.arthurMarks.playerAuraPercent);
    this.canvas.dataset.nativeArthurUnsupportedAuras=String(state.arthurMarks.unsupportedQueries);
    this.canvas.dataset.nativeArthurChargedAdmitted=String(state.arthurCharged.admitted);
    this.canvas.dataset.nativeArthurChargedRejected=String(state.arthurCharged.rejected);
    this.canvas.dataset.nativeArthurChargedBaseRequests=String(state.arthurCharged.appliedBaseRequests);
    this.canvas.dataset.nativeArthurChargedBonusRequests=String(state.arthurCharged.appliedBonusRequests);
    this.canvas.dataset.nativeArthurChargedFallbacks=String(state.arthurCharged.unknownTargetFallbacks);
    this.canvas.dataset.nativeArthurChargedRootMs=String(state.arthurCharged.playerRootMs??'');
    this.canvas.dataset.nativeArthurChargedRootCount=String(state.arthurCharged.pendingRoots);
    this.canvas.dataset.nativeArthurChargedAnimationRequests=String(state.arthurCharged.rootAnimationRequests);
    this.canvas.dataset.nativeArthurChargedQueryWorkers=String(state.arthurCharged.queryWorkers);
    this.canvas.dataset.nativeArthurChargedQueryTargets=String(state.arthurCharged.queryAcceptedTargets);
    this.canvas.dataset.nativeArthurChargedQueryRequests=String(state.arthurCharged.queryRequests);
    this.canvas.dataset.nativeArthurChargedQueryUnsupported=String(state.arthurCharged.unsupportedQueries);
    this.canvas.dataset.nativeArthurDashSteps=String(state.arthurCharged.motionSteps);
    this.canvas.dataset.nativeArthurDashLeaves=String(state.arthurCharged.motionLeaves);
    this.canvas.dataset.nativeArthurDashUnsupported=String(state.arthurCharged.unsupportedMotion);
    this.canvas.dataset.nativeArthurOptimizedSearches=String(state.arthurCharged.optimizedSearches);
    this.canvas.dataset.nativeArthurProjectionSuccesses=String(state.arthurCharged.optimizedProjectionSuccesses);
    this.canvas.dataset.nativeArthurProjectionMisses=String(state.arthurCharged.optimizedProjectionMisses);
    this.canvas.dataset.nativeArthurPlayerDashUnsupported=state.arthurCharged.playerMotionUnsupported??'';
    this.canvas.dataset.nativeArthurDirectPublications=String(state.arthurCharged.directPublications);
    this.canvas.dataset.nativeArthurPassivePrograms=String(state.arthurPassive.deliveredPrograms);
    this.canvas.dataset.nativeArthurPassiveHealRequests=String(state.arthurPassive.healRequests);
    this.canvas.dataset.nativeArthurPassiveAppliedHeals=String(state.arthurPassive.appliedHeals);
    this.canvas.dataset.nativeArthurPassiveAppliedHealth=String(state.arthurPassive.appliedHealth);
    this.canvas.dataset.nativeArthurPassiveDeadRejected=String(state.arthurPassive.deadRejected);
    this.canvas.dataset.nativeArthurPassiveUnsupported=String(state.arthurPassive.unsupported);
    this.canvas.dataset.nativeArthurPassiveBaseContexts=String(state.arthurPassive.player?.activeBaseContexts??0);
    this.canvas.dataset.nativeArthurPassiveBoostContexts=String(state.arthurPassive.player?.activeBoostContexts??0);
    this.canvas.dataset.nativeLogicFrames=String(state.frame.logicFrames);
    this.canvas.dataset.nativeActorFrames=String(state.frame.actorFrames);
    this.canvas.dataset.nativeLogicDeltaMs=String(state.frame.lastDeltaMs);
    this.canvas.dataset.nativePendingActorMs=String(state.frame.pendingActorMs??'');
    this.canvas.dataset.nativeArthurUltimateRoots=String(state.arthurUltimate.pendingRoots);
    this.canvas.dataset.nativeArthurUltimateRootMs=String(state.arthurUltimate.playerRootMs??'');
    this.canvas.dataset.nativeArthurUltimateMotionSteps=String(state.arthurUltimate.motionSteps);
    this.canvas.dataset.nativeArthurUltimateMotionLeaves=String(state.arthurUltimate.motionLeaves);
    this.canvas.dataset.nativeArthurUltimateMotionUnsupported=String(state.arthurUltimate.unsupportedMotion);
    this.canvas.dataset.nativeArthurUltimatePlayerUnsupported=state.arthurUltimate.playerMotionUnsupported??'';
    this.canvas.dataset.nativeArthurUltimateDirectRequests=String(state.arthurUltimate.directRequests);
    this.canvas.dataset.nativeArthurUltimateImpactHurts=String(state.arthurUltimate.appliedImpactHurts);
    this.canvas.dataset.nativeArthurUltimateFieldHurts=String(state.arthurUltimate.appliedFieldHurts);
    this.canvas.dataset.nativeArthurUltimateFields=String(state.arthurUltimate.pendingFields);
    this.canvas.dataset.nativeArthurUltimateFieldBirths=String(state.arthurUltimate.fieldBirths);
    this.canvas.dataset.nativeArthurUltimateFieldQueries=String(state.arthurUltimate.fieldQueries);
    this.canvas.dataset.nativeArthurUltimateFieldUnsupported=String(state.arthurUltimate.unsupportedFields);
    this.canvas.dataset.nativeArthurUltimateKnockups=String(state.arthurUltimate.knockupRequests);
    this.canvas.dataset.nativeArthurUltimateControls=String(state.arthurUltimate.controlEntries);
    this.canvas.dataset.nativeArthurUltimateUnresolvedCd=String(state.arthurUltimate.unresolvedCooldownRequests);
    this.canvas.dataset.nativeArthurUltimateCdStarts=String(state.arthurUltimate.cooldownStarts);
    this.canvas.dataset.nativeArthurUltimateUnresolvedFlight=String(state.arthurUltimate.physicalFlightUnavailable);
    this.canvas.dataset.nativeArthurUltimateFlightInstalls=String(state.arthurUltimate.flightInstalls);
    this.canvas.dataset.nativeArthurUltimateFlightLeaves=String(state.arthurUltimate.flightLeaves);
    this.canvas.dataset.nativeArthurUltimateFlightLandings=String(state.arthurUltimate.flightLandings);
    this.canvas.dataset.nativeArthurUltimateFlightUnsupported=String(state.arthurUltimate.unsupportedFlightSteps);
    this.canvas.dataset.nativeArthurUltimateCounterContributions=String(state.arthurUltimate.physicalStates.reduce((sum,actor)=>sum+actor.controllerCounter240,0));
    this.canvas.dataset.nativeSunArrowCandidateSubset=state.houYiUltimate.candidateSubset;
    this.canvas.dataset.nativeSunArrowOutsideCandidateSubsetIds=JSON.stringify(state.houYiUltimate.outsideCandidateSubsetIds);
    this.canvas.dataset.nativeSunArrowCasts=String(state.houYiUltimate.casts);
    this.canvas.dataset.nativeSunArrowBirths=String(state.houYiUltimate.births);
    this.canvas.dataset.nativeSunArrowHurts=String(state.houYiUltimate.appliedHurts);
    this.canvas.dataset.nativeSunArrowControlEntries=String(state.houYiUltimate.controlEntries);
    this.canvas.dataset.nativeSunArrowSlowEntries=String(state.houYiUltimate.slowEntries);
    this.canvas.dataset.nativeSunArrowRemovals=String(state.houYiUltimate.removals);
    this.canvas.dataset.nativeSunArrowUnsupported=String(state.houYiUltimate.unsupportedChildren+state.houYiUltimate.unsupportedReceivers);
    this.canvas.dataset.nativeHeroRegenRequests=String(state.heroRegeneration.requests);
    this.canvas.dataset.nativeHeroRegenAppliedHealth=String(state.heroRegeneration.appliedHealth);
    this.canvas.dataset.nativeHeroRegenPlayerAccumulatorMs=String(state.heroRegeneration.playerAccumulatorMs);
    this.canvas.dataset.nativeArthurSilenceEntries=String(state.arthurSilence.entries);
    this.canvas.dataset.nativeArthurSilenceLeaves=String(state.arthurSilence.leaves);
    this.canvas.dataset.nativeArthurPlayerSilenced=String(state.arthurSilence.playerSkillsForbidden);
    this.canvas.dataset.nativeSelectedBasicSkill=String(state.combat.selectedBasicSkill);
    this.canvas.dataset.nativeS1Active=String(state.combat.s1Active);
    this.canvas.dataset.nativeS1RemainingMs=String(state.combat.s1RemainingMs);
    this.canvas.dataset.nativeS1Casts=String(state.combat.s1Casts);
    this.canvas.dataset.nativeS1MainChildren=String(state.combat.s1MainChildren);
    this.canvas.dataset.nativeS1ExtraChildren=String(state.combat.s1ExtraChildren);
    this.canvas.dataset.nativeS1ExtraFanouts=String(state.combat.s1ExtraFanouts);
    this.canvas.dataset.nativeS1ExtraEmissions=String(state.combat.s1ExtraEmissions);
    this.canvas.dataset.nativeBasicClip=state.player.basicAnimation?.clipName??'';
    this.canvas.dataset.nativeBasicClipSpeed=String(state.player.basicAnimation?.speed??'');
    this.canvas.dataset.nativeStructureReleased=String(state.structures.releasedChildren);
    this.canvas.dataset.nativeStructureQueuedHurts=String(state.structures.queuedPrimaryHurts);
    this.canvas.dataset.nativeStructureAppliedHurts=String(state.structures.appliedPrimaryHurts);
    this.canvas.dataset.nativeStructurePendingHurts=String(state.structures.pendingHurts);
    this.canvas.dataset.nativeStructureCounterPolicy=state.structures.counterContextPolicy;
  }

  render(ctx: CanvasRenderingContext2D, state: SceneState | InspectedSceneState,presentationDeltaSeconds?:number) {
    if (!this.ready) { ctx.clearRect(0, 0, this.width, this.height); return; }
    const diagnostics = 'frame' in state;
    if (diagnostics) this.writeDiagnostics(state);
    const motionSampleChanged=state.time!==this.lastSceneTime;
    const dt = Math.max(0, Math.min(.1, presentationDeltaSeconds??(state.time - this.lastSceneTime))); this.lastSceneTime = state.time;
    // Ordinary hero lock uses CharInfo.iBulletHeight in SetTargetTransform.
    // This practice selects the base ActorInfo/non-third-person fallback;
    // optional patch/skin overrides and other camera modes remain separate.
    const followHeight = nativeHeroFollowTargetHeight(NATIVE_HERO_FOLLOW_FIELDS[state.player.heroId!].iBulletHeight, false, 0);
    const focus = this.nativePoint(state.camera, state, followHeight);
    // 42° is serialized by Moba_Camera; source Unity forward is +Z.
    // With the OBJ X reflection, Three must look from negative Z. The
    // Native level-family zoom18/addition0 and settings/aspect rate replace the
    // old arbitrary40. The settings above are a browser choice, not a battle capture.
    const pitch = this.nativePitchDegrees * Math.PI / 180;
    const { distance } = nativeCameraOffset({ ...this.cameraSettings, aspectRatio: this.width / Math.max(1, this.height) });
    this.camera.position.copy(focus).add(new THREE.Vector3(0, Math.sin(pitch) * distance, -Math.cos(pitch) * distance)); this.camera.lookAt(focus); this.camera.updateMatrixWorld();
    const liveStructures = new Set<number>();
    for (const unit of state.units) {
      if (!['tower', 'base'].includes(unit.kind) || unit.dead) continue;
      liveStructures.add(unit.id);
      let actor = this.staticActors.get(unit.id);
      if (!actor) {
        // These slot-4 templates now have complete ActorInfo/registry joins.
        // Placement and template identities come from the source ActorConfig profile.
        const key = unit.nativeTemplate ?? `${unit.kind === 'tower' ? 'tower' : 'station'}-${unit.team}`;
        const prototype = this.staticPrototypes.get(key); if (!prototype) continue;
        actor = prototype.clone(true); this.staticActors.set(unit.id, actor); this.scene.add(actor);
      }
      actor.position.copy(this.nativePoint(unit.pos, state, unit.nativeElevation ?? 0));
    }
    for (const [id, actor] of this.staticActors) if (!liveStructures.has(id)) { this.scene.remove(actor); this.staticActors.delete(id); }
    const live = new Set<number>();
    for (const unit of state.units) {
      if (unit.kind !== 'hero' && !(unit.kind === 'minion' && unit.nativeTemplate)&&!(unit.kind==='monster'&&unit.nativeJungleKey)) continue;
      if (unit.dead) {
        if (!this.actors.has(unit.id)) continue;
        const elapsed = (this.deathTimes.get(unit.id) ?? 0) + dt; this.deathTimes.set(unit.id, elapsed);
        const duration = this.animators.get(unit.id)?.clips.get('Dead')?.duration ?? 0;
        if (elapsed >= duration) continue;
      } else this.deathTimes.delete(unit.id);
      live.add(unit.id);
      let actor = this.actors.get(unit.id);
      if (!actor) {
        actor=unit.oriel?createOriel():new THREE.Group();
        if(unit.oriel){ /* The astrolabe owns its model and animation. */ }
        else if(unit.kind==='monster'&&unit.nativeJungleKey){
          const [cfgId,difficulty]=unit.nativeJungleKey.split(':').map(Number),entry=nativeJungleModelForCfg(cfgId,difficulty);
          const prototype=entry?this.junglePrototypes.get(entry.modelId):undefined;if(!prototype)continue;
          const instance=cloneNativeJungleEntity(prototype);
          const render=(NATIVE_JUNGLE_RENDER_INPUTS as Readonly<Record<string,{battleScaleNativeFloat32:number}>>)[unit.nativeJungleKey];
          if(!render){disposeNativeJungleEntity(instance);throw new Error('Exact configured jungle render scale missing');}
          instance.group.scale.setScalar(render.battleScaleNativeFloat32);actor.add(instance.group);
          try{this.animators.set(unit.id,new NativeJungleAnimator(instance,{idleClip:'Idle',movingClip:'Run'}));}
          catch(error){disposeNativeJungleEntity(instance);throw error;}
          this.jungleInstances.set(unit.id,instance);
        }else{
          const key=unit.kind==='hero'?unit.heroId!:unit.nativeTemplate!;
          const prototype=unit.kind==='hero'?this.heroPrototypes.get(key):this.entityPrototypes.get(key);if(!prototype)continue;
          const model=cloneNativeHero(prototype);
          if(unit.kind==='hero'){
            model.scale.setScalar(NATIVE_HERO_PROFILE[unit.heroId!].battleScaleNativeFloat32);
            addNativeHeroOutlineDraws(model,this.heroOutlineMaterials.get(unit.heroId!)!);bindNativeBodyDrawMatrices(model);
          }
          actor.add(model);this.animators.set(unit.id,new NativeHeroAnimator(model,this.animationSources.get(key)!,{deferWorldMatrices:true}));
        }
        this.actors.set(unit.id,actor);this.scene.add(actor);
      }
      const previous = this.actorPositions.get(unit.id);
      const legacyMoving=motionSampleChanged?!!previous&&Math.hypot(previous.x-unit.pos.x,previous.y-unit.pos.y)>.05:this.actorMoving.get(unit.id)??false;
      const moving=browserPresentationAnimatorMoving(unit.presentationMoving,legacyMoving);
      if(unit.presentationMoving===undefined&&motionSampleChanged){this.actorPositions.set(unit.id, { ...unit.pos });this.actorMoving.set(unit.id,legacyMoving);}
      if(unit.oriel)animateOriel(actor,state.time,moving);
      this.animators.get(unit.id)?.update(dt, unit, moving);
      actor.position.copy(this.nativePoint(unit.pos, state, unit.nativeElevation ?? 0));
      // Use the derivative of the same affine bridge as actor.position; its
      // unequal X/Y scales otherwise make diagonal actors face off their path.
      const groundSize = this.terrainBounds.getSize(new THREE.Vector3());
      actor.rotation.y = nativeBridgeYaw(unit.heading, state.world.width, state.world.height, groundSize.x, groundSize.z);
    }
    for(const[id,actor]of this.actors)if(!live.has(id))this.disposeActorVisual(id,actor);
    if(diagnostics){
      this.canvas.dataset.nativeJungleVisuals=JSON.stringify([...this.jungleInstances].map(([id,e])=>({id,modelId:e.modelId,pieces:e.pieces.length,
        materialPolicy:e.materialPolicy,battleScale:e.group.scale.x,unresolvedPropertyClips:(this.animators.get(id)as NativeJungleAnimator).unsupportedPropertyTracks.length})));
      this.canvas.dataset.nativeRenderedActorHeights=JSON.stringify([...this.actors].filter(([id])=>live.has(id)).map(([id,actor])=>({id,y:actor.position.y})));
    }
    this.projectileVisuals?.sync(state.projectiles,this.camera,projectile=>this.nativePoint(projectile.pos,state,projectile.elevation??0),dt);
    if(diagnostics)this.canvas.dataset.nativeProjectileCards=String(this.projectileVisuals?.activeCount??0);
    const isAngela=(source:number)=>state.units.some(unit=>unit.id===source&&unit.heroId==='angela');
    const groundSize=this.terrainBounds.getSize(new THREE.Vector3());
    this.beamVisuals?.sync(state.areas,this.camera,isAngela,area=>({
      origin:this.nativePoint(area.pos,state,state.units.find(unit=>unit.id===area.source)?.nativeElevation??0),
      yaw:nativeBridgeYaw(area.angle??0,state.world.width,state.world.height,groundSize.x,groundSize.z),
    }));
    if(diagnostics)this.canvas.dataset.nativeUltimateMainMeshes=String(this.beamVisuals?.activeCount??0);
    if(!this.sparkforgedLoadStarted&&(state.sparkforgedBeams?.length||state.units.some(unit=>unit.inventory.includes('1135')))){
      this.sparkforgedLoadStarted=true;this.canvas.dataset.nativeSparkforgedVisual='loading';
      void import('./native-sparkforged-visual-layer').then(module=>this.closed?null:module.NativeSparkforgedVisualLayer.create(this.renderer)).then(layer=>{
        if(!layer)return;
        if(this.closed){layer.dispose();return;}
        this.sparkforgedVisuals=layer;this.scene.add(layer.group);this.canvas.dataset.nativeSparkforgedVisual='source-lod4-browser-providers';
      }).catch(error=>{if(!this.closed){this.canvas.dataset.nativeSparkforgedVisual='failed';console.error('Sparkforged source beam assets',error);}});
    }
    this.sparkforgedVisuals?.sync(state.sparkforgedBeams??[],this.camera,id=>{
      const actor=this.actors.get(id)??this.staticActors.get(id);if(actor)return actor;
      // A dead actor may have finished its model clip while its Game life still
      // owns this beam. Retain the current root pose; death is not invisibility.
      const unit=state.units.find(unit=>unit.id===id);if(!unit)return;
      const root=new THREE.Object3D();root.position.copy(this.nativePoint(unit.pos,state,unit.nativeElevation??0));
      root.rotation.y=nativeBridgeYaw(unit.heading,state.world.width,state.world.height,groundSize.x,groundSize.z);return root;
    },dt,this.nativePitchDegrees);
    if(diagnostics){
      this.canvas.dataset.nativeSparkforgedBeams=String(this.sparkforgedVisuals?.activeCount??0);
      this.canvas.dataset.nativeSparkforgedImpacts=String(this.sparkforgedVisuals?.impactCount??0);
    }
    this.renderer.render(this.scene, this.camera);
    ctx.clearRect(0, 0, this.width, this.height);
    const watch=state.watch;
    if(watch) for(const field of watch.fields){
      const radius=field.radius*110.894/state.world.height;
      const color=field.team!==state.player.team?'#ff808e':field.slot===1?'#8dffbf':'#56f7e8';
      ctx.save();
      this.worldRadiusRing(ctx,field.pos,radius,state,color,true);
      this.worldRadiusRing(ctx,field.pos,radius*(1-field.ms%(field.slot===2?2000:650)/(field.slot===2?2000:650)),state,color);
      if(field.slot===2){
        const p=this.project(field.pos,state,1.4);
        ctx.fillStyle='#ffeb93';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.fillText('✦',p.x,p.y);
      }
      ctx.restore();
    }
    if(watch) for(const pos of mistPockets) {
      if(watchGap(pos,state.camera)>400)continue;
      ctx.save();
      this.worldRadiusRing(ctx,pos,mistRadius*110.894/state.world.height,state,'#bf9cff',true);
      const p=this.project(pos,state,.15);
      ctx.fillStyle='#edf1ff';ctx.shadowColor='#382362';ctx.shadowBlur=5;
      ctx.font='bold 12px "Native HOK Text", sans-serif';ctx.textAlign='center';ctx.fillText('Mist',p.x,p.y);
      ctx.restore();
    }
    if(watch && watchGap(watch.site.pos,state.camera)<440) {
      const pos=watch.site.pos,p=this.project(pos,state,1.1);
      const color=watch.contested?'#ffab63':watch.owner==='blue'?'#65eaff':watch.owner==='red'?'#ff8386':'#ffe196';
      ctx.save();
      if(!watch.active && !watch.owner)ctx.setLineDash([5,7]);
      this.worldRadiusRing(ctx,pos,riverRadius*110.894/state.world.height,state,color,true);
      ctx.setLineDash([]);
      this.worldRadiusRing(ctx,pos,5.1,state,color+'99');
      ctx.fillStyle=color;ctx.shadowColor='#051425';ctx.shadowBlur=6;ctx.textAlign='center';
      ctx.font='bold 22px sans-serif';ctx.fillText('✦',p.x,p.y);
      ctx.font='bold 12px "Native HOK Text", sans-serif';ctx.fillText(watch.site.name,p.x,p.y+16);
      ctx.restore();
    }
    for (const area of state.areas) {
      if (area.kind === 'beam') {
        if(this.beamVisuals&&isAngela(area.source))continue;
        if (area.delay > 1e-9) continue;
        const angle = area.angle ?? 0, length = area.length ?? 620;
        const start = this.project(area.pos, state, .6), end = this.project({ x: area.pos.x + Math.cos(angle) * length, y: area.pos.y + Math.sin(angle) * length }, state, .6);
        ctx.strokeStyle = area.color; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
      } else if(area.nativeAfterglow){
        ctx.save();if(area.delay>0)ctx.globalAlpha=.4;
        this.worldRadiusRing(ctx,area.pos,3,state,area.color,true);this.worldRadiusRing(ctx,area.pos,1.5,state,area.color,true);ctx.restore();
      } else if(area.nativeSunArrow)this.worldRadiusRing(ctx,area.pos,3.5,state,area.color,true);
      else if(area.nativeSpin)this.worldRadiusRing(ctx,area.pos,area.nativeSpin.radiusWorld,state,area.color,true);
      else if(area.nativePool)this.worldRadiusRing(ctx,area.pos,area.nativePool.radiusWorld,state,area.color,true);
      else this.ring(ctx, area.pos, area.radius, state, area.color, true);
    }
    if (state.preview) {
      const skill = getHero(state.player.heroId!).skills[state.preview.index];
      if(state.preview.guideRadiusWorld!==undefined)this.worldRadiusRing(ctx,state.player.pos,state.preview.guideRadiusWorld,state,'#9ee8ff88');
      else this.ring(ctx, state.player.pos, skill.range, state, '#9ee8ff88');
      const start = this.project(state.player.pos, state, .1), end = this.project(state.preview.target, state, .1);
      ctx.strokeStyle = '#b6edff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
      for(const radius of state.preview.effectRadiiWorld??[])this.worldRadiusRing(ctx,state.preview.target,radius,state,'#b6edff',true);
    }
    if (state.recall > 0) this.ring(ctx, state.player.pos, 70, state, '#92e6ff');
    // Native ordinary HP geometry uses the default source HUD profile.
    // ActorInfo heights/soldier pixel scales are source-bound; active variants,
    // visibility and optional runtime overrides still need calibration.
    const monsterHudDraws: {id:number;key:string;profile:string;cells:number;draws:number;triangles:number;fill:number}[] | undefined = diagnostics ? [] : undefined;
    const monsterHudFallbacks: {id:number;key:string;reason:string}[] | undefined = diagnostics ? [] : undefined;
    for (const unit of state.units) {
      if (unit.dead) continue;
      const nonheroHud = resolveNativeNonheroOverhead(unit);
      const monsterHud=unit.kind==='monster'&&unit.nativeJungleKey?resolveNativeMonsterOverhead(unit.nativeJungleKey,NATIVE_CURRENT_MONSTER_OVERHEAD_MODE):undefined;
      const jungleHud=unit.nativeJungleKey?(NATIVE_JUNGLE_RENDER_INPUTS as Readonly<Record<string,{hudHeightWorld:number}>>)[unit.nativeJungleKey]:undefined;
      const hudHeight = unit.kind === 'hero' ? NATIVE_HERO_PROFILE[unit.heroId!].heroHudHeightWorld : monsterHud?.hudHeightWorld ?? jungleHud?.hudHeightWorld ?? nonheroHud?.hudHeightWorld ?? 1;
      const p = this.project(unit.pos, state, (unit.nativeElevation ?? 0) + hudHeight);
      if (p.x < -150 || p.x > this.width + 150 || p.y < -150 || p.y > this.height + 150) continue;
      const color = unit.team === 'blue' ? '#57c8f1' : unit.team === 'red' ? '#e65e58' : '#b8a468';
      if ((unit.kind === 'minion' && !unit.nativeTemplate) || (unit.kind === 'monster'&&!this.actors.has(unit.id))) {
        const base = this.project(unit.pos, state, unit.nativeElevation ?? 0); ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(base.x, base.y, unit.kind === 'minion' ? 5 : 10, 0, Math.PI * 2); ctx.fill();
      }
      if (unit.hp < unit.maxHp || unit.kind === 'hero') {
        const profile = unit.kind === 'hero' ? 'heroDefault' : nonheroHud?.renderProfile;
        const camp = unit.player ? 'self' : unit.team === state.player.team ? 'friend' : 'enemy';
        // Explicit ordinary single-energy source profile. Runtime secondary
        // widgets and replacement energy contexts remain separate variants.
        const energy = unit.kind === 'hero' ? nativeEnergyHudState(getHero(unit.heroId!).officialId, unit.mana, unit.maxMana, true) : undefined;
        // Explicit no-extra-pool single-bar practice subset. Native shield,
        // preheal/recovery/block and multibar arbitration remain separate.
        const healthTicks=unit.kind==='hero'&&unit.shield===0&&unit.maxHp>0&&unit.hp>=0&&unit.hp<=unit.maxHp
          ?{maxBarValue:unit.maxHp,fill:unit.hp/unit.maxHp}:undefined;
        let monsterDrawn=false;
        if(monsterHud&&unit.nativeJungleKey){
          try{
            const fill=unit.hp/unit.maxHp,result=this.monsterOverhead.draw(ctx,monsterHud.profile,p,this.height,fill);
            if(result.draws!==result.cells)throw new Error('Native monster HUD images unavailable');
            monsterHudDraws?.push({id:unit.id,key:unit.nativeJungleKey,profile:result.profile,cells:result.cells,draws:result.draws,triangles:result.triangles,fill});monsterDrawn=true;
          }catch(error){monsterHudFallbacks?.push({id:unit.id,key:unit.nativeJungleKey,reason:error instanceof Error?error.message:String(error)});}
        }else if(unit.kind==='monster'&&unit.nativeJungleKey)monsterHudFallbacks?.push({id:unit.id,key:unit.nativeJungleKey,reason:'No admitted source monster HUD profile'});
        if (profile&&!monsterDrawn) this.overhead.draw(ctx, profile, p, this.height, unit.hp / unit.maxHp, camp, nonheroHud?.nativeSizedPixels, unit.kind === 'hero' ? unit.level : undefined, energy,healthTicks);
        else if(!monsterDrawn) {
          // Unrecovered jungle/legacy actors retain the temporary marker HUD.
          ctx.fillStyle = '#11191e'; ctx.fillRect(p.x - 21, p.y - 9, 42, 8);
          ctx.fillStyle = color; ctx.fillRect(p.x - 20, p.y - 8, 40 * Math.max(0, unit.hp / unit.maxHp), 6);
        }
      }
    }
    if(diagnostics){
      this.canvas.dataset.nativeMonsterOverhead=JSON.stringify(monsterHudDraws);
      this.canvas.dataset.nativeMonsterOverheadFallbacks=JSON.stringify(monsterHudFallbacks);
    }
    for (const projectile of state.projectiles) {
      if(projectile.nativeMotion||projectile.nativeStructurePending||projectile.nativeStructure?.objectStopRequested||projectile.nativeBasicPending||projectile.nativeHouYiStrengthenedPending||projectile.nativeHouYiS1Pending||projectile.nativeHouYiExtraPending)continue; // Pending/stopped actor2 has no drawable pose.
      const p = this.project(projectile.pos, state, projectile.elevation??.7); ctx.fillStyle = projectile.color; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
    }
    for (const floater of state.floaters) { const p = this.project(floater.pos, state, 3); ctx.fillStyle = floater.color; ctx.font = 'bold 19px "Native HOK Text", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(floater.text, p.x, p.y); }
  }
  renderMinimap(ctx: CanvasRenderingContext2D, width: number, height: number, state: SceneState) {
    if (!this.ready) return;
    ctx.clearRect(0, 0, width, height); ctx.drawImage(this.minimapImage, 0, 0, width, height);
    ctx.strokeStyle = '#e8f8ff99'; ctx.lineWidth = 1; ctx.beginPath();
    const corners = [{ x: 0, y: 0 }, { x: this.width, y: 0 }, { x: this.width, y: this.height }, { x: 0, y: this.height }];
    corners.forEach((corner, index) => {
      const point = this.screenToWorld(corner, state); if (!point) return;
      const x = point.x / state.world.width * width, y = point.y / state.world.height * height;
      if (!index) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath(); ctx.stroke();
    return this.minimapImage;
  }
  /** Load exact identities requested by an admitted scene/fixture. This does
   * not associate placeholder monsters with source configurations. */
  async loadJungleTemplates(keys:readonly NativeConfiguredJungleKey[],progress:(message:string)=>void=()=>{}){
    for(const key of keys){
      const [cfgId,difficulty]=key.split(':').map(Number),entry=nativeJungleModelForCfg(cfgId,difficulty);
      if(!entry)throw new Error(`Unresolved exact jungle template ${key}`);
      if(this.junglePrototypes.has(entry.modelId))continue;
      progress(`Loading exact jungle model ${key}`);
      const entity=await loadNativeJungleEntity(cfgId,difficulty);
      if(this.closed){disposeNativeJungleEntity(entity);return;}
      this.junglePrototypes.set(entry.modelId,entity);
    }
  }

  private disposeActorVisual(id:number,actor:THREE.Group){
    if(actor.userData.oriel)disposeNativeObject(actor);
    this.scene.remove(actor);this.animators.get(id)?.dispose();this.animators.delete(id);
    const jungle=this.jungleInstances.get(id);
    if(jungle){disposeNativeJungleEntity(jungle);this.jungleInstances.delete(id);}else this.disposeActorSkeletons(actor);
    this.actorPositions.delete(id);this.actorMoving.delete(id);this.deathTimes.delete(id);this.actors.delete(id);
  }

  private disposeActorSkeletons(actor: THREE.Object3D) {
    const skeletons = new Set<THREE.Skeleton>();
    actor.traverse((object) => { if (object instanceof THREE.SkinnedMesh) skeletons.add(object.skeleton); });
    skeletons.forEach(skeleton => skeleton.dispose());
  }
  dispose() {
    if(this.closed)return;
    this.closed = true; this.ready = false;
    this.loadAbort.abort();
    this.animators.forEach((animator) => animator.dispose()); this.animators.clear(); this.actorPositions.clear();this.actorMoving.clear(); this.deathTimes.clear();
    // Clones share prototype buffers/materials; release once through prototypes.
    for(const[id,actor]of this.actors)this.disposeActorVisual(id,actor);
    this.junglePrototypes.forEach(disposeNativeJungleEntity);this.junglePrototypes.clear();
    this.staticActors.forEach((actor) => this.scene.remove(actor)); this.staticActors.clear();
    this.staticPrototypes.forEach(disposeNativeObject); this.staticPrototypes.clear();
    this.entityPrototypes.forEach(disposeNativeObject); this.entityPrototypes.clear();
    this.heroPrototypes.forEach(disposeNativeObject); this.heroPrototypes.clear();
    this.heroOutlineMaterials.forEach(material => material.dispose()); this.heroOutlineMaterials.clear();
    this.projectileVisuals?.dispose();this.projectileVisuals=null;
    this.beamVisuals?.dispose();this.beamVisuals=null;
    this.sparkforgedVisuals?.dispose();this.sparkforgedVisuals=null;
    this.overhead.dispose();this.monsterOverhead.dispose(); disposeNativeObject(this.scene); this.scene.clear();this.terrainGroup=null;this.animationSources.clear(); this.renderer.dispose(); this.canvas.remove();
  }
}
