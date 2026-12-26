import {respawnSeconds} from './respawn.js'
import {advanceTime} from './match-clock.js'
import {destination} from './lu-bu.js'

export const reviveDelay=2
export const sanctuaryReady=(u,t)=>u.defenseItems?.has(1337)&&(u.revives||0)<2&&!(u.reviveReady>t)
export function sanctuaryStatus(u,t){
  const left=2-(u.revives||0)
  if(u.sanctuary)return 'Reviving · '+respawnSeconds(u.deadUntil,t)+'s'
  if(!left)return 'No revives left'
  return (u.reviveReady>t?respawnSeconds(u.reviveReady,t)+'s':'Ready')+' · '+left+'/2'
}

// Lethal damage ends the current life and its pending abilities, but the
// revive does not count as a defeat. Save the point before any later movement.
export function beginSanctuary(u,t){
  if(!sanctuaryReady(u,t))return false
  const point=destination(u.spawn,{x:u.x,y:u.y})
  u.revives=(u.revives||0)+1
  u.reviveReady=advanceTime(t,150)
  u.deadUntil=advanceTime(t,reviveDelay)
  u.sanctuary={...point,hp:Math.round(2000+1000*(u.level-1)/14)}
  u.busy=u.next=u.shield=u.spirit=0
  u.moving=false
  u.action='Idle'
  return true
}

export function finishSanctuary(u,t){
  const {x,y,hp}=u.sanctuary
  u.sanctuary=null
  u.revivedAt={x,y,time:t}
  u.x=x;u.y=y
  u.hp=Math.min(hp,u.max)
  u.defeat=u.route=null
}
