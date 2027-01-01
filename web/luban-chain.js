import {lubanActions} from './assets/luban-actions.js'
import {advanceTime} from './match-clock.js'

export const strafeDuration=rate=>lubanActions.strafe.recovery/1000/rate
const chain=lubanActions.chainWindow/1000
const ready=lubanActions.barrageWindow/1000

// Future last-hit previews can cross the deadline before the next live tick.
export function barrageReady(u,t=-Infinity){
  return (u.barrage||u.hits>=4)&&(!u.barrageUntil||t+1e-8<u.barrageUntil)
}

export function resetBarrage(u){
  u.barrage=false
  u.hits=u.barrageUntil=0
}

export function expireBarrage(u,t){
  if(u.barrageUntil&&t+1e-8>=u.barrageUntil)resetBarrage(u)
}

export function skillBarrage(u,t){
  u.hits=0
  u.barrage=true
  u.barrageUntil=advanceTime(t,ready)
}

// The attack stage is selected at windup. The replacement clock starts
// there too, but only a real release commits the next stage. A canceled
// windup must never grant or extend a charge.
export function releaseLubanShot(u,launch,t){
  const {stage,start}=launch
  u.barrage=false
  u.hits=stage
  u.barrageUntil=advanceTime(start,stage===4?ready:chain)
  expireBarrage(u,t)
}
