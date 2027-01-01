import {stationBolt} from './station-bolt.js'
import {springRules} from './assets/spring-rules.js'
import {defenseStats} from './assets/defense-stats.js'
import {route} from './nav.js'
import {targetable} from './targeting.js'
import {fountains,fountainRadius,springInterval} from './assets/terrain/fountain.js'

export function spawnSlot(team,i){
  // Put the player in the forward slot on the original platform.
  return {...fountains[team].slots[[2,0,1,3,4][i]]}
}

export function insideFountain(u,team){
  const f=fountains[team]
  return (u.x-f.x)**2+(u.y-f.y)**2<=fountainRadius**2
}

// Walking starts healing at the spring boundary, often several units
// before reaching the hero's individual spawn slot. Follow the same bends
// as walkTo. A straight-line lower bound skips long route searches.
export function fasterToRecall(u,speed,seconds){
  const budget=speed*seconds
  return springDistance(u,budget)>budget
}

export function springDistance(u,budget=Infinity){
  const f=fountains[u.team]
  if(insideFountain(u,u.team))return 0
  if(Math.hypot(f.x-u.x,f.y-u.y)>fountainRadius+budget)return Infinity
  const path=route(u,u.spawn)
  let from=u,walked=0
  for(let i=path.length-1;i>=0;i--){
    const to=path[i],dx=to.x-from.x,dy=to.y-from.y
    const length=Math.hypot(dx,dy)
    if(!length)continue
    const x=f.x-from.x,y=f.y-from.y
    const along=(x*dx+y*dy)/length,across=(x*dy-y*dx)/length
    if(along>0&&Math.abs(across)<=fountainRadius){
      const entry=along-Math.sqrt(fountainRadius**2-across**2)
      if(entry<=length)return walked+entry
    }
    walked+=length
    if(walked>budget)return Infinity
    from=to
  }
  // No walkable connection back to the spring.
  return Infinity
}

export const springGain=springRules.recovery/100
const speedGain=springRules.speed/10000
// The first pulse happens on entry. Count the extra pulses needed to
// clear the bot's retreat thresholds, including the strict HP comparison.
export function springWait(u){
  const hp=Math.floor((.8-u.hp/u.max)/springGain+1e-8)+1
  const mana=u.maxMana?Math.ceil((.75-u.mana/u.maxMana)/springGain-1e-8):0
  return Math.max(0,hp-1,mana-1)*springInterval
}

function replenish(value,max,gain){
  const next=value+max*gain
  return next>=max-1e-8?max:next
}
// Count the first pulse on entry. Crossing the edge cannot reset the
// cooldown, and a long absence never accumulates missed healing.
export function springRecovery(u,t,dt){
  if(!u.hp||u.springPulseAt>t+1e-8)return
  if(!insideFountain(u,u.team)){
    if(u.springPulseAt)u.springPulseAt=0
    return
  }
  const first=u.springPulseAt>t-dt-1e-8&&u.springPulseAt>0?u.springPulseAt:t
  const count=1+Math.floor((t-first+1e-8)/springInterval)
  u.springPulseAt=first+count*springInterval
  const gain=springGain*count
  u.hp=replenish(u.hp,u.max,gain)
  if(u.maxMana)u.mana=replenish(u.mana,u.maxMana,gain)
}

// Unlike the crystal, the spring is neither targetable nor destructible.
// Each home has one gun. Its shots use normal physical immunity and shields.
export const springSites=fountains.map(({emitter},team)=>({
  ...emitter,kind:'fountain',team,range:defenseStats.spring.radius/1000
}))

export function inSpringRange(p,team){
  const d=springSites[team]
  return (p.x-d.x)**2+(p.y-d.y)**2<=d.range**2
}

export function springGuard(team){
  return {...springSites[team],bonus:{pierce:80},ready:0}
}

export function defendFountain(game,guard){
  if(guard.ready>game.time)return
  const v=game.heroes.find(u=>u.team!==guard.team&&targetable(u,game.time)&&inSpringRange(u,guard.team))
  if(!v)return
  guard.ready=game.time+.65
  game.shots.push(stationBolt({u:guard,v,life:v.life,x:guard.x,y:guard.y,damage:defenseStats.spring.attack},game.time))
  game.cue(v,'tower-attack')
}

// The filter selects one duration on grant. Advancing into another
// stage during the run cannot change the remaining bonus.
export function guardDuration(t){
  const stages=springRules.stages
  for(let i=stages.length-1;i>0;i--)if(t*1000>=stages[i].start)return stages[i].duration/1000
  return stages[0].duration/1000
}
export function guardSpeed(u,t){
  if(!(u.baseGuardUntil>t))return 0
  return speedGain*Math.min(1,(u.baseGuardUntil-t)/guardDuration(u.spawnedAt))
}

// The red speed trigger is slightly offset from the healing trigger.
export function onSpeedPlatform(u,p=u){
  const f=fountains[u.team].speedCenter
  return (p.x-f.x)**2+(p.y-f.y)**2<=fountainRadius**2
}

// The in-base speed increase ends at the speed boundary. Only a normal
// respawn carries speed outside. Do not stack the two fountain effects.
export function fountainSpeed(u,t,inside){
  if(!u.hero||!u.hp)return 0
  return (inside??onSpeedPlatform(u))?speedGain:guardSpeed(u,t)
}

// A walking step can straddle the fountain edge. Return the distance
// traveled at the starting speed, assuming a unit heading.
export function fountainCrossing(u,v,distance,p=u){
  const f=fountains[u.team].speedCenter,x=p.x-f.x,y=p.y-f.y
  const r2=fountainRadius*fountainRadius,d2=x*x+y*y
  if(d2>(fountainRadius+distance)**2)return
  const dx=x+distance*v.x,dy=y+distance*v.y
  const inside=d2<=r2
  if(inside===(dx*dx+dy*dy<=r2))return
  const along=x*v.x+y*v.y
  const half=Math.sqrt(Math.max(0,along*along+r2-d2))
  return Math.max(0,Math.min(distance,(inside?half:-half)-along))
}
