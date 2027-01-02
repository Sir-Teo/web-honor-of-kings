import {fork} from './unit.js'
import {boltSlowContact,slowingBolt} from './homing-arrival.js'
import {survivesDraw} from './lane-draw.js'
import {reignContact} from './reign.js'
import {reignDamage} from './river-rewards.js'
import {tremorStride} from './tremor-farm.js'
import {activeMagma,pullSoldier} from './magma-farm.js'
import {rangedTiming} from './ranged.js'
import {rangedTimes} from './ranged-preview.js'
import {tapPosition} from './attack-reach.js'
import {marchPreview,followShot} from './march-preview.js'
import {frozenBonus} from './common.js'
import {adjustedDamage,itemBonuses,weaponParts} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {homingWait} from './projectiles.js'
import {tempestStacks,gainTempest} from './item-effects.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {structure} from './melee-area.js'
import {laneFlight} from './waves.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'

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

// Only committed attacks qualify. Pending hero casts can lose their lock.
function committed(s){
  const a=s.u
  return a.kind==='tower'||a.kind==='base'||a.kind==='minion'||a.hero&&s.handX!=null&&!s.launch
}

// A released arrow can slow the soldier before the next attack has
// even started. Trace just the contacts that change the target route.
// Damage is still resolved once, in the ordered contact list.
export function releasedSlows(g,m,body,team){
  if(m.teleportGuards||g.practice?.guard.has(m))return
  let bolts
  for(const s of g.shots){
    const a=s.u
    if(s.v!==m||s.done||s.life!==m.life||!(a.hero||a.vanguard&&a.windup!==s)||a.retired||a.team!==team||!committed(s))continue
    if(!slowingBolt(s,g.time))continue
    (bolts??=[]).push({s,follow:followShot(s,body)})
  }
  if(bolts)return at=>{
    for(const bolt of bolts){
      if(bolt.done)continue
      const result=bolt.follow(at)
      if(!result)continue
      bolt.done=true
      const {s}=bolt
      if(result==='hit'&&!(body.invulnerable>at||!s.ice&&body.immune>at))boltSlowContact(s.u,body,s,at)
    }
  }
}

// The HUD starts before the next tick. A real press can also see
// the wave's pending walk on this tick. Share one path across shots.
export function waveFlight(g,m,lead,start,contacts){
  // A training dummy can have a nominal speed but no lane movement.
  const magma=g.queue.filter(job=>activeMagma(job,g.player.team))
  if(!magma.length&&!m.squad&&!m.vanguard&&!m.flight&&!(m.speed>0&&(m.moving||m.route||m.skin)))return
  const u=g.player,ranged=!contacts.early&&rangedTiming[u.hero.id]
  let limit=start+contacts.at.at(-1)
  const scene=marchPreview(g,[m],u.team,(ranged?start+2*tickRate:limit)-lead)
  const body=scene.copies.get(m)
  if(!body)return
  body.original=m
  const slow=releasedSlows(g,m,body,u.team)
  const tremor=tremorStride(g,u.team,body,ranged?start/tickRate+2:limit/tickRate)
  const path=[]
  function point(v,t){
    const n=Math.round((t-g.time)*tickRate)
    while(path.length<n){
      const i=path.length
      if(i>=lead)scene.step(i)
      if(magma.length)pullSoldier(advanceTime(g.time,(i+1)/tickRate),body,magma)
      tremor?.(advanceTime(g.time,(i+1)/tickRate))
      slow?.(advanceTime(g.time,(i+1)/tickRate))
      path.push({x:body.x,y:body.y})
    }
    return path[n-1]??m
  }
  // Trace the player's own homing shots over the same route. Aim locks
  // at windup, then both sides can turn in flight before each step.
  let at=contacts.at,reach
  if(ranged){
    const t=advanceTime(g.time,start/tickRate),aim=point(m,t)
    const origin=tapPosition(g,m,t,lead,path)
    reach=origin?{inside:true}:{escape:aim}
    if(origin){
      const actor=origin===u?u:Object.assign(fork(u),origin)
      const times=rangedTimes(g,actor,m,t,aim,t+2,point,true,(shot,time)=>{
        if(!m.teleportGuards&&!g.practice?.guard.has(m)&&!(m.invulnerable>time||!shot.ice&&m.immune>time))
          boltSlowContact(u,body,shot,time)
      })
      if(times.every(time=>time!=null)){
        at=times.map(time=>Math.round((time-t)*tickRate))
        limit=start+at.at(-1)
      }
    }
  }
  function arrival(s){
    const target=fork(m),follow=followShot(s,target)
    for(let i=1;i<=limit;i++){
      const time=advanceTime(g.time,i/tickRate)
      Object.assign(target,point(m,time))
      const result=follow(time)
      if(result)return result==='hit'?time:undefined
    }
  }
  return {arrival,at,reach}
}

// A shot can also finish a bomb carrier next to the chosen soldier.
// Use the same contact tick and arrow strengths in both forecasts.
export function directShot(g,s,record,arrival){
  const {u:a,v:m}=s
  if(!committed(s)||!survivesDraw(g,s,s.u.team))return
  let time
  if(arrival){
    const at=arrival(s)
    if(at==null)return
    time=at-g.time
  }else if(a.windup===s){
    const gap=dist(a,m)
    if(!a.hp||a.stun>g.time||a.life!==s.sourceLife||gap>a.range+.5)return
    time=s.release-g.time+laneFlight(s.laneType,gap)/s.speed
  }else time=homingWait(s,g.time)
  const n=Math.max(1,Math.ceil(time*tickRate-1e-8))
  if(s.expires!=null&&advanceTime(g.time,n/tickRate)>s.expires+1e-8)return
  shotDamage(g,s,n,record)
}

export function shotDamage(g,s,n,record){
  const a=s.u,roll=!s.secondary&&s.roll
  if(s.arrows){
    let tempest=bowStacks(g,s,n)
    for(const [i,arrow] of s.arrows.entries()){
      const secondary=s.secondary||i>0
      record(n,arrow.damage,{secondary,tempest,roll:i===s.arrows.length-1&&roll})
      if(!secondary&&a.weapons?.has(1159))tempest=gainTempest(tempest)
    }
  }else{
    record(n,s.damage,{magic:s.ice||s.spark,secondary:s.secondary,roll})
  }
}

// Icicles share a roll. Only the first landed projectile may use it,
// even when two contacts arrive together or the forecast repeats.
export function releasedWeapon(a,m,at,roll,spent,apply){
  if(roll.used||roll.life!==a.life||!a.hp||spent.has(roll))return
  spent.add(roll)
  const tempest=a.weapons?.has(1159)?gainTempest(tempestStacks(a,at)):undefined
  weaponParts(a,m,at,(power,magic)=>{
    if(power)apply(power,magic,tempest)
  },roll.master)
}

export function queuedItem(job,team){
  const hit=job.fn.laneItem,a=job.u
  if(hit&&a.team===team&&!a.retired&&job.life===a.life&&hit.target.life===hit.life&&hit.target.hp)return hit
}

export const hasLaneItems=a=>a.reign>0||a.defenseItems?.has(1534)||a.weapons?.has(1128)||a.magicItems?.has(1234)

// A later icicle can find Frostbite ready even after the single weapon
// roll is spent. Reserve each bonus at the earliest eligible contact.
export function releasedItems(a,m,at,owners,add){
  let spent=owners.get(a)
  if(!spent)owners.set(a,spent={})
  itemBonuses(a,m,at,spent,(power,magic,pool)=>{
    const tempest=a.weapons?.has(1159)?gainTempest(tempestStacks(a,at)):undefined
    add({power,magic,pool,tempest,secondary:true})
  })
  if(!spent.reign&&reignContact(a,at)){
    spent.reign=true
    add({power:reignDamage(a,m.hero),magic:true,pool:'reign',secondary:true})
  }
}

// A shot at another soldier can clear an interceptor or trigger a blast.
// Never return its damage to the HUD a second time.
export function shotSchedule(g,team,bodies,eligible,exclude,timePlan){
  const pendingBomb=timePlan?.shots.some(s=>!s.ultimate)
  const schedule=new Map()
  let spent,owners
  for(const job of g.queue){
    const item=queuedItem(job,team),m=item?.target
    if(!m||m===exclude||!bodies.has(m)||m.teleportGuards||g.practice?.guard.has(m))continue
    scheduleItem(schedule,job.u,m,bodies.get(m),item)
  }
  for(const [seq,s] of g.shots.entries()){
    const a=s.u,m=s.v
    if(!m||m===exclude||s.thunder||s.done||s.meleeAt!=null||a.team!==team||a.retired||s.life!==m.life||
      !bodies.has(m)||m.teleportGuards||g.practice?.guard.has(m)||m.untargetableUntil>g.time+1/tickRate||
      eligible&&!eligible(s))continue
    // A visible hero can intercept a released Time Bomb before or
    // after an allied arrow spends a shield. The sweeps choose who.
    if(m.kind!=='minion'&&!(m.hero&&a.hero&&(pendingBomb||timePlan?.carriers.includes(m))&&inSight(g,s,team)))continue
    if(!committed(s)||!survivesDraw(g,s,team))continue
    const b=bodies.get(m)
    if(!schedule.has(1))schedule.set(1,[])
    const items=a.hero&&!s.secondary&&hasLaneItems(a)
    schedule.get(1).push({seq,s,b,source:g,follow:followShot(s,b),
      spent:s.roll&&(spent??=new Set()),owners:items&&(owners??=new Map())})
  }
  return schedule
}

// The live queue runs once before projectile motion. A hit from the
// shot pass always goes into the next batch, including a bomb trigger.
function scheduleItem(schedule,a,m,b,item){
  if(!schedule.has('items'))schedule.set('items',[])
  schedule.get('items').push({a,m,b,item})
}

export function advanceLaneItems(g,schedule,at,clock){
  const items=schedule.get('items')
  if(!items)return
  schedule.delete('items')
  for(const {a,m,b,item} of items){
    const {magic,power,tempest}=item
    if(!b.hp||b.invulnerable>at||!magic&&b.immune>at)continue
    const damage=adjustedDamage({time:at,paths:g.paths},a,m,power,b.hp,tempest)+frozenBonus(a,b,at)
    b.hp=Math.max(0,b.hp-damage*defenseMultiplier(a,b,at,magic,true))
    if(!b.hp)clock?.explode(b,'fuse')
  }
}

export function advanceLaneShots(g,schedule,tick,at,clock){
  // Standalone sword and bystander checks have no separate spell pass.
  advanceLaneItems(g,schedule,at,clock)
  const due=schedule.get(tick)
  if(!due)return
  schedule.delete(tick)
  // Thunder inserts its contacts in shot order. Keep that order as
  // surviving missiles chase the copied soldiers into the next tick.
  for(const entry of due){
    if(entry.land){entry.land();continue}
    const result=entry.follow(at)
    if(!result){
      if(!schedule.has(tick+1))schedule.set(tick+1,[])
      schedule.get(tick+1).push(entry)
    }else if(result==='hit'){
      const {s,b}=entry
      shotDamage(entry.source,s,tick,(_,power,options)=>{
        if(b.hero)return clock?.carrierBasic(s,b,power,options)
        if(!land(s.u,s.v,b,power,options)||!b.hp)return
        if((s.u.hero||s.u.vanguard)&&(!options.secondary||s.dryad))boltSlowContact(s.u,b,s,at)
        if(entry.owners&&!options.secondary)
          releasedItems(s.u,s.v,at,entry.owners,item=>scheduleItem(schedule,s.u,s.v,b,item))
        if(options.roll)releasedWeapon(s.u,s.v,at,options.roll,entry.spent,(power,magic,tempest)=>
            land(s.u,s.v,b,power,{magic,secondary:true,tempest}))
      })
    }
  }
  function land(a,m,b,power,{magic,secondary,tempest}){
    if(!b.hp||b.invulnerable>at||b.untargetableUntil>at||!magic&&b.immune>at)return
    const factor=a.kind==='tower'?towerHitScale(m):a.kind==='base'?1:defenseMultiplier(a,b,at,magic,secondary)
    const damage=adjustedDamage({time:at,paths:g.paths},a,m,power,b.hp,tempest)+frozenBonus(a,b,at)
    b.hp=Math.max(0,b.hp-damage*factor)
    if(!b.hp)clock?.explode(b,'homing')
    return true
  }
}
