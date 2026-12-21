import {targetable} from './targeting.js'
import {fountains,fountainRadius,springInterval} from './assets/terrain/fountain.js'

export function spawnSlot(team,i){
  // Put the player in the forward slot, clear of both map boundaries.
  return {...fountains[team].slots[[2,0,1,3,4][i]]}
}

export function insideFountain(u,team){
  const f=fountains[team]
  return (u.x-f.x)**2+(u.y-f.y)**2<=fountainRadius**2
}

// The APK sets the trigger period. Keep the browser's estimated 24% per
// second, with a first pulse on entry. Crossing the edge cannot reset the
// cooldown, and a long absence never accumulates missed healing.
export function springRecovery(u,t,dt){
  if(!u.hp||u.springPulseAt>t+1e-8)return
  if(!insideFountain(u,u.team)){
    u.springPulseAt=0
    return
  }
  const first=u.springPulseAt>t-dt-1e-8&&u.springPulseAt>0?u.springPulseAt:t
  const count=1+Math.floor((t-first+1e-8)/springInterval)
  u.springPulseAt=first+count*springInterval
  const gain=.24*springInterval*count
  u.hp=Math.min(u.max,u.hp+u.max*gain)
  if(u.maxMana)u.mana=Math.min(u.maxMana,u.mana+u.maxMana*gain)
}

// Unlike the crystal, the spring is neither targetable nor destructible.
// Each home has one gun. Its shots use normal physical immunity and shields.
export function springGuard(team){
  return {...fountains[team].emitter,kind:'fountain',team,bonus:{pierce:80},ready:0}
}

export function defendFountain(game,guard){
  if(guard.ready>game.time)return
  const v=game.heroes.find(u=>u.team!==guard.team&&targetable(u,game.time)&&insideFountain(u,guard.team))
  if(!v)return
  guard.ready=game.time+.65
  game.shots.push({u:guard,v,life:v.life,x:guard.x,y:guard.y,damage:10000,speed:37})
  game.cue(v,'tower-attack')
}

export const guardDuration=t=>5.5*(1+Math.min(1,t/1200))
export const guardSpeed=(u,t)=>u.baseGuardUntil>t?.5*(u.baseGuardUntil-t)/guardDuration(u.spawnedAt):0
