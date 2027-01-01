import {caiYanActions} from './assets/cai-yan-actions.js'

const {hymn,tune,note,passive}=caiYanActions
export const wardDuration=tune.ward/1000
export const passiveInterval=passive.interval/1000,passiveDuration=passive.speed.duration/1000
export const passivePulses=passiveDuration/passiveInterval
export const hymnRadius=hymn.radius/1000,tuneRadius=tune.radius/1000
export const hymnDuration=hymn.duration/1000,tuneDuration=tune.duration/1000
export const hymnInterval=hymn.interval/1000,tuneInterval=tune.interval/1000
export const noteRelease=note.release/1000,noteRecovery=note.recovery/1000
export const noteSpeed=note.speed/1000,noteDistance=note.distance/1000
export const noteBox={radius:note.width/2000,front:note.front/1000}
export const bounceSpeed=note.bounceSpeed/1000,bounceRadius=note.radius/1000
export const bounceLimit=note.hits,repeatLimit=note.repeatLimit,chainLifetime=note.lifetime/1000
