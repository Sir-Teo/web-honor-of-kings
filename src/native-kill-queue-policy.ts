// Generated selected ordinary native kill queue policy; source instructions and limits in proof.
export const nativeKillQueuePolicy = {
  "proofUrl": "/reference/native-kill-notify/queue-policy.json",
  "proofSha256": "9af1facb573381a8da302644f6de8a20ffa63efa89999834364406b81ae28d4a",
  "busyThreshold": 3.0,
  "selectedRows": [
    {
      "nativeId": 1,
      "priority": 78,
      "durationMs": 2250,
      "busyCoefficient": 0.699999988079071
    },
    {
      "nativeId": 2,
      "priority": 60,
      "durationMs": 2250,
      "busyCoefficient": 0.699999988079071
    }
  ]
} as const;
export interface NativeKillPendingItem<T = unknown> {
  /** Caller-assigned identity for one native adapter equivalent; keep unique across current/pending. */
  adapterKey: string;
  nativeId: 1 | 2;
  durationMs: number;
  isChangeDuration: boolean;
  payload: T;
}
export interface NativeKillPendingInput<T = unknown> {
  adapterKey: string;
  nativeId: 1 | 2;
  payload: T;
}
/** Selected IDs1/2 append. Input is pending adapters only; an active adapter is already outside this list. */
export function enqueueNativeKillPending<T>(pending: readonly NativeKillPendingItem<T>[], input: NativeKillPendingInput<T>) {
  const row = nativeKillQueuePolicy.selectedRows.find(row => row.nativeId === input.nativeId);
  if (!row || pending.some(item => item.nativeId !== 1 && item.nativeId !== 2)) {
    throw new RangeError('Selected queue reducer only supports native IDs1/2.');
  }
  const result: NativeKillPendingItem<T>[] = pending.map(item => ({...item}));
  result.push({...input, durationMs: row.durationMs, isChangeDuration: false});
  const compressedAdapterKeys: string[] = [];
  // Presenter.ChangeNotifyTime runs after insertion and checks pendingCount>3.
  if (result.length > nativeKillQueuePolicy.busyThreshold) {
    for (let index = 1; index < result.length; index++) {
      const item = result[index];
      if (item.isChangeDuration) continue;
      const sourceRow = nativeKillQueuePolicy.selectedRows.find(row => row.nativeId === item.nativeId)!;
      item.durationMs = Math.trunc(Math.fround(Math.fround(item.durationMs) * sourceRow.busyCoefficient));
      item.isChangeDuration = true;
      compressedAdapterKeys.push(item.adapterKey);
    }
  }
  return {pending: result, compressedAdapterKeys};
}
/** Pending[0] becomes current and is removed; queue timing/playback is a separate caller-owned phase. */
export function popNativeKillPending<T>(pending: readonly NativeKillPendingItem<T>[]) {
  return {item: pending[0] ? {...pending[0]} : undefined, pending: pending.slice(1).map(item => ({...item}))};
}
export interface NativeNotifyAdapterSummary {
  adapterKey: string;
  notifyType: number;
  killType: number;
  playerId: number;
}
/** CNotifyMgr's requested insertion position is a matching-type ordinal, not a priority score. */
export function nativeNotifyManagerInsertionIndex(pending: readonly Pick<NativeNotifyAdapterSummary, 'notifyType'>[], incomingNotifyType: number, requestedTypeIndex = -1) {
  if (requestedTypeIndex < 0 || pending.length <= requestedTypeIndex) return pending.length;
  let matches = 0;
  for (let index = 0; index < pending.length; index++) {
    if (pending[index].notifyType === incomingNotifyType) matches++;
    if (matches === requestedTypeIndex + 1) return index;
  }
  return pending.length;
}
/** Exact candidate search only. Presenter eligibility and synchronized replacement remain caller responsibilities. */
export function findNativeKillCombineCandidate(pending: readonly NativeNotifyAdapterSummary[], incomingKillType: number, incomingPlayerId: number, currentAdapterKey: string | null = null) {
  let typeIndex = -1;
  let candidate: {physicalIndex: number; killNotifyTypeIndex: number} | undefined;
  for (let index = 0; index < pending.length; index++) {
    const item = pending[index];
    if (item.notifyType === 0) typeIndex++;
    if (item.playerId !== incomingPlayerId || item.killType === incomingKillType || item.adapterKey === currentAdapterKey || item.killType === 1 || item.killType >= incomingKillType) continue;
    if (incomingKillType >= 5 && item.killType < 5) continue;
    candidate = {physicalIndex: index, killNotifyTypeIndex: typeIndex};
  }
  return candidate;
}
