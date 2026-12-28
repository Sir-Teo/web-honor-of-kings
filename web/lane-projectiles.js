import {chill} from './zhaojun.js'
import {frozenBonus} from './common.js'
import {adjustedDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {homingWait} from './projectiles.js'
import {tempestStacks,gainTempest} from './item-effects.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {structure} from './melee-area.js'
import {laneFlight} from './waves.js'
import {dist} from './kits.js'

// A Volley copy can benefit from a stack earned by the main target.
// The main arrow is registered first and wins a tied arrival tick.
function bowStacks(g,s,n){
  const t=g.time,a=s.u
  let count=tempestStacks(a,advanceTime(t,n/tickRate))
  if(!s.secondary||!a.weapons?.has(1159))return count
  for(const p of g.shots){
    if(p===s)break
    if(p.u!==a||!p.bow||p.secondary||p.done||p.launch||p.sourceLife!==s.sourceLife)continue
    const v=p.v
    if(!v.hp||v.life!==p.life||structure(v)||v.teleportGuards||g.concealed(v,a.team))continue
    const at=impactTime(t,homingWait(p,t))
    if(at>advanceTime(t,n/tickRate)||v.invulnerable>at||v.immune>at||v.untargetableUntil>t+1/tickRate)continue
    count=gainTempest(tempestStacks(a,at))
  }
  return count
}

// A shot can also finish a bomb carrier next to the chosen soldier.
// Use the same contact tick and arrow strengths in both forecasts.
export function directShot(g,s,record){
  const {u:a,v:m}=s
  // A pending cast can still lose its target.
  if(a.kind!=='tower'&&a.kind!=='base'&&a.kind!=='minion'&&!(a.hero&&s.handX!=null&&!s.launch))return
  let time
  if(a.windup===s){
    const gap=dist(a,m)
    if(!a.hp||a.stun>g.time||a.life!==s.sourceLife||gap>a.range+.5)return
    time=s.release-g.time+laneFlight(s.laneType,gap)/s.speed
  }else time=homingWait(s,g.time)
  const n=Math.max(1,Math.ceil(time*tickRate-1e-8))
  if(s.arrows){
    let tempest=bowStacks(g,s,n)
    for(const [i,arrow] of s.arrows.entries()){
      const secondary=s.secondary||i>0
      record(n,arrow.damage,{secondary,tempest})
      if(!secondary&&a.weapons?.has(1159))tempest=gainTempest(tempest)
    }
  }else{
    record(n,s.damage,{magic:s.ice,secondary:s.secondary})
  }
}

// A shot at another soldier can clear an interceptor or trigger a blast.
// Never return its damage to the HUD a second time.
export function shotSchedule(g,team,bodies,eligible){
  const schedule=new Map()
  for(const [seq,s] of g.shots.entries()){
    const a=s.u,m=s.v
    if(s.thunder||s.done||s.meleeAt!=null||a.team!==team||a.retired||s.life!==m.life||m.kind!=='minion'||
      !bodies.has(m)||m.teleportGuards||g.practice?.guard.has(m)||m.untargetableUntil>g.time+1/tickRate||
      eligible&&!eligible(s))continue
    directShot(g,s,(n,power,options)=>{
      if(!schedule.has(n))schedule.set(n,[])
      schedule.get(n).push({seq,a,m,b:bodies.get(m),power,...options})
    })
  }
  return schedule
}

export function advanceLaneShots(g,schedule,tick,at,clock){
  for(const {a,m,b,power,magic,secondary,tempest,land} of schedule?.get(tick)??[]){
    if(land){land();continue}
    if(!b.hp||b.invulnerable>at||b.untargetableUntil>at||!magic&&b.immune>at)continue
    const factor=a.kind==='tower'?towerHitScale(m):a.kind==='base'?1:defenseMultiplier(a,b,at,magic,secondary)
    const damage=adjustedDamage(g,a,m,power,b.hp,tempest)+frozenBonus(a,b,at)
    b.hp=Math.max(0,b.hp-damage*factor)
    if(magic&&a.hero?.id===152)chill(a,b,at)
    if(!b.hp)clock?.explode(b,'homing')
  }
}
