/** Conservative playback of recovered Wwise SFX. This is not a Wwise runtime.
 * Selection and explicit supported scalar parameters come from source HIRC;
 * unresolved FX, RTPC, state, attenuation, and filter behavior block playback.
 */
export type NativeSoundHero = 'hou-yi' | 'arthur' | 'angela';
type Field = { value: string; format?: string | null } | null;
interface Property { id: number; name?: string; values: { name: string; value: string }[] }
export interface NativeAudioNode {
  type: string; sourceBank?: string; parent: Field; overrideBus: Field; mediaId: Field; target: Field; actionType: Field;
  children: number[]; properties: Property[]; policy: Record<string, Field>;
  playlist: { child: number; weight: number | null }[]; rtpc: unknown[]; fxIds?: number[];
  pluginId?: Field; pluginParameters?: Record<string, Field>;
  stateGroupCount?: Field; statePropertyCount?: Field;
  fxSlots?: { index: Field; id: Field; rendered: Field; shareSet: Field }[];
  processing?: Record<string, Field>;
}
export interface NativeAudioPlan {
  bankId: number; bankSha256: string;
  events: { name: string; actions: number[] }[];
  nodes: Record<string, NativeAudioNode>;
  externalBusIds?: number[];
  init?: { bankSha256: string };
}
interface Media { mediaId: number; url: string; sampleRate: number; channels: number; samples: number }
interface Manifest { apkVersion: string; resourceVersion?: string; packageSha256: string; media: Media[] }
export interface NativeChoiceState { history: Record<string, number[]> }
export interface NativeSoundSelection {
  leaves: { nodeId: number; mediaId: number; path: number[] }[];
  stopTargets: number[]; nextState: NativeChoiceState; limits: string[];
}
const number = (field: Field | undefined) => field ? Number(field.value) : null;

/** Pure, source-driven step selection. It never treats Stop as Play and never
 * assigns game actions to audio events. A caller commits nextState only when
 * the selected playback has actually been admitted. */
export function selectNativeSound(plan: NativeAudioPlan, name: string,
  state: NativeChoiceState = { history: {} }, random: () => number = Math.random): NativeSoundSelection {
  const result: NativeSoundSelection = { leaves: [], stopTargets: [], nextState: { history: { ...state.history } }, limits: [] };
  const event = plan.events.find((entry) => entry.name === name);
  if (!event) { result.limits.push(`Event absent from source bank: ${name}`); return result; }
  const visit = (id: number, path: number[]) => {
    if (path.includes(id)) { result.limits.push(`Cyclic HIRC playback path at ${id}`); return; }
    const node = plan.nodes[String(id)];
    if (!node) { result.limits.push(`HIRC object ${id} is absent`); return; }
    const ownPath = [...path, id];
    if (node.type === 'CAkSound') {
      const media = number(node.mediaId);
      if (media === null || !Number.isSafeInteger(media)) result.limits.push(`Sound ${id} has no valid media ID`);
      else result.leaves.push({ nodeId: id, mediaId: media, path: ownPath });
      return;
    }
    if (node.type !== 'CAkRanSeqCntr') { result.limits.push(`Unsupported playback object ${id}: ${node.type}`); return; }
    const mode = number(node.policy.eMode), randomMode = number(node.policy.eRandomMode);
    if (number(node.policy.sLoopCount) !== 1 || number(node.policy.sLoopModMin) !== 0 || number(node.policy.sLoopModMax) !== 0) {
      result.limits.push(`Container ${id} has unsupported loop policy`); return;
    }
    if (number(node.policy.bIsContinuous) !== 0 || number(node.policy.eTransitionMode) !== 0) {
      result.limits.push(`Container ${id} has unsupported continuous/transition policy`); return;
    }
    if (mode !== 0 || randomMode !== 0) { result.limits.push(`Container ${id} requires unimplemented sequence/shuffle policy`); return; }
    if (!node.playlist.length) { result.limits.push(`Container ${id} has no source playlist`); return; }
    const key = `${plan.bankSha256}:${id}`;
    const history = result.nextState.history[key] ?? [];
    const avoid = Math.min(Math.max(0, number(node.policy.wAvoidRepeatCount) ?? 0), Math.max(0, node.playlist.length - 1));
    if (avoid > 0 && number(node.policy.bIsGlobal) !== 1) { result.limits.push(`Container ${id} requires unresolved per-object selection state`); return; }
    const eligible = node.playlist.filter((item) => !history.slice(-avoid || history.length).includes(item.child) || avoid === 0);
    const weighted = number(node.policy._bIsUsingWeight) === 1;
    if (number(node.policy._bIsUsingWeight) === null) { result.limits.push(`Container ${id} weight mode is absent`); return; }
    const choices = eligible.map((item) => ({ ...item, weight: weighted ? item.weight : 1 }));
    if (!choices.length || choices.some((item) => item.weight === null || !Number.isFinite(item.weight) || item.weight! < 0)) {
      result.limits.push(`Container ${id} has invalid native weights`); return;
    }
    const total = choices.reduce((sum, item) => sum + item.weight!, 0);
    const draw = random();
    if (!(total > 0) || !Number.isFinite(draw) || draw < 0 || draw >= 1) { result.limits.push(`Container ${id} selection input is invalid`); return; }
    let cursor = draw * total, selected = choices[choices.length - 1];
    for (const choice of choices) { cursor -= choice.weight!; if (cursor < 0) { selected = choice; break; } }
    result.nextState.history[key] = [...history, selected.child].slice(-Math.max(avoid, 1));
    visit(selected.child, ownPath);
  };
  for (const actionId of event.actions) {
    const action = plan.nodes[String(actionId)];
    if (!action) { result.limits.push(`Action ${actionId} is absent`); continue; }
    const target = number(action.target);
    if (target === null || !Number.isSafeInteger(target)) { result.limits.push(`Action ${actionId} has no valid target`); continue; }
    if (action.type === 'CAkActionStop') result.stopTargets.push(target);
    else if (action.type === 'CAkActionPlay') visit(target, [actionId]);
    else result.limits.push(`Action ${actionId} is unsupported: ${action.type}`);
  }
  return result;
}

interface Parameters { gainDb: number; pitchCents: number; route: number[]; limits: string[]; instanceLimits: { nodeId: number; count: number }[] }
/** Only explicitly supported scalar properties are applied. Route-dependent
 * processing is rejected instead of silently flattening native buses. */
export function inspectNativeSoundRoute(plan: NativeAudioPlan, selection: NativeSoundSelection['leaves'][number]): Parameters {
  const result: Parameters = { gainDb: 0, pitchCents: 0, route: [], limits: [], instanceLimits: [] };
  const route = new Set(selection.path);
  let cursor: number | null = selection.nodeId, bus: number | null = null;
  const visited = new Set<number>();
  while (cursor !== null && cursor !== 0) {
    if (visited.has(cursor)) { result.limits.push(`Cyclic actor route at ${cursor}`); break; }
    visited.add(cursor); route.add(cursor);
    const node = plan.nodes[String(cursor)];
    if (!node) { result.limits.push(`Actor route ${cursor} is absent`); break; }
    const override = number(node.overrideBus);
    if (bus === null && override !== null && override !== 0) bus = override;
    cursor = number(node.parent);
  }
  const busVisited = new Set<number>();
  while (bus !== null && bus !== 0) {
    if (busVisited.has(bus)) { result.limits.push(`Cyclic bus route at ${bus}`); break; }
    busVisited.add(bus); route.add(bus);
    const node = plan.nodes[String(bus)];
    if (!node) { result.limits.push(`Output bus ${bus} is absent`); break; }
    bus = number(node.overrideBus);
  }
  for (const id of route) {
    const node = plan.nodes[String(id)]; if (!node) continue;
    if (node.rtpc.length) result.limits.push(`Object ${id} depends on unresolved runtime RTPC values`);
    if ((number(node.stateGroupCount) ?? 0) > 0 || (number(node.statePropertyCount) ?? 0) > 0) result.limits.push(`Object ${id} depends on unresolved native state values`);
    for (const effect of node.fxIds ?? []) {
      if (effect === 0) continue;
      const slot = node.fxSlots?.find((item) => number(item.id) === effect);
      const bypass = number(node.processing?.bitsFXBypass), index = number(slot?.index);
      if (number(node.processing?.bBypassAll) === 1 || (bypass !== null && (bypass & 0x10) !== 0)
        || (slot && index !== null && index >= 0 && index < 4 && bypass !== null && (bypass & (1 << index)) !== 0)
        || number(slot?.rendered) === 1) continue;
      const fx = plan.nodes[String(effect)];
      // The source Wwise Gain plugin is a static full-band dB multiplier.
      // Nonzero LFE gain, dynamic controls, and every other DSP remain blocked.
      const fullband = number(fx?.pluginParameters?.fFullbandGain);
      const lfe = number(fx?.pluginParameters?.fLFEGain);
      if (fx && number(fx.pluginId) === 0x008B0003 && fullband !== null && Number.isFinite(fullband)
        && lfe === 0 && fx.rtpc.length === 0 && number(fx.stateGroupCount) === 0 && number(fx.statePropertyCount) === 0) {
        result.gainDb += fullband;
      } else if (fx?.sourceBank === 'Init' && effect === 1154884426 && number(fx.pluginId) === 0x03E80FA3
        && plan.init?.bankSha256 === '5f5e6ddd2b2aa78f636643a51a3c7659dd9c8e619655ac4e5158aa7000ab9de0'
        && fx.rtpc.length === 0 && number(fx.stateGroupCount) === 0 && number(fx.statePropertyCount) === 0) {
        // Exact .6 AkDelayWG implementation SHA23310c46…: factory/vtable
        // identifies in-place Execute @0x4e24 as ret. The native engine calls
        // this slot (+0x40) with the input buffer @0x1f54b8. No sample writes.
        // Evidence/reproducer: public/reference/native-audio-plugin.json.
        continue;
      } else result.limits.push(`Object ${id} uses unsupported native FX ${effect}`);
    }
    for (const property of node.properties) {
      const label = property.name?.match(/\[([^\]]+)\]/)?.[1] ?? `property ${property.id}`;
      const value = property.values.find((entry) => entry.name === 'pValue');
      if (!value || property.values.length !== 1 || !Number.isFinite(Number(value.value))) {
        result.limits.push(`Object ${id} has unresolved/ranged ${label}`); continue;
      }
      const amount = Number(value.value);
      if (['Volume', 'BusVolume', 'MakeUpGain'].includes(label)) result.gainDb += amount;
      else if (label === 'Pitch') result.pitchCents += amount;
      else if (label.startsWith('HDRBus') && number(node.processing?.bIsHdrBus) === 0) continue;
      else if (!['Priority', 'PriorityDistanceOffset'].includes(label)) result.limits.push(`Object ${id} has unsupported ${label}`);
    }
    const maximum = number(node.policy.u16MaxNumInstance);
    if (maximum !== null && maximum > 0) result.instanceLimits.push({ nodeId: id, count: maximum });
  }
  result.route = [...route]; result.limits = [...new Set(result.limits)];
  return result;
}

export interface NativeSoundOptions {
  context?: AudioContext; contextFactory?: () => AudioContext; masterGain?: number; muted?: boolean;
  fetch?: typeof fetch; random?: () => number; onLimit?: (message: string) => void;
}
export interface NativeSoundResult { played: number; stopped: number; limits: string[] }
interface Voice { source: AudioBufferSourceNode; gain: GainNode; route: number[]; clean: () => void }
export class NativeSoundPlayer {
  private context: AudioContext;
  private ownsContext: boolean;
  private master: GainNode;
  private request: typeof fetch;
  private random: () => number;
  private onLimit?: (message: string) => void;
  private reported = new Set<string>();
  private manifest: Manifest | null = null;
  private plan: NativeAudioPlan | null = null;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private playQueue: Promise<void> = Promise.resolve();
  private targetStopVersions = new Map<number, number>();
  private state: NativeChoiceState = { history: {} };
  private voices = new Set<Voice>();
  private epoch = 0; private loadEpoch = 0;
  private paused = false; private disposed = false; private muted = false; private preference = 1;

  /** Call from a user gesture. Inject context/contextFactory for controlled tests. */
  constructor(options: NativeSoundOptions = {}) {
    this.context = options.context ?? options.contextFactory?.() ?? new AudioContext();
    this.ownsContext = !options.context;
    this.request = options.fetch ?? fetch; this.random = options.random ?? Math.random; this.onLimit = options.onLimit;
    this.master = this.context.createGain(); this.master.connect(this.context.destination);
    this.preference = options.masterGain ?? 1; this.muted = options.muted ?? false;
    this.setMasterGain(this.preference);
  }
  get reference() { return this.manifest ? { apkVersion: this.manifest.apkVersion, resourceVersion: this.manifest.resourceVersion ?? this.manifest.apkVersion } : null; }
  get limits() { return [...this.reported]; }
  private report(messages: string[]) {
    for (const message of messages) if (!this.reported.has(message)) { this.reported.add(message); this.onLimit?.(message); }
  }
  async unlock() { if (!this.disposed) await this.context.resume(); }
  async load(hero: NativeSoundHero) {
    if (this.disposed) return;
    const generation = ++this.loadEpoch; this.stopAll(); this.manifest = null; this.plan = null; this.state = { history: {} };
    // Hero 142's exact ActorInfo resource hash joins SoundBanks Hero_MeiLin_SFX.
    // Retain that native bank alias and its .6 provenance in the exported data.
    const base = hero === 'hou-yi' ? '/assets/native/audio/' : hero === 'arthur'
      ? '/assets/native/audio/arthur/' : '/assets/native/audio/mei-lin/';
    const read = async (name: string) => { const response = await this.request(base + name); if (!response.ok) throw new Error(`Native audio ${name}: ${response.status}`); return response.json(); };
    const [manifest, plan] = await Promise.all([read('manifest.json'), read('wwise-plan.json')]) as [Manifest, NativeAudioPlan];
    if (generation !== this.loadEpoch || this.disposed) return;
    this.manifest = manifest; this.plan = plan;
  }
  private decode(media: Media) {
    const key = `${this.manifest!.packageSha256}:${media.mediaId}`;
    if (!this.buffers.has(key)) this.buffers.set(key, (async () => {
      const response = await this.request(media.url); if (!response.ok) throw new Error(`Native media ${media.mediaId}: ${response.status}`);
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      if (buffer.sampleRate !== media.sampleRate || buffer.numberOfChannels !== media.channels || buffer.length !== media.samples) {
        // AudioContext may resample to its device rate; compare duration and channels.
        if (buffer.numberOfChannels !== media.channels || Math.abs(buffer.duration - media.samples / media.sampleRate) > 2 / media.sampleRate) throw new Error(`Decoded native media ${media.mediaId} extent differs`);
      }
      return buffer;
    })().catch((error) => { this.buffers.delete(key); throw error; }));
    return this.buffers.get(key)!;
  }
  playEvent(name: string): Promise<NativeSoundResult> {
    if (this.disposed || this.paused || !this.plan || !this.manifest) return Promise.resolve({ played: 0, stopped: 0, limits: [] });
    // Stop actions take effect immediately, including while an earlier media
    // decode is pending. Selection/play commands are serialized so avoid-repeat
    // history and native instance limits cannot race asynchronous decoding.
    let stopped = 0;
    const event = this.plan.events.find((entry) => entry.name === name);
    for (const id of event?.actions ?? []) {
      const action = this.plan.nodes[String(id)], target = number(action?.target);
      if (action?.type !== 'CAkActionStop' || target === null) continue;
      this.targetStopVersions.set(target, (this.targetStopVersions.get(target) ?? 0) + 1);
      for (const voice of [...this.voices]) if (voice.route.includes(target)) { voice.source.stop(); voice.clean(); stopped++; }
    }
    const epoch = this.epoch, stops = new Map(this.targetStopVersions);
    const operation = this.playQueue.then(() => this.performPlay(name, epoch, stops, stopped));
    this.playQueue = operation.then(() => undefined, () => undefined);
    return operation;
  }
  private async performPlay(name: string, requestedEpoch: number, stopVersions: Map<number, number>, alreadyStopped: number): Promise<NativeSoundResult> {
    const result: NativeSoundResult = { played: 0, stopped: alreadyStopped, limits: [] };
    if (requestedEpoch !== this.epoch || this.disposed || this.paused || !this.plan || !this.manifest) return result;
    const plan = this.plan, manifest = this.manifest, epoch = this.epoch;
    const selected = selectNativeSound(plan, name, this.state, this.random);
    for (const target of selected.stopTargets) for (const voice of [...this.voices]) if (voice.route.includes(target)) { voice.source.stop(); voice.clean(); result.stopped++; }
    const candidates = selected.leaves.map((leaf) => ({ leaf, parameters: inspectNativeSoundRoute(plan, leaf), media: manifest.media.find((entry) => entry.mediaId === leaf.mediaId) }));
    result.limits.push(...selected.limits);
    for (const candidate of candidates) {
      result.limits.push(...candidate.parameters.limits);
      if (!candidate.media) result.limits.push(`Media ${candidate.leaf.mediaId} is absent from source manifest`);
      else if (candidate.media.channels > 2) result.limits.push(`Media ${candidate.leaf.mediaId} requires unresolved multichannel/LFE routing`);
      for (const maximum of candidate.parameters.instanceLimits) if ([...this.voices].filter((voice) => voice.route.includes(maximum.nodeId)).length >= maximum.count) result.limits.push(`Native instance maximum ${maximum.count} reached for ${maximum.nodeId}; priority/steal behavior unresolved`);
    }
    result.limits = [...new Set(result.limits)]; this.report(result.limits);
    if (result.limits.length) return result;
    let buffers: AudioBuffer[];
    try { buffers = await Promise.all(candidates.map((candidate) => this.decode(candidate.media!))); }
    catch (error) { result.limits.push(`Native media decoding failed: ${String(error)}`); this.report(result.limits); return result; }
    if (epoch !== this.epoch || plan !== this.plan || this.paused || this.disposed) return result;
    if (candidates.some((candidate) => candidate.parameters.route.some((id) => (stopVersions.get(id) ?? 0) !== (this.targetStopVersions.get(id) ?? 0)))) return result;
    if (this.context.state !== 'running') { result.limits.push('AudioContext needs a user-gesture unlock'); this.report(result.limits); return result; }
    candidates.forEach((candidate, index) => {
      const source = this.context.createBufferSource(), gain = this.context.createGain();
      source.buffer = buffers[index]; source.playbackRate.value = Math.pow(2, candidate.parameters.pitchCents / 1200);
      gain.gain.value = Math.pow(10, candidate.parameters.gainDb / 20); source.connect(gain); gain.connect(this.master);
      const voice: Voice = { source, gain, route: candidate.parameters.route, clean: () => { this.voices.delete(voice); source.disconnect(); gain.disconnect(); } };
      source.onended = voice.clean; this.voices.add(voice); source.start(); result.played++;
    });
    this.state = selected.nextState;
    return result;
  }
  stopAll() {
    this.epoch++; this.playQueue = Promise.resolve();
    for (const voice of [...this.voices]) { voice.source.stop(); voice.clean(); }
  }
  async pause() { this.paused = true; this.epoch++; this.playQueue = Promise.resolve(); if (!this.disposed) await this.context.suspend(); }
  async resume() { if (!this.disposed) { await this.context.resume(); this.paused = false; } }
  setMuted(muted: boolean) { this.muted = muted; this.master.gain.value = muted ? 0 : this.preference; }
  /** Browser user preference, separate from recovered node/bus gain. */
  setMasterGain(value: number) { if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Master gain must be between 0 and 1'); this.preference = value; this.master.gain.value = this.muted ? 0 : value; }
  dispose() {
    if (this.disposed) return;
    this.stopAll(); this.disposed = true; this.loadEpoch++; this.master.disconnect(); this.buffers.clear(); this.plan = null; this.manifest = null;
    if (this.ownsContext) void this.context.close();
  }
}
