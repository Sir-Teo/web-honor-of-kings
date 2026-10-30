import {nativeAngelaS1LegacyRequest} from './native-angela-s1-animation';
import {NATIVE_ANGELA_S1_SOURCE_CLIP} from './native-angela-s1-animation-profile';

export interface NativeAngelaS1QueuedClock {
  lastSampleClockSeconds: number;
  unwrappedClipTimeSeconds: number;
  wrappedClipTimeSeconds: number;
}
export interface NativeAngelaS1ClockAdmission {
  /** Caller admits the conditional queued legacy branch; this is not a runtime controller observation. */
  ordinaryUninterruptedQueuedS1Admitted: boolean;
  noClipTimeWritersOrCallbacks: boolean;
  verifiedSourceCurveSha256: string;
  currentPlaybackSpeed: number;
}
const source = NATIVE_ANGELA_S1_SOURCE_CLIP;
const expectedSpeed = nativeAngelaS1LegacyRequest({ordinaryLegacyPathAdmitted: true, effectiveSkinKey: 14200,
  resolvedClipLengthSeconds: source.stop - source.start, unchangedEventDurationMs: 1066}).calculatedLegacyPlaySpeed;
function validateAdmission(admission: NativeAngelaS1ClockAdmission) {
  if (!admission.ordinaryUninterruptedQueuedS1Admitted || !admission.noClipTimeWritersOrCallbacks ||
    admission.verifiedSourceCurveSha256 !== source.sha256 || !Number.isFinite(admission.currentPlaybackSpeed) ||
    Math.fround(admission.currentPlaybackSpeed) !== expectedSpeed) {
    throw new Error('Requires unchanged authenticated event-free queued Angela S1 and selected ordinary speed');
  }
}
/** Native fresh initialization plus enable records the supplied double entry sample clock, not an implicit first-frame zero delta. */
export function createNativeAngelaS1QueuedClock(entrySampleClockSeconds: number, admission: NativeAngelaS1ClockAdmission): NativeAngelaS1QueuedClock {
  validateAdmission(admission);
  if (!Number.isFinite(entrySampleClockSeconds)) throw new RangeError('Finite entry sample clock required');
  return {lastSampleClockSeconds: entrySampleClockSeconds, unwrappedClipTimeSeconds: 0, wrappedClipTimeSeconds: 0};
}
/** Selected wrap8/no-event clock branch only. Caller supplies time and owns event leave/interruption/lifetime. */
export function stepNativeAngelaS1QueuedClock(clock: NativeAngelaS1QueuedClock, currentSampleClockSeconds: number, admission: NativeAngelaS1ClockAdmission) {
  validateAdmission(admission);
  const stop = Math.fround(source.stop), start = Math.fround(source.start);
  const clamp = (time: number) => time < start ? start : time > stop ? stop : Math.fround(time);
  if (![clock.lastSampleClockSeconds, clock.unwrappedClipTimeSeconds, clock.wrappedClipTimeSeconds, currentSampleClockSeconds].every(Number.isFinite) ||
    currentSampleClockSeconds < clock.lastSampleClockSeconds || clock.unwrappedClipTimeSeconds < 0 ||
    clock.wrappedClipTimeSeconds !== clamp(clock.unwrappedClipTimeSeconds)) {
    throw new RangeError('Coherent source wrap8 clock and monotonic sample times required');
  }
  const nativeDeltaSeconds = Math.fround(currentSampleClockSeconds - clock.lastSampleClockSeconds);
  const nativeIncrementSeconds = Math.fround(Math.fround(admission.currentPlaybackSpeed) * nativeDeltaSeconds);
  if (!Number.isFinite(nativeDeltaSeconds) || !Number.isFinite(nativeIncrementSeconds)) throw new RangeError('Finite native playback increment required');
  const incrementApplied = nativeIncrementSeconds !== 0;
  const unwrapped = incrementApplied ? clock.unwrappedClipTimeSeconds + nativeIncrementSeconds : clock.unwrappedClipTimeSeconds;
  if (!Number.isFinite(unwrapped)) throw new RangeError('Finite unwrapped clip clock required');
  const wrapped = incrementApplied ? clamp(unwrapped) : clock.wrappedClipTimeSeconds;
  return {lastSampleClockSeconds: currentSampleClockSeconds, unwrappedClipTimeSeconds: unwrapped, wrappedClipTimeSeconds: wrapped,
    nativeDeltaSeconds, nativeIncrementSeconds, incrementApplied,
    aboveUpperClamp: unwrapped > stop, atDisplayedUpperEndpoint: wrapped === stop,
    wrapMode: 8, nativeCadenceAdmitted: false, eventLeaveOrIdleRecoveryAdmitted: false} as const;
}
