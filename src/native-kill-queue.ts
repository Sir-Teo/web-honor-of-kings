import type { PickId } from './river-roster';
import { nativeKillQueueStart, nativeKillQueueTick } from './native-kill-banner-policy';
import { enqueueNativeKillPending, popNativeKillPending, type NativeKillPendingItem } from './native-kill-queue-policy';

export interface PracticeHeroKill {
  sequence: number;
  killer: PickId;
  victim: PickId;
  killerAllied: boolean;
  victimAllied: boolean;
}

/** Browser event adapter for ordinary native ID2: source FIFO/pending compression,
 * explicit speed1. Native award selection and game time-scale are unbound.
 * Queue expiry uses the proved native conversion/next-update check, independently
 * of animation time. First-blood eligibility is not inferred from score counts. */
export class PracticeKillQueue {
  private pending: NativeKillPendingItem<PracticeHeroKill>[] = [];
  current: PracticeHeroKill | null = null;
  remainingMs = 0;
  animationSeconds = 0;

  enqueue(events: readonly PracticeHeroKill[]) {
    for (const event of events) this.pending = enqueueNativeKillPending(this.pending,
      { adapterKey: `hero-kill-${event.sequence}`, nativeId: 2, payload: event }).pending;
  }

  update(deltaSeconds: number) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) throw new Error('Invalid notification delta');
    if (!this.current) { this.advance(); return; }
    const tick = nativeKillQueueTick(this.remainingMs, deltaSeconds);
    if (tick.action === 'advance') { this.advance(); return; }
    this.remainingMs = tick.remainingMs;
    this.animationSeconds += deltaSeconds;
  }

  private advance() {
    const next = popNativeKillPending(this.pending); this.pending = next.pending;
    this.current = next.item?.payload ?? null;
    this.remainingMs = next.item ? nativeKillQueueStart(next.item.durationMs) : 0;
    this.animationSeconds = 0;
  }
}
