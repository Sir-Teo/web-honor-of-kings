import {fork} from './unit.js'
import {stationSpeed} from './station-bolt.js'
import {attackBoundary} from './attack-limits.js'
import {burnTick} from './crimson.js'
import {defenseStats,defenseGrowth,towerShare} from './assets/defense-stats.js'
import {battlefieldActions} from './assets/battlefield-actions.js'
import {adjustedDamage,attackParts,basicBlocked,minionSpellDamage} from './strikes.js'
import {defenseTarget,targetable} from './targeting.js'
import {motionBlocksSkill} from './skill-buffer.js'
import {basicDeadline,basicReady,spinBlocked,unitAttackInterval} from './attack-speed.js'
import {matchSecond,impactTime,advanceTime,tickRate} from './match-clock.js'
import {marchPreview,followShot} from './march-preview.js'
import {maxMarchSpeed} from './waves.js'
import {flightSpeed,onPath,pathBonus} from './shadow.js'
import {shotDamage,releasedWeapon,hasLaneItems,queuedItem,releasedItems} from './lane-projectiles.js'
import {defenseMultiplier} from './mitigation.js'
import {frozenBonus} from './common.js'
import {laneContacts} from './lane-impact.js'
import {tapPosition} from './attack-reach.js'
import {homingWait} from './projectiles.js'
import {boltSlowContact,boltHits,visibleBolt,volleySpeed,homingMotion,homingArrival,retimeVolley} from './homing-arrival.js'
import {speedToward} from './movement.js'
import {firstRespawn} from './ace.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {covered,provokesDefense,stormLock} from './tower-risk.js'
export {covered}

export const repairRate=defenseStats.crystal.repair
export function engageCrystal(c,t){c.repairAt=t+defenseStats.crystal.delay/1000}
export function repairing(c,t){
  return c.kind==='base'&&c.hp>0&&c.hp<c.max&&t>=(c.repairAt??0)
}
export function repairCrystal(c,t,dt){
  if(repairing(c,t))c.hp=Math.min(c.max,c.hp+repairRate*Math.min(dt,t-(c.repairAt??0)))
}
export const unsupportedDamage=.45
export const plateWindow=defenseStats.outer.protection/1000
// The browser counts outward from the crystal, the map counts inward.
const tiers=[defenseStats.crystal,defenseStats.high,defenseStats.inner,defenseStats.outer]
export const towerHealth=tier=>tiers[tier].hp

export function placeDefense(g,team,site,tier=0){
  const row=tiers[tier]
  const d=g.add(team,tier?'tower':'base',site,row.hp,row.attack,row.radius/1000)
  d.baseDefense={armor:row.armor,resist:row.resist}
  return d
}

// The first half-minute row is the opening rate. Use the row at
// release, even if the bolt crosses another boundary before impact.
export function towerAttack(tier=3,time=0){
  const row=tiers[tier],rates=defenseGrowth[row.growth]
  const step=Math.max(0,Math.min(rates.length-1,Math.floor(matchSecond(time)/30)-1))
  return Math.floor(row.attack*rates[step]/10000)
}
export const defenseAttack=(d,t)=>d.kind==='tower'?towerAttack(d.tier,t):d.kind==='base'?towerAttack(0,t):d.atk

// Interpret the second income block as a shared pool for living allies
// within its radius. The first block pays the whole team even on a wipe.
export function towerRewards(g,d){
  const row=tiers[d.tier]
  const team=g.heroes.filter(h=>h.team!==d.team)
  const nearby=team.filter(h=>h.hp>0&&dist(h,d)<=towerShare.radius/1000)
  return team.map(hero=>{
    const n=nearby.includes(hero)?nearby.length:0
    const gold=row.gold+(n?Math.floor(row.gold*towerShare.gold/(10000*n)):0)
    const xp=row.xp+(n?Math.round(row.xp*towerShare.xp/(10000*n)):0)
    return {hero,gold,xp}
  })
}

export function protectionRate(time,count){
  if(count<1)return 0
  if(matchSecond(time)>=600)return .05
  return matchSecond(time)<plateWindow ? .25+.0375*(count-1) : .10+.015*(count-1)
}
export const protectionPercent=rate=>Math.round(rate*10000)/100+'%'

function underTower(d,u,p=u){
  if(!u.hp||!d.hp||d.team===u.team||d.kind!=='tower')return false
  const x=d.x-p.x,y=d.y-p.y
  return x*x+y*y<=d.range*d.range
}

// Count each team member once per tower. At a junction, two adjacent
// ranges can cover the same attacker. Only the stronger effect applies.
export function towerDivers(g,d,moving,point){
  let count=0
  for(const h of g.heroes)if(underTower(d,h,h===moving?point:h))count++
  return count
}
export function towerPenalty(g,u,target,point=u){
  if(!u.hero||!u.hp)return 0
  if(target)return underTower(target,u,point)?protectionRate(g.time,towerDivers(g,target,u,point)):0
  let count=0
  for(const d of g.defenses)if(underTower(d,u,point))count=Math.max(count,towerDivers(g,d,u,point))
  return protectionRate(g.time,count)
}

export function plateThresholds(d,t){
  return d.hp&&d.tier===3&&matchSecond(t)<plateWindow?Math.max(0,3-d.plates):0
}

// Shots resolve in order before the defense pass decays a plate.
// Use the same transitions on a private tower for travel previews.
export function decayPlate(d,t){
  if(!d.shield)return false
  const ticks=1+matchSecond(t-d.decayAt)
  if(!(ticks>0))return false
  d.shield=Math.max(0,d.shield-ticks*d.max*.05)
  d.decayAt+=ticks
  return !d.shield
}

export function earnPlate(d,t){
  if(d.tier!==3||matchSecond(t)>=plateWindow||!d.hp)return false
  const plates=Math.floor(4*(d.max-d.hp)/d.max)
  if(plates<=d.plates)return false
  d.shield=(plates-d.plates)*d.max*.25
  d.shieldAt=t
  d.decayAt=t+1
  d.plates=plates
  return true
}

export function siegeDamage(g,u,d,damage){
  if(onPath(g,u))damage*=1+pathBonus
  if(!covered(g,d))damage*=unsupportedDamage
  if(d.kind==='tower')damage*=1-towerPenalty(g,u,d)
  return damage
}

export function guarded(g,d){
  return !!d.hp&&(d.kind==='tower'||d.kind==='base')&&!g.locked(d)&&!covered(g,d)
}

export function structureBlocked(g,u,d){
  return !!(basicBlocked(u,d,g.time)||g.practice?.guard?.has(d))
}

// Count only the first contact, with no cover or item triggers. A live
// choice runs before this tick's repairs. A HUD tap starts next tick.
export function crystalFinish(g,u,lookahead=0,lead=0){
  const base=g.bases[1-u.team],t=g.time
  const press=advanceTime(t,lead/tickRate)
  // Skill-enhanced basics can finish above the hero's displayed attack.
  if(!base.hp||!u.hp||g.winner!=null||u.retreat||u.recall||u.teleport||u.stun>press||u.moonUntil>press)return
  const gap=dist(u,base)
  if(gap>attackBoundary(g.attackReach(u))||
     u.beam>press||u.magma||u.chargingAt!=null||u.claw||spinBlocked(u,press)||
     g.portal?.channel?.u===u||motionBlocksSkill(u,'attack',press))return
  if(!basicReady(u,press+lookahead)||g.locked(base)||!targetable(base,t)||
     structureBlocked(g,u,base)||g.concealed(base,u.team))return
  const at=basicReady(u,press)?press:impactTime(t,basicDeadline(u)-t)
  if(at>t&&(gap>attackBoundary(g.attackReach(u,at))||basicBlocked(u,base,at)))return
  // The action supplies the contact frame or the projectile's release and
  // flight. Unknown contacts retain the conservative one-second budget.
  // A step can move contact across a repair tick. If steering would
  // cancel the reservation, keep the stationary finish for the stop cue.
  const start=lookahead&&u===g.player&&!g.botPlayer&&!g.replay?tapPosition(g,base,at,lead):null
  // Devara also uses the projected gap to choose between punch and bolt.
  const actor=start&&start!==u&&u.hero.id===537?Object.assign(fork(u),{x:start.x,y:start.y}):u
  const ticks=laneContacts(g,actor,base,start?dist(start,base):gap,at)?.at[0]??tickRate
  const impact=advanceTime(at,ticks/tickRate)
  const lastRepair=advanceTime(impact,-1/tickRate)
  const from=Math.max(base.repairAt??0,advanceTime(press,-1/tickRate))
  const hp=base.hp+repairRate*Math.max(0,lastRepair-from)
  const windup=at===t?g:{time:at,paths:g.paths}
  const hit={time:impact,paths:g.paths}
  let damage=0
  attackParts(windup,u,base,hp,(power,magic,secondary)=>{
    // Enchanted basics still deal ordinary physical damage to buildings.
    damage+=adjustedDamage(hit,u,base,power,hp)*unsupportedDamage*defenseMultiplier(u,base,impact,magic,secondary)
  },i=>i===0,()=>{},{weapon:false})
  if(damage>=hp+(base.shield||0))return base
}

// Join a wave on the final approach. The normal siege check holds the
// firing line until cover arrives. Only visible defenders count.
export function crystalPush(g,u){
  const base=g.bases[1-u.team]
  if(g.practice||!base.hp||u.hp<u.max*.3||u.camp?.boss&&u.camp.hp||
     g.bases[u.team].underAttackUntil>g.time||base.focus===u)return
  const distance=dist(u,base)
  if(distance>32||g.locked(base)||distance>base.range+5*speedToward(g,u,base))return
  // A wave can already be attacking while the crystal finishes its
  // previous shot or targets a different hero. Count that cover too.
  const cover=g.units.some(m=>m.kind==='minion'&&m.team===u.team&&m.hp&&!m.flight&&dist(m,base)<=base.range)
  if(!cover&&!g.units.some(m=>m.kind==='minion'&&m.team===u.team&&m.hp&&!m.flight&&
     m.moving&&dist(m,base)<=base.range+3*m.speed&&
     (base.x-m.x)*m.face.x+(base.y-m.y)*m.face.y>0))return
  let allies=1,defenders=0
  for(const h of g.heroes){
    if(h===u||!h.hp||dist(h,base)>base.range+5)continue
    if(h.team!==u.team){
      if(!g.concealed(h,u.team))defenders++
    }else if(!h.retreat&&!h.recall&&h.hp>=h.max*.3)allies++
  }
  if(defenders>allies)return
  if(!cover){
    const threat=g.target(u,Math.max(u.range,6))
    if(threat&&threat!==base)return
  }
  return base
}

// After an Ace, use the wave already drawing fire. Reserve time for a
// swing before the first defender returns. Recheck cover on every decision.
export function acePush(g,u){
  const remaining=firstRespawn(g,1-u.team)-g.time
  if(remaining<=1||u.camp?.boss&&u.camp.hp||u.hp<u.max*.3)return
  if(g.defenses.some(d=>d.hp&&d.team===u.team&&d.underAttackUntil>g.time&&
    (d.kind==='base'||dist(d,u)<18)))return
  let best,nearest=Infinity
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||d.focus===u)continue
    const distance=dist(d,u)
    if(distance>28||distance>u.range+speedToward(g,u,d)*(remaining-1))continue
    if(g.locked(d)||!covered(g,d))continue
    if(d.kind==='base')return d
    if(distance<nearest){best=d;nearest=distance}
  }
  return best
}

export const towerHitScale=v=>v.siege?(v.vanguard?.5:.65):1

// Minions in overlapping rings can be taking fire from more than one
// defense. Count committed bolts through the requested tick, even if
// the shooter has since changed focus or fallen.
export function coverDamage(g,d,m,at,power,body=m){
  if(m.immune>at||protectedAtImpact(g,m,at))return 0
  // Shadow Path protection uses the projected position. Teleport above
  // still points to the live soldier.
  if(d.kind==='minion')return minionSpellDamage(g,d,body,power,at,false)
  const amount=adjustedDamage({time:at,paths:g.paths},d,body,power)
  return d.kind==='tower'?amount*towerHitScale(m):amount
}

export function protectedAtImpact(g,m,at){
  return !targetable(m,at)||guardedSoldier(g,m,at)
}

function guardedSoldier(g,m,at){
  if(m.invulnerable>at||g.practice?.guard?.has(m))return true
  // Bolts land before Teleport releases its guard on the final tick.
  // Overlapping channels protect the destination until the last one ends.
  return m.teleportGuards&&g.heroes.some(h=>h.teleport?.v===m&&h.teleport.end>=at)
}

export function coverBolt(s,g){
  const {u:d,v:m}=s
  if(s.done||m?.kind!=='minion'||s.life!==m.life||d.team===m.team)return false
  if(d.kind==='tower'||d.kind==='base')return true
  // A lane weapon can still be interrupted during the draw. After
  // release the projectile itself must be visible, even if the archer died.
  if(!g||d.retired||s.launch||d.windup===s)return false
  if(d.kind!=='minion'&&!(d.hero&&s.handX!=null))return false
  return inSight(g,s,m.team,m)
}

// Work on copies only. Queued damage precedes the next release pass,
// while direct hits follow it. One forecast can span several soldiers
// competing for the same weapon roll and item cooldowns.
export function coverImpacts(g,viewer,copies,start=g.time){
  let pending,spent,owners,burning
  // burnTick advances the attached timer in place. Neither a march
  // copy nor a stationary defender may share that timer with the match.
  for(const [v,body] of copies)if(v.kind==='minion'&&v.burn){
    body.burn={...v.burn}
    ;(burning??=new Map()).set(v,body)
  }
  function queue(u,v,body,at,item){
    (pending??=[]).push({u,v,body,at,item})
  }
  if(g.queue?.length)for(const job of g.queue){
    const v=job.fn.laneItem?.target
    if(!v||!copies.has(v))continue
    const item=queuedItem(job,1-v.team)
    if(item)queue(job.u,v,copies.get(v),impactTime(start,job.at-start),item)
  }
  function advance(at){
    if(!pending)return
    let keep=0
    for(const entry of pending){
      if(entry.at>at+1e-8){pending[keep++]=entry;continue}
      const {u,v,body,at:time,item:{power,magic,tempest}}=entry
      if(body.hp<=0||protectedAtImpact(g,v,time)||!magic&&body.immune>time)continue
      const point=g.concealed(u,viewer)?body:u
      const amount=adjustedDamage({time,paths:g.paths},u,body,power,body.hp,tempest,point)
      body.hp=Math.max(0,body.hp-(amount+frozenBonus(u,body,time))*defenseMultiplier(u,body,time,magic,true))
    }
    pending.length=keep
  }
  function hit(s,body,at){
    const {u,v}=s
    if(!u.hero)return coverDamage(g,u,v,at,s.damage,body)
    if(protectedAtImpact(g,v,at))return 0
    let damage=0
    const point=g.concealed(u,viewer)?s:u
    function apply(power,magic,secondary,tempest){
      if(body.hp<=damage||!magic&&body.immune>at)return false
      const amount=adjustedDamage({time:at,paths:g.paths},u,body,power,body.hp-damage,tempest,point)
      damage+=(amount+frozenBonus(u,body,at))*defenseMultiplier(u,body,at,magic,secondary)
      return amount>0
    }
    // Enhanced ranged lightning deals two secondary hits.
    if(s.thunder&&s.enhanced)apply(s.bonus,true,true)
    shotDamage(g,s,Math.round((at-g.time)*tickRate),(_,power,{magic,secondary,tempest,roll})=>{
      if(!apply(power,magic,secondary,tempest)||damage>=body.hp)return
      if(!secondary&&hasLaneItems(u)){
        releasedItems(u,v,at,owners??=new Map(),item=>queue(u,v,body,advanceTime(at,1/tickRate),item))
      }
      if(roll)releasedWeapon(u,v,at,roll,spent??=new Set(),(extra,magic,stacks)=>apply(extra,magic,true,stacks))
    })
    if(damage>0&&damage<body.hp){
      boltSlowContact(u,body,s,at)
      if(body.burn)(burning??=new Map()).set(v,body)
    }
    return damage
  }
  // The burn follows all projectile hits, including any refresh on
  // this tick. It bypasses physical immunity but consumes guarded ticks.
  function finish(at){
    if(!burning)return
    for(const [v,body] of burning){
      if(!body.hp||!body.burn){burning.delete(v);continue}
      if(body.burn.next>at+1e-8)continue
      burnTick({time:at,hurt(u,b,power){
        if(u.retired||guardedSoldier(g,v,at))return
        b.hp=Math.max(0,b.hp-power-frozenBonus(u,b,at))
        if(!b.hp)b.lethalBurn=true
      }},body)
      if(!body.burn||!body.hp)burning.delete(v)
    }
  }
  return {advance,hit,finish}
}

const pendingHit=(g,m)=>m.burn||g.queue?.some(job=>job.fn.laneItem?.target===m)

// For stationary cover and interrupted draws the impact times are known.
// A queued hit on the cutoff tick still precedes a soldier's release.
export function remainingCover(g,m,hits,until,viewer=m.team,beforeRelease=false){
  if(!hits&&!pendingHit(g,m))return m.hp
  const body=fork(m)
  const impacts=coverImpacts(g,viewer,new Map([[m,body]]))
  hits?.sort((a,b)=>a.at-b.at)
  let i=0
  while(hits?.[i]||body.burn){
    const pulse=body.burn?impactTime(g.time,body.burn.next-g.time):Infinity
    const at=Math.min(hits?.[i]?.at??Infinity,pulse)
    if(at>until+1e-8||beforeRelease&&at>=until-1e-8)break
    impacts.advance(at)
    if(body.hp<=0)return body.hp
    while(hits?.[i]?.at===at){
      body.hp-=impacts.hit(hits[i++].s,body,at)
      if(body.hp<=0)return body.hp
    }
    impacts.finish(at)
    if(body.hp<=0)return body.hp
  }
  impacts.advance(until)
  return body.hp
}

export function coverHealth(g,m,until){
  let hits
  for(const s of g.shots){
    if(s.v!==m||!coverBolt(s,g))continue
    const at=s.speed>0?impactTime(g.time,homingWait(s,g.time)):g.time
    if(at<=until+1e-8&&(s.expires==null||at<=s.expires+1e-8))(hits??=[]).push({s,at})
  }
  return remainingCover(g,m,hits,until)
}

// A soldier can cross the perimeter or outrun a lethal bolt before
// acquisition. Use visible opposition and keep live shots untouched.
export function coverMarch(g,d,team,ticks){
  const wait=ticks/tickRate
  let troops
  for(const m of g.units){
    if(m.kind!=='minion'||m.team!==team||!m.hp||m.lane==null)continue
    const reach=wait*(m.flight?flightSpeed:maxMarchSpeed)+1e-8
    const gap=dist(m,d)-d.range
    if(gap>reach)continue
    if(gap>=-reach||pendingHit(g,m)||g.shots.some(s=>s.v===m&&coverBolt(s,g)))(troops??=[]).push(m)
  }
  if(troops)return marchUnderFire(g,troops,team,ticks,s=>s.v?.team===team&&coverBolt(s,g))
}

// Lane portals and siege warnings use the same homing steps, including
// charge time, crossfire and guards that expire while a bolt is moving.
export function marchUnderFire(g,troops,team,ticks,include=coverBolt){
  const {copies,step}=marchPreview(g,troops,team,ticks)
  const bolts=[]
  const impacts=coverImpacts(g,team,copies)
  for(const s of g.shots){
    if(!copies.has(s.v)||!include(s))continue
    const body=copies.get(s.v)
    bolts.push({s,body,follow:followShot(s,body,copies.get(s.u))})
  }
  const hits=[]
  function advance(i,at){
    // Release every draw before dealing damage. A soldier killed on
    // this tick can still trade hits, but cannot take its next step.
    // At bot decision time the current bolts have already advanced.
    hits.length=0
    if(i>0)impacts.advance(at)
    if(i>0)for(const bolt of bolts){
      if(bolt.done)continue
      const result=bolt.follow(at)
      if(!result)continue
      bolt.done=true
      if(result==='hit')hits.push(bolt)
    }
    for(const {s,body} of hits){
      if(!body.hp)continue
      const amount=impacts.hit(s,body,at)
      body.hp=Math.max(0,body.hp-amount)
    }
    impacts.finish(at)
    step(i)
  }
  return {copies,step:advance}
}

function coverAt(g,d,v,team,at,march){
  if(v.kind!=='minion'||v.team!==team)return 0
  const body=march?.copies.get(v)
  if(!targetable(body??v,at)||dist(body??v,d)>d.range)return 0
  return body?.hp??coverHealth(g,v,at)
}

// Reserve the damage of a shot fired during the escape window even if
// the bolt itself lands later. Crystals skip the tower charge.
function shotCost(g,d,m,at,body=m){
  const tower=d.kind==='tower'
  const flight=tower?towerCharge+dist(d,body)/towerSpeed:dist(d,body)/stationSpeed
  return coverDamage(g,d,m,impactTime(at,flight),defenseAttack(d,at),body)
}

// Reserve one swing and a walk out. Ignore troops already facing lethal
// bolts, then check whether this defense can finish the last survivor.
function losingCover(g,d,u,exit,ready){
  const focus=d.focus
  if(focus?.hero&&focus!==u&&targetable(focus,g.time)&&dist(focus,d)<=d.range)return false
  // Between ticks the next walk follows a round of impacts. During a
  // bot decision the current tick's simultaneous lane move is pending.
  const pending=g.laneCount>=0
  const ticks=Math.floor((exit-g.time)*tickRate+1e-8)
  const march=coverMarch(g,d,u.team,ticks+Number(pending))
  if(march){
    // A replacement may arrive on the acquisition tick. A gap while the
    // tower can lock is unsafe even if the wave reaches it before exit.
    // Animation recovery can delay firing without delaying acquisition.
    let acquire=Math.max(d.next,d.stun),due=ready,held=focus,costs
    for(let i=pending?0:1;i<=ticks;i++){
      const at=advanceTime(g.time,i/tickRate)
      march.step(i,at)
      if(held&&coverAt(g,d,held,u.team,at,march)<=0)held=null
      if(at+1e-8<acquire)continue
      if(!held){
        const candidates=g.units.filter(v=>coverAt(g,d,v,u.team,at,march)>0)
        held=defenseTarget(d,candidates,at,null,march.copies)
        if(!held)return true
      }
      if(at+1e-8<due)continue
      // The outgoing soldier keeps its own shots. Never charge a later
      // replacement for a bolt aimed at the previous wave.
      costs??=new Map()
      const damage=shotCost(g,d,held,at,march.copies.get(held))
      costs.set(held,(costs.get(held)??0)+damage)
      due+=unitAttackInterval(d,at)
      acquire=due
    }
    return !g.units.some(v=>coverAt(g,d,v,u.team,exit,march)>(costs?.get(v)??0))
  }
  let m,hp
  for(const v of g.units){
    const remaining=coverAt(g,d,v,u.team,exit,march)
    if(remaining<=0)continue
    if(m)return false
    m=v
    hp=remaining
  }
  if(!m)return true
  // Keep fractional cooldowns between shots, but start each flight on
  // the actual firing tick. A ready defense can still act this tick.
  for(let due=ready;due<=exit+1e-8;){
    const at=due<=g.time+1e-8?g.time:impactTime(g.time,due-g.time)
    if(at>exit+1e-8)break
    hp-=shotCost(g,d,m,at)
    if(hp<=0)return true
    due+=unitAttackInterval(d,at)
  }
  return false
}

// Before teaching a siege, check the next target selection. Only reserve
// damage from bolts already in flight, never the shot still being aimed.
export function coverLostAtLock(g,d){
  const due=nextDefenseFire(d,g.time)
  return due<=g.time+1+1e-8&&losingCover(g,d,g.player,due,Infinity)
}

// Use the same risk window for a siege, a retreat or a rotation. Disrupt
// can end before an attacker has time to clear the firing circle.
export function exposedToDefense(g,d,u,gap){
  const ready=Math.max(g.time,basicDeadline(d),d.stun)
  const exit=g.time+.5+Math.max(0,.5-gap)/speedToward(g,u,d,true)
  if(d.stun>g.time&&ready>exit)return false
  if(gap<=0&&d.focus===u)return true
  // Wait outside for actual cover. Heroes already inside can hold through
  // a brief gap between waves if the next lock still goes to a minion.
  if((gap>0||d.focus?.hero)&&!covered(g,d))return true
  if(gap<=0&&u.stormUntil>g.time&&ready<=exit&&stormLock(g,u,d,Math.ceil((exit-g.time)*tickRate)))return true
  return losingCover(g,d,u,exit,ready)
}

// Avoid walking into unsupported fire, but keep farming targets outside the ring.
export function siege(g,u,target){
  let push=null
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team)continue
    // Even when chasing a hero, a tower five units beyond its range
    // cannot affect the decision. Avoid measuring every distant tower.
    const reach=d.range+5
    if(Math.abs(d.x-u.x)>reach||Math.abs(d.y-u.y)>reach)continue
    const gap=dist(d,u)-d.range
    // Don't hold still under a defender's spells while waiting for
    // cover. Keep moving past the ring until outside casting distance.
    if(target?.hero&&u.heroCombat>g.time-3&&gap>0&&gap<5&&d.kind==='tower'&&
      !(d.stun>g.time)&&dist(d,target)<=d.range&&dist(u,target)>attackBoundary(g.attackReach(u))&&!covered(g,d)){
      return gap<4&&dist(u,target)<12?'leave':'wait'
    }
    if(gap>1.2)continue
    if(exposedToDefense(g,d,u,gap)){
      if(gap<=0)return 'leave'
      if(!target||dist(d,target)<=d.range)return 'wait'
    }else if(target&&!(d.stun>g.time)&&!d.focus?.hero){
      const chasing=target.hero&&d.focus?.kind==='minion'&&dist(d,target)<=d.range
      if(!chasing&&!provokesDefense(g,u,target,d))continue
      // Piercing shots and copied arrows can hit the defender even
      // when aimed at the tower. Back off if neither shot is safe.
      if(target===d||g.locked(d)||provokesDefense(g,u,d,d))return 'leave'
      push=d
    }
  }
  return push
}

// Chain counts shots already launched at the current hero.
export const shotMultiplier=d=>Math.min(3,1+.6*(d.chain||0))
export const nextShotLabel=d=>'Next ×'+shotMultiplier(d).toFixed(1)
// A fractional deadline, a disable or the previous attack animation can
// move the actual launch onto the next half-minute power increase.
export const nextDefenseFire=(d,t)=>impactTime(t,Math.max(basicDeadline(d)||0,d.stun||0)-t)
export const nextShotPower=(d,t)=>Math.round(defenseAttack(d,nextDefenseFire(d,t))*shotMultiplier(d))

// The protection penalty can outlast a disable or a change of target.
// At overlapping towers, describe the greatest immediate threat first.
export function towerGuidance(g){
  let locked,cover=false,disabled=true
  for(const d of g.defenses){
    if(!underTower(d,g.player))continue
    const state=defenseWarning(d,g.player,g.time)
    if(state==='disabled')continue
    disabled=false
    if(state==='locked'&&(!locked||shotMultiplier(d)>shotMultiplier(locked)))locked=d
    if(state==='distracted'&&d.focus.kind==='minion')cover=true
  }
  if(locked)return 'The tower is targeting you. '+nextShotLabel(locked)+' ('+nextShotPower(locked,g.time)+' before reductions). Leave range to reset the multiplier. Shots in flight still follow you.'
  if(disabled)return 'Tower fire is disabled. The damage penalty lasts until you leave range.'
  if(cover)return 'The line marks a minion taking fire. A dashed amber ring warns that your cover may end. Hitting a defender can turn the tower on you.'
  return 'Leave the tower’s range to remove the penalty. Stay behind your minions when you return.'
}

export const warningMargin=7
export function defenseWarning(d,player,t){
  if(!d.hp||!player.hp||d.team===player.team||dist(d,player)>=d.range+warningMargin)return
  if(d.stun>t)return 'disabled'
  if(!d.focus?.hp||dist(d,d.focus)>d.range)return 'idle'
  return d.focus===player?'locked':'distracted'
}

export const towerCharge=battlefieldActions.tower.charge/1000
export const towerSpeed=battlefieldActions.tower.speed/1000
export const towerFlight=battlefieldActions.tower.flight/1000

// The AGE count starts at one. Visual stages advance independently of damage.
export function towerStage(count){
  const starts=battlefieldActions.tower.stages
  for(let i=starts.length-1;i>0;i--)if(count>=starts[i])return i
  return 0
}

// The 3D emitter supplies the charge when loaded. Both paths flash at release.
export function defenseLight(d,t,emitter=false){
  if(!d.hp||d.stun>t)return 0
  const tower=d.kind==='tower'
  const age=t-(d.attackAt+(tower?towerCharge:0))
  if(age>=0&&age<.14)return 1-age/.14
  if(tower)return !emitter&&age<0?Math.max(0,1+age/towerCharge):0
  if(!d.focus?.hp||dist(d,d.focus)>d.range)return 0
  const left=d.next-t
  return left>0&&left<.32?1-left/.32:0
}

export const defenseName=kind=>kind==='tower'?'Tower':kind==='base'?'Crystal':'Fountain'
export const shotName=u=>u.hero?'Hero':u.kind==='minion'?'Minion':u.wild?'Monster':defenseName(u.kind)
const defenseBolt=u=>u.kind==='tower'||u.kind==='base'||u.kind==='fountain'

// A single missile may have multiple damage components. They stay
// adjacent even after a stable sort by contact tick.
export function shotCount(hits,start=0,end=hits.length){
  let count=0
  for(let i=start;i<end;i++)if(i===start||hits[i].source!==hits[i-1].source)count++
  return count
}

// Trace released shots in registration order. Cover and route checks
// also need hits before the first tower bolt or after the last one.
export function traceBolts(g,player,shots=g.shots,hits=[]){
  const t=g.time
  if(!player.hp||player.untargetableUntil>impactTime(t,0))return
  let walk
  const add=hit=>hits.push(hit)
  for(const s of shots){
    if(s.v!==player||s.done||s.life!==player.life||s.u.team===player.team||!(s.speed>0))continue
    if(!defenseBolt(s.u)&&!visibleBolt(g,player,s,true))continue
    walk??=homingMotion(g,player)
    const at=homingArrival(s,t,player,s.flyAt,walk)
    if(Number.isFinite(at))boltHits(s,at,add)
  }
  if(!hits.length)return
  const plan={hits}
  if(volleySpeed(g,player))plan.fightAt=retimeVolley(g,player,hits,plan)
  // A slow can bring a bolt back inside its flight window.
  let keep=0
  for(const hit of hits)if(!(hit.source.expires<hit.at-1e-8))hits[keep++]=hit
  hits.length=keep
  if(keep)return plan
}

// Include crossfire only through the final defense shot. A later
// arrow cannot spend a shield early or keep the tower warning alive.
function crossfire(g,player,shots,arrivals){
  const plan=traceBolts(g,player,shots,arrivals)
  if(!plan)return
  let last=-Infinity
  for(const hit of arrivals)if(defenseBolt(hit.u))last=Math.max(last,hit.at)
  let keep=0,first
  for(const hit of arrivals){
    if(hit.at>last)continue
    arrivals[keep++]=hit
    if(!first||hit.at<first.at)first=hit
  }
  arrivals.length=keep
  if(!first)return
  const name=shotName(first.u),total=shotCount(arrivals)
  const mixed=arrivals.some(hit=>!defenseBolt(hit.u))
  const tied=mixed&&arrivals.some(hit=>hit.at===first.at&&hit.source!==first.source)
  const label=total===1?name+' shot incoming':total+' shots'+(mixed&&!tied?' · '+name+' first':' incoming')
  const flight={at:first.at,name,label}
  if(plan.fightAt!=null)flight.fightAt=plan.fightAt
  if(plan.slows)flight.slows=plan.slows
  return flight
}

// The basic label and replays only need defense fire. A live, timed
// warning shares the same movement and hit sequence as the exit guide.
export function defenseFlight(shots,player,t,arrivals,g){
  if(!player.hp||!shots.length)return
  const detailed=g&&arrivals&&t!=null
  if(detailed&&player.untargetableUntil>impactTime(t,0))return
  let count=0,at,kind,walk
  for(const s of shots){
    if(s.v!==player||s.done||s.life!==player.life||s.u.team===player.team||!defenseBolt(s.u))continue
    if(detailed&&s.speed>0)return crossfire(g,player,shots,arrivals)
    let hit
    const now=t??g?.time
    if(s.speed>0&&now!=null&&(t!=null||s.expires!=null)){
      walk??=homingMotion(g??{time:now},player)
      hit=homingArrival(s,now,player,s.flyAt,walk)
      if(s.expires<hit-1e-8)continue
    }
    count++
    kind??=s.u.kind
    if(t==null||!Number.isFinite(hit))continue
    if(at==null||hit<at){at=hit;kind=s.u.kind}
    arrivals?.push({at:hit,u:s.u,source:s,power:s.damage,structure:s.u.kind!=='fountain'})
  }
  if(!count)return
  const name=defenseName(kind)
  return {at,name,label:count>1?count+' shots incoming':name+' shot incoming'}
}

export function incomingDefense(shots,player){
  return defenseFlight(shots,player)?.label
}
