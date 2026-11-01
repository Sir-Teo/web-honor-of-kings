import * as THREE from 'three';
import { createNativeLegacyPosePlayer, hasNativeLegacyPose, loadNativeLegacyPoseClip, type NativeLegacyHero, type VerifiedNativeLegacyClip } from './native-legacy-pose-player';
import { nativeLegacyPoseProfile } from './native-legacy-pose-profile';
import {nativeAngelaS1LegacyRequest} from './native-angela-s1-animation';
import {NATIVE_ANGELA_S1_SOURCE_CLIP} from './native-angela-s1-animation-profile';
import {nativeAngelaS1QueuedLegacyEntry} from './native-angela-s1-animation-entry';
import {stepNativeLegacyFadeWeight,type NativeLegacyFadeWeightState} from './native-legacy-crossfade';
import {createNativeAngelaS1QueuedClock,stepNativeAngelaS1QueuedClock,type NativeAngelaS1QueuedClock} from './native-angela-s1-clock';
import type {BrowserBasicAnimation} from './browser-basic-action';

interface SourceTrack { path: string; attribute: 'position' | 'rotation' | 'scale'; width: number; values: number[] }
interface SourceClip {
  name: string; duration: number; times: number[]; tracks: SourceTrack[];
  property_tracks?: { path: string; attribute: string | number; width: number; target_class: number; values: number[] }[];
}
interface AnimationManifest { heroes: Record<string, { clips: { name: string; file?: string; error?: string; duration?:number;track_count?:number;
  source?:{file_key:string;path_id:string;sha256:string} }[] }> }
export interface NativeAnimationSource {
  clips: SourceClip[];
  legacy?: {hero: NativeLegacyHero; clips: ReadonlyMap<string, VerifiedNativeLegacyClip>};
}
function validAnimationEntries(value:unknown,requireNames:boolean){
  if(!Array.isArray(value)||!value.length)return false;
  const names=new Set<string>();let files=0;
  for(const row of value){
    if(!row||typeof row!=='object'||Array.isArray(row))return false;
    if(requireNames||row.name!==undefined){
      if(typeof row.name!=='string'||!row.name||names.has(row.name))return false;
      names.add(row.name);
    }
    if(row.file!==undefined){if(typeof row.file!=='string'||!row.file)return false;files++;}
    else if(typeof row.error!=='string')return false;
    if(row.duration!==undefined&&(!Number.isFinite(row.duration)||row.duration<0))return false;
    if(row.track_count!==undefined&&(!Number.isSafeInteger(row.track_count)||row.track_count<0))return false;
  }
  return files>0;
}
/** Validate consumed sampled data once before caching; retain original arrays,
 * extra source metadata and numeric precision. This helper never runs per frame. */
function sampledClip(value:unknown,url:string,expected:{name?:string;duration?:number;track_count?:number}):SourceClip{
  const clip=value as SourceClip,label='Invalid native animation clip: '+url;
  if(!clip||typeof clip!=='object'||Array.isArray(clip)||typeof clip.name!=='string'||!clip.name||
    !Number.isFinite(clip.duration)||clip.duration<0||!Array.isArray(clip.times)||!Array.isArray(clip.tracks)||
    (expected.name!==undefined&&clip.name!==expected.name)||(expected.duration!==undefined&&clip.duration!==expected.duration)||
    (expected.track_count!==undefined&&clip.tracks.length!==expected.track_count)||
    (clip.tracks.length>0&&clip.times.length===0)||
    !clip.times.every((time,index)=>Number.isFinite(time)&&(index===0||time>=clip.times[index-1])))throw new Error(label);
  for(const track of clip.tracks){
    if(!track||typeof track!=='object'||Array.isArray(track)||typeof track.path!=='string'||
      !['position','rotation','scale'].includes(track.attribute)||track.width!==(track.attribute==='rotation'?4:3)||
      !Array.isArray(track.values)||track.values.length!==clip.times.length*track.width||!track.values.every(Number.isFinite))throw new Error(label);
  }
  return clip;
}
const sources = new Map<string, Promise<NativeAnimationSource>>();
const sourceCurveSets = new Map<string, Promise<NativeAnimationSource>>();
let manifestPromise: Promise<AnimationManifest> | null = null;
async function legacySource(hero:NativeLegacyHero):Promise<NonNullable<NativeAnimationSource['legacy']>>{
  return{hero,clips:new Map(await Promise.all(nativeLegacyPoseProfile.heroes[hero].clips.map(async row=>[row.name,await loadNativeLegacyPoseClip(hero,row.name)] as const)))};
}
/** Gameplay legacy poses come entirely from authenticated source curves. Their
 * empty-track clips retain the existing mixer clocks; inspectors keep complete
 * sampled exports by default. Arthur and lane actors retain sampled playback. */
export function loadNativeAnimations(hero: string,mode:'complete'|'source-curves'='complete'): Promise<NativeAnimationSource> {
  const sourceOnly=mode==='source-curves'&&hasNativeLegacyPose(hero),cache=sourceOnly?sourceCurveSets:sources;
  if (!cache.has(hero)) cache.set(hero, (async () => {
    const base = '/assets/native/heroes/animations/';
    manifestPromise ??= fetch(`${base}manifest.json`).then(async(response) => {
      if (!response.ok) throw new Error(`Native animation manifest: ${response.status}`);
      const data=await response.json() as AnimationManifest;
      if(!data||typeof data!=='object'||!data.heroes||typeof data.heroes!=='object'||Array.isArray(data.heroes))throw new Error('Invalid native animation manifest');
      return data;
    }).catch(error=>{manifestPromise=null;throw error;});
    const manifest = await manifestPromise;
    const entries=Object.hasOwn(manifest.heroes,hero)?manifest.heroes[hero]?.clips:undefined;
    if(!validAnimationEntries(entries,true)){manifestPromise=null;throw new Error(`Invalid native animation manifest clips: ${hero}`);}
    if(sourceOnly&&hasNativeLegacyPose(hero)){
      const legacy=await legacySource(hero);
      const mismatch=(message:string):never=>{manifestPromise=null;throw new Error(message);};
      const names=new Set<string>();
      const clips=entries!.filter(c=>c.file).map(row=>{
        const original=legacy.clips.get(row.name),identity=original?.clip.source;
        if(names.has(row.name)||!original||row.duration!==original.clip.stop-original.clip.start||
          row.source?.file_key!==identity?.fileKey||row.source?.path_id!==identity?.pathId||row.source?.sha256!==identity?.sha256)
          mismatch(`Native legacy clock identity/duration mismatch: ${hero}/${row.name}`);
        names.add(row.name);return{name:row.name,duration:original!.clip.stop-original!.clip.start,times:[],tracks:[]};
      });
      if(names.size!==legacy.clips.size)mismatch(`Incomplete native legacy clock set: ${hero}`);
      return{clips,legacy};
    }
    const clips = await Promise.all(entries!.filter((clip) => clip.file).map(async (clip) => {
      const response = await fetch(base + clip.file!);
      if (!response.ok) throw new Error(`Native animation ${clip.name}: ${response.status}`);
      return sampledClip(await response.json(),base+clip.file,clip);
    }));
    const legacy = hasNativeLegacyPose(hero) ? await legacySource(hero) : undefined;
    return { clips, legacy };
  })().catch(error=>{cache.delete(hero);throw error;}));
  return cache.get(hero)!;
}

const animationSets = new Map<string, Promise<NativeAnimationSource>>();
/** Additional native templates use the same source clip format and their own
 * per-prefab manifest, preserving each component's exact relative root. */
export function loadNativeAnimationSet(manifestUrl: string): Promise<NativeAnimationSource> {
  if (!animationSets.has(manifestUrl)) animationSets.set(manifestUrl, (async () => {
    const response = await fetch(manifestUrl);
    if (!response.ok) throw new Error(`Native animation set: ${response.status}`);
    const manifest = await response.json() as { clips: { file?: string;name?:string;duration?:number;track_count?:number }[] };
    if(!manifest||!validAnimationEntries(manifest.clips,false))throw new Error(`Invalid native animation set manifest: ${manifestUrl}`);
    const base = manifestUrl.slice(0, manifestUrl.lastIndexOf('/') + 1);
    const clips = await Promise.all(manifest.clips.filter((clip) => clip.file).map(async (clip) => {
      const response = await fetch(base + clip.file!);
      if (!response.ok) throw new Error(`Native clip: ${response.status}`);
      return sampledClip(await response.json(),base+clip.file,clip);
    }));
    return { clips };
  })().catch(error=>{animationSets.delete(manifestUrl);throw error;}));
  return animationSets.get(manifestUrl)!;
}

/** Bind paths exactly relative to the native animation component root; absent unweighted/effect bones
 * are reported and omitted, never retargeted to similarly named bones. */
function nativeAnimationPaths(root:THREE.Object3D){
  const nativeRootId = root.userData.nativeAnimationRootPathId as string | undefined;
  const nativeRootFile = root.userData.nativeAnimationRootFileKey as string | undefined;
  const roots: THREE.Object3D[] = [];
  root.traverse((object) => {
    if (nativeRootId && object.userData.nativePathId === nativeRootId && (!nativeRootFile || object.userData.nativeFileKey === nativeRootFile)) roots.push(object);
  });
  if (roots.length !== 1) throw new Error('Native animation component root unresolved');
  const paths=new Map<string,THREE.Object3D[]>();
  function visit(object: THREE.Object3D, path: string) {
    const matches=paths.get(path);if(matches)matches.push(object);else paths.set(path,[object]);
    object.children.forEach((child) => visit(child, path ? `${path}/${child.name}` : child.name));
  }
  visit(roots[0], '');
  return paths;
}
// SourceClip data comes from the cached immutable recovered exports. Actor
// tracks/mixers remain separate; only their read-only sample buffers are shared.
const animationBuffers=new WeakMap<SourceClip,{times:Float32Array;values:Map<SourceTrack,Float32Array>;owners:number}>();
function bindNativeAnimation(paths:ReturnType<typeof nativeAnimationPaths>,source:SourceClip,shareBuffers:boolean){
  let buffers=shareBuffers?animationBuffers.get(source):undefined;
  const tracks: THREE.KeyframeTrack[] = [], missing: string[] = [];
  for (const track of source.tracks) {
    const width = track.attribute === 'rotation' ? 4 : 3;
    if (!['rotation', 'position', 'scale'].includes(track.attribute) || track.width !== width || track.values.length !== source.times.length * width) throw new Error(`Invalid native track ${track.path}:${track.attribute}`);
    const matches = paths.get(track.path)??[];
    if (matches.length > 1) throw new Error(`Ambiguous native animation path ${track.path}`);
    if (!matches.length) { missing.push(track.path); continue; }
    if(shareBuffers&&!buffers){buffers={times:Float32Array.from(source.times),values:new Map(),owners:0};animationBuffers.set(source,buffers);}
    let values=buffers?.values.get(track);
    if(!values){
      values=Float32Array.from(track.values);
      if (track.attribute === 'position') for (let index = 0; index < values.length; index += 3) values[index] *= -1;
      if (track.attribute === 'rotation') for (let index = 0; index < values.length; index += 4) { values[index + 1] *= -1; values[index + 2] *= -1; }
      buffers?.values.set(track,values);
    }
    const times=buffers?.times??source.times;
    const name = `${matches[0].uuid}.${track.attribute === 'rotation' ? 'quaternion' : track.attribute}`;
    tracks.push(track.attribute === 'rotation'
      ? new THREE.QuaternionKeyframeTrack(name, times, values)
      : new THREE.VectorKeyframeTrack(name, times, values));
  }
  return { clip: new THREE.AnimationClip(source.name, source.duration, tracks), missing };
}

/** Standalone compilation owns mutable key arrays for inspectors and callers
 * that trim/scale tracks. Gameplay animator buffers are shared internally. */
export function compileNativeAnimation(root:THREE.Object3D,source:SourceClip){
  return bindNativeAnimation(nativeAnimationPaths(root),source,false);
}

export class NativeHeroAnimator {
  readonly mixer: THREE.AnimationMixer;
  readonly clips = new Map<string, THREE.AnimationClip>();
  readonly missingBindings = new Map<string, string[]>();
  private active: THREE.AnimationAction | null = null;
  private sequence = -1;
  private once = false;
  private readonly actions = new Set<THREE.AnimationAction>();
  private readonly sourcePlayer: ReturnType<typeof createNativeLegacyPosePlayer> | null;
  private readonly sourceClips: ReadonlyMap<string, VerifiedNativeLegacyClip>;
  private readonly legacyHero:NativeLegacyHero|undefined;
  private readonly preparedSources=new Set<SourceClip>();
  private disposed=false;
  private angelaEntry:{idleTime:number;previousClock:number;clipClock:NativeAngelaS1QueuedClock;idle:NativeLegacyFadeWeightState;spell:NativeLegacyFadeWeightState}|null=null;
  constructor(readonly root: THREE.Object3D, source: NativeAnimationSource, options:{deferWorldMatrices?:boolean}={}) {
    this.legacyHero=source.legacy?.hero;
    // The battlefield renders after setting actor placement; its scene traversal
    // owns world matrices. Standalone animators keep immediate inspection poses.
    this.sourcePlayer=source.legacy?createNativeLegacyPosePlayer(root,source.legacy.hero,!options.deferWorldMatrices):null;
    this.sourceClips=source.legacy?.clips??new Map();
    this.mixer = new THREE.AnimationMixer(root);
    const paths=source.clips.length?nativeAnimationPaths(root):null;
    try{for (const clip of source.clips) {
        const compiled = bindNativeAnimation(paths!,clip,true);
        this.clips.set(clip.name, compiled.clip); this.missingBindings.set(clip.name, compiled.missing);
        const original=this.sourceClips.get(clip.name);
        if(original&&original.clip.stop-original.clip.start!==compiled.clip.duration)throw new Error(`Source/clock clip duration differs: ${clip.name}`);
      }
    }catch(error){
      for(const clip of source.clips)if(animationBuffers.get(clip)?.owners===0)animationBuffers.delete(clip);
      throw error;
    }
    for(const clip of source.clips)if(!this.preparedSources.has(clip)){
      const buffers=animationBuffers.get(clip);if(buffers){buffers.owners++;this.preparedSources.add(clip);}
    }
  }
  play(name: string, once = false) {
    return this.startAction(name,once,false);
  }
  private startAction(name:string,once:boolean,preserveSourcePose:boolean){
    const clip = this.clips.get(name); if (!clip) return false;
    const action = this.mixer.clipAction(clip);
    this.actions.add(action);
    if (this.active === action && action.isRunning() && !once && !this.once &&
      !this.angelaEntry && action.getEffectiveTimeScale()===1) return true;
    const restorePrevious=preserveSourcePose?this.sourcePlayer?.capture():undefined;
    this.angelaEntry=null;
    this.active?.stop();
    if(restorePrevious)restorePrevious();else this.sourcePlayer?.restore();
    action.reset(); action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    action.clampWhenFinished = once; action.setEffectiveTimeScale(1); action.play(); this.active = action; this.once = once;
    return true;
  }
  update(dt: number, state: { animationSequence: number; animationName: string; stun: number; channel: number; heroId?:string; basicAnimation?:BrowserBasicAnimation }, moving: boolean) {
    if (state.animationSequence !== this.sequence) {
      this.sequence = state.animationSequence;
      // Practice chooses the source same-layer queued path only from its sole,
      // ordinary original Idle. Native current controller selection is separate.
      const idleEntry=state.heroId==='angela'&&this.legacyHero==='angela'&&state.animationName==='Spell1'&&
        this.active?.getClip().name==='Idle'&&this.active.isRunning()&&this.active.enabled&&
        this.active.blendMode===THREE.NormalAnimationBlendMode&&this.active.getEffectiveWeight()===1&&
        this.active.getEffectiveTimeScale()===1&&this.mixer.stats.actions.inUse===1&&
        this.mixer.stats.actions.total===this.actions.size&&
        ![...this.actions].some(action=>action!==this.active&&action.isScheduled())&&this.sourceClips.has('Idle');
      const idleTime=idleEntry?this.active!.time:0;
      const requestedLoop=state.basicAnimation?.clipName===state.animationName&&state.basicAnimation.loop===true;
      if (state.animationName) this.startAction(state.animationName,!requestedLoop,!!idleEntry);
      else {this.active?.stop();this.active=null;this.once=false;this.angelaEntry=null;}
      const basic=state.basicAnimation;
      if(basic&&state.animationName===basic.clipName&&this.active?.getClip().name===basic.clipName){
        const source=this.sourceClips.get(basic.clipName);
        if(this.active.getClip().duration!==basic.clipLengthSeconds||
          (basic.legacy&&(!source||source.curveSha256!==basic.clipSha256||source.clip.start!==basic.clipStartSeconds||source.clip.stop!==basic.clipEndSeconds||!source.clip.legacy)))throw new Error('Exact ordinary basic clip required for prepared animation speed');
        this.active.setEffectiveTimeScale(basic.speed);
      }
      if(state.heroId==='angela'&&this.legacyHero==='angela'&&state.animationName==='Spell1'&&this.active?.getClip().name==='Spell1'){
        const source=this.sourceClips.get('Spell1'),profile=NATIVE_ANGELA_S1_SOURCE_CLIP;
        if(!source||source.curveSha256!==profile.sha256||source.clip.start!==profile.start||source.clip.stop!==profile.stop)throw new Error('Exact ordinary Angela S1 source clip required for event speed');
        // Browser clock/exit policy remains; source speed and eligible entry
        // use ordinary14200/event1066 with explicitly chosen Unity layer0.
        const request=nativeAngelaS1LegacyRequest({ordinaryLegacyPathAdmitted:true,effectiveSkinKey:14200,resolvedClipLengthSeconds:source.clip.stop-source.clip.start,unchangedEventDurationMs:1066});
        this.active.setEffectiveTimeScale(request.calculatedLegacyPlaySpeed);
        if(idleEntry){
          const entry=nativeAngelaS1QueuedLegacyEntry({ordinaryLegacyControllerTopRequestAdmitted:true,onlyIdlePredecessorAdmitted:true,noDeferredStart:true,
            effectiveSkinKey:14200,resolvedClipLengthSeconds:source.clip.stop-source.clip.start,unchangedEventDurationMs:1066,
            originalSpell1UnityLayer:0,previousIdleUnityLayer:0});
          this.angelaEntry={idleTime,previousClock:this.mixer.time,
            clipClock:createNativeAngelaS1QueuedClock(this.mixer.time,{ordinaryUninterruptedQueuedS1Admitted:true,noClipTimeWritersOrCallbacks:true,
              verifiedSourceCurveSha256:source.curveSha256,currentPlaybackSpeed:this.active.getEffectiveTimeScale()}),
            idle:{enabled:true,weight:1,fading:true,targetWeight:0,velocity:entry.initialIdleWeightVelocity,disableOnStrictOvershoot:true},
            spell:{enabled:true,weight:0,fading:true,targetWeight:1,velocity:entry.initialQueuedWeightVelocity,disableOnStrictOvershoot:false}};
        }
      }
    }
    const heldLoop=state.basicAnimation?.loop===true&&state.animationName===this.active?.getClip().name;
    if ((!this.once&&!heldLoop) || !this.active?.isRunning()) {
      const desired = state.stun > 0 ? 'Stun' : state.channel > 0 && this.clips.has('Spell3_2') ? 'Spell3_2' : moving ? 'Run' : 'Idle';
      this.play(desired);
    }
    this.mixer.update(dt);
    // Browser clock/selection/loop policy stays explicit; the selected Game S1
    // adds only the conditional source speed above, alongside source channels.
    if(this.sourcePlayer&&this.active){
      const source=this.sourceClips.get(this.active.getClip().name);
      if(!source)throw new Error('Selected legacy action lacks authenticated source curves');
      if(this.active.blendMode!==THREE.NormalAnimationBlendMode||!this.active.enabled||this.active.getEffectiveWeight()!==1||
        this.mixer.stats.actions.total!==this.actions.size||this.mixer.stats.actions.inUse!==1||
        [...this.actions].some(action=>action!==this.active&&action.isScheduled()))throw new Error('Native source pose requires one ordinary weight1 browser action');
      if(this.angelaEntry&&source.clip.name==='Spell1'){
        const entry=this.angelaEntry,idle=this.sourceClips.get('Idle')!;
        const delta=this.mixer.time-entry.previousClock;
        entry.idleTime=(entry.idleTime+delta)%(idle.clip.stop-idle.clip.start);
        entry.idle=stepNativeLegacyFadeWeight(entry.idle,entry.previousClock,this.mixer.time);
        entry.spell=stepNativeLegacyFadeWeight(entry.spell,entry.previousClock,this.mixer.time);
        entry.clipClock=stepNativeAngelaS1QueuedClock(entry.clipClock,this.mixer.time,{ordinaryUninterruptedQueuedS1Admitted:true,noClipTimeWritersOrCallbacks:true,
          verifiedSourceCurveSha256:source.curveSha256,currentPlaybackSpeed:this.active.getEffectiveTimeScale()});
        entry.previousClock=this.mixer.time;
        this.sourcePlayer.sampleAngelaIdleSpell1(idle,source,idle.clip.start+entry.idleTime,entry.clipClock.wrappedClipTimeSeconds,
          [{...entry.idle,layer:0,blendMode:0,mixingTransformCount:0,clip:idle.clip.source},
            {...entry.spell,layer:0,blendMode:0,mixingTransformCount:0,clip:source.clip.source}]);
      }else this.sourcePlayer.sample(source,source.clip.start+this.active.time);
    }
  }
  dispose() {
    if(this.disposed)return;this.disposed=true;
    this.mixer.stopAllAction();this.mixer.uncacheRoot(this.root);
    for(const clip of this.preparedSources){const buffers=animationBuffers.get(clip);if(buffers&&--buffers.owners===0)animationBuffers.delete(clip);}
    this.preparedSources.clear();
  }
}
