import {fork} from './unit.js'
import {shadowArrival,seekShadow} from './double-motion.js'
import {capeFrames} from './cape-contacts.js'
import {capePower,capeRadius} from './blazing-cape.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {campWaves} from './hunt-waves.js'
import {activeField,fixedField,nextScan} from './pulse-fields.js'
import {enemyDistance,targetable} from './targeting.js'
import {bombRadius,strafeContact,strafePower} from './luban.js'
import {featherContact,featherSpeed} from './garuda.js'
import {activeCloud,cloudFrames} from './ying.js'
import {moonslash} from './ying-timing.js'
import {coversStrike} from './strike-shapes.js'
import {slingAlong,splitRadius,strikeFrames} from './gao-motion.js'
import {slingReachesCamp} from './sling-aim.js'
import {daggerSpeed} from './projectiles.js'
import {inSight} from './vision.js'
import {campLocked,leashRemaining} from './jungle.js'
import {dist} from './kits.js'

// No extrapolation through a chase, a reset or a Falcon dodge.
export function stationaryCamp(g,u,v){
  if(v.moving||v===g.falcon)return false
  const a=v.aggro
  if(v.boss)return !v.pitSector||v.busy>g.time||!a||!g.concealed(a,u.team)&&dist(v,a)<=v.basicReach
  return !a||v.holdsGround||v===g.sprite||!!a.hp&&!g.concealed(a,u.team)&&dist(v,a)<=v.range
}

// A shared weapon roll can still be spent on a different body first.
export function uncertainBasic(p,at){
  return p.roll&&!p.roll.used||p.u.fury>at
}

function featherWait(g,p,e){
  const d=featherContact(p,e)
  if(d!=null)return (d-1e-7)/featherSpeed
}

function slingWait(g,p,e){
  if(p.seen.has(e))return
  const d=slingAlong(p,e)
  if(d<=p.left+p.front+1e-8)
    return Math.max(0,(d-p.front-1e-8)/daggerSpeed,(e.untargetableUntil||0)-g.time)
}

function roundWait(g,p,e){
  const at=strafeContact(p,e)
  if(at!=null)return at-g.time
}

// The first hit draws the entire pack. Follow a private route before
// each subsequent sweep. A bank can push contact later as well as earlier.
function pierceHit(g,p,v,wait){
  const delay=wait(g,p,v)
  const a=p.u,still=delay==null?null:{at:impactTime(g.time,delay),point:v}
  if(!v.wild||v.holdsGround||v.monsterStrike||dist(v,a)<=v.range||p.seen.has(v))return still
  // Sling can pull another monster into the strip from outside its
  // initial reach. The final sweep still ends at the original range.
  const end=wait===slingWait?impactTime(g.time,p.left/daggerSpeed):null
  if(!still&&!end)return
  for(const mate of v.wild.pack){
    if(mate===v)continue
    // After the pull, count the next movement only after the next
    // projectile step. No later shot inherits the current shot's path.
    const pulled=v.aggro===a&&p.seen.has(mate)
    if(!pulled&&(!mate.hp||mate.returning||mate.moving||g.concealed(mate,a.team)))continue
    const first=pulled?0:wait(g,p,mate)
    if(first==null)continue
    const pull=impactTime(g.time,first)
    if(pull>=(still?.at??end)||!pulled&&!targetable(mate,pull))continue
    const camp=Object.assign(fork(v),{aggro:a,route:v.route?.slice()})
    const sim=Object.create(g),dt=1/tickRate
    let until=end??still.at
    for(let t=pull;t<until;t=advanceTime(t,dt)){
      if(leashRemaining(camp)<0)return
      sim.time=t
      if(t>=v.stun&&!campLocked(camp,t)&&targetable(a,t)&&dist(camp,a)>v.range)sim.walkTo(camp,a,dt,false,v.range)
      const remaining=wait(g,p,camp)
      if(remaining==null){
        if(end)continue
        return
      }
      const next=advanceTime(t,dt),arrival=impactTime(g.time,remaining)
      if(arrival<=next)return {at:next,point:camp}
      if(!end)until=arrival
    }
    return
  }
  return still
}

// The dash and its queued landing share a single visit history.
// Committed landing scans persist if the caster is then stunned.
function strikeHit(g,v,dash,horizon,hits,landed=false,order){
  const {u,life,seen,power}=dash
  if(!u.hp||u.life!==life||seen.has(v)||v.returning)return
  for(const area of strikeFrames(g.time,dash,landed)){
    const {at,point,origin}=area
    if(at>horizon+1e-8)break
    if(!targetable(v,at)||!coversStrike(area,origin,area.v,v))continue
    // A blocked visit still spends this target. An interruptible
    // approach can inform the player but cannot reserve a bot's Smite.
    if(u.fury>at||v.immune>at)return
    hits.push({u,at,power,point,order,magic:false,conditional:!landed,name:'Strike'})
    return
  }
}

// A locked Split resolves before the monster takes its step. Follow
// an existing pull on a private route, without moving the real camp.
function campShadow(g,v,flight,horizon,team){
  const a=v.aggro
  if(v.boss&&v.moving)return Infinity
  if(!a||v.boss||v.sideObjective||v.holdsGround||v.monsterStrike||g.concealed(a,team)||dist(v,a)<=v.range)
    return shadowArrival(g.time,flight,v)
  const p={...flight},camp=Object.assign(fork(v),{route:v.route?.slice()})
  const sim=Object.create(g),dt=1/tickRate
  for(let at=advanceTime(g.time,dt);at<=horizon+1e-8&&p.time<p.end;at=advanceTime(at,dt)){
    if(seekShadow(p,camp,at))return at
    if(leashRemaining(camp)<0)break
    sim.time=at
    if(at>=v.stun&&!campLocked(camp,at)&&targetable(a,at)&&dist(camp,a)>v.range)sim.walkTo(camp,a,dt,false,v.range)
  }
  return Infinity
}

// A cut scans each stationary target until its first contact. Only
// a shadow already assigned by combat can follow a moving monster.
function splitHit(g,a,v,field,due,still,horizon){
  const shadow=field.kind==='shadow'
  if(v.returning||!a.hp||shadow&&field.target!==v)return
  const at=shadow?campShadow(g,v,field.flight,horizon,a.team):
    impactTime(g.time,Math.max(due,v.untargetableUntil||0)-g.time)
  if(at>horizon+1e-8||a.fury>at||v.immune>at)return
  if(shadow){
    if(!targetable(v,at,field.life))return
  }else if(!still||field.seen.has(v)||at+1e-8>=field.until||
    enemyDistance(a,v,field.center,splitRadius+1e-8,at)<0)return
  return {u:a,at,power:shadow?field.field.power:field.power,magic:false,shadow,name:shadow?'Shadow':'Split'}
}

// Match.tick resolves attached daggers before new throws, then Strike,
// queued fields and fuses, Fan, Wish, Judgment, Feathers, Fire, Daji, notes, time shots, Strafe, rockets, bombs, Oak Bolt and Sun Arrow.
// Read only committed sites. A future Air Support roll has no site yet.
export function huntContacts(g,u,v,horizon,homing=[]){
  const hits=[],still=stationaryCamp(g,u,v)
  const allied=a=>a.team===u.team&&!a.retired
  const mark=v.dagger
  if(mark&&allied(mark.owner)&&mark.until<=horizon+1e-8){
    const at=impactTime(g.time,mark.until-g.time)
    if(!(mark.owner.fury>at))hits.push({u:mark.owner,at,mark,magic:false,name:'Sling burst'})
  }
  const movingAway=!still&&(!v.wild||!v.aggro?.hp||v.aggro.team!==u.team)
  const follows=p=>allied(p.u)&&(still||v.aggro===p.u&&v.wild.pack.some(m=>m!==v&&p.seen.has(m)))
  if(!movingAway)for(const p of g.daggers){
    if(p.drawing||!follows(p)||!inSight(g,p,u.team,u))continue
    const hit=pierceHit(g,p,v,slingWait)
    if(!hit||hit.at>horizon||p.u.fury>hit.at||!targetable(v,hit.at)||v.immune>hit.at)continue
    if(slingReachesCamp(g,p,v,hit.point,hit.at))
      hits.push({u:p.u,at:hit.at,power:p.damage,magic:false,sling:true,name:'Sling'})
  }
  if(still&&!v.teleportGuards&&!g.practice?.guard.has(v)){
    for(const a of g.heroes)if(a.capeAt!=null&&allied(a))
      capeFrames(g,a,horizon,(at,point)=>{
        if(enemyDistance(a,v,point,capeRadius,at)<0||v.invulnerable>at)return
        hits.push({u:a,at,point,power:capePower(a,v),magic:true,secondary:true,conditional:true,
          cape:true,name:'Conflagration'})
      })
  }
  if(still)for(const a of g.heroes)if(a.strike&&allied(a))
    strikeHit(g,v,a.strike,horizon,hits)
  for(const [order,{fn,u:a,life,at:due}] of g.queue.entries()){
    if(due>horizon+1e-8)continue
    const {zone,pulseField:field,scan,field:split}=fn
    // A stun cancels even a lingering slash. Show the player the
    // opening, but never save a bot's Smite for a conditional finish.
    if(fn.cloud){
      const d=fn.cloud
      if(!still||v.returning||!allied(a)||!a.hp||life!==a.life||d!==activeCloud(a)||d.seen.has(v))continue
      for(const area of cloudFrames(g.time,d,a.stun)){
        const {at,point,origin}=area
        if(at>horizon)break
        if(!targetable(v,at)||!coversStrike(area,origin,area.v,v))continue
        if(!(a.fury>at||v.immune>at))
          hits.push({u:a,at,order,point,power:d.power,magic:false,conditional:true,name:'Cloudchaser'})
        break
      }
      continue
    }
    // A queued cut survives interruption until the caster dies.
    // A launched camp cannot start chasing before it lands.
    if(fn.cut&&split?.kind==='moonslash'){
      if(!allied(a)||!a.hp||life!==a.life||fn.cut.seen.has(v)||v.returning||v===g.falcon)continue
      const at=impactTime(g.time,Math.max(due,v.untargetableUntil||0)-g.time)
      if(at>horizon||at>=fn.cut.until-1e-8||a.fury>at||!still&&!(v.stun>=at))continue
      if(coversStrike(moonslash,split.origin,split.v,v))
        hits.push({u:a,at,order,power:split.power,magic:false,launch:fn.cut.first?moonslash.launch:0,name:'Moonslash'})
      continue
    }
    if(split?.kind==='split'||split?.kind==='shadow'){
      if(!allied(a)||life!==a.life)continue
      const hit=splitHit(g,a,v,split,due,still,horizon)
      if(hit)hits.push({...hit,order})
      continue
    }
    if(!still)continue
    if(split?.kind==='gao'){
      if(allied(a)&&life===a.life)strikeHit(g,v,split.strike,horizon,hits,true,order)
      continue
    }
    if(field){
      if(!fixedField(field)||!allied(field.u)||!activeField(field))continue
      const at=field.times[scan]
      if(enemyDistance(field.u,v,field,field.radius,at)<0)continue
      const first=nextScan(v,field)
      if(scan<first||(scan-first)%field.stride)continue
      if(at>horizon+1e-8)continue
      hits.push({u:field.u,at,order,power:field.power,magic:true,secondary:!!field.item,
        name:field.item||(field.slot?'Storm':'Arrows')})
    }else if(zone?.strike&&(zone.kind==='afterglow'||zone.kind==='prison')){
      const {u:a,power,life}=zone.strike
      if(!allied(a)||life!=null&&life!==a.life)continue
      const at=impactTime(g.time,due-g.time)
      if(enemyDistance(a,v,zone,zone.radius,at)<0)continue
      const prison=zone.kind==='prison'
      hits.push({u:a,at,order,power:power(v),magic:true,prison,name:prison?'Prison':'Afterglow'})
    }
  }
  if(movingAway){
    campWaves(g,u,v,horizon,hits,hits,homing)
    return hits.sort((a,b)=>a.at-b.at||(a.phase??0)-(b.phase??0))
  }
  const spells=[]
  campWaves(g,u,v,horizon,hits,spells,homing,g.oakBolts.filter(follows))
  // Only released basics persist through an interrupt. Each round
  // remembers what it pierced, even during a later swing by the same hero.
  for(const p of g.feathers){
    if(!p.seen||p.hand||!follows(p))continue
    if(!inSight(g,p,u.team,u))continue
    const at=pierceHit(g,p,v,featherWait)?.at
    if(at==null||at>horizon||uncertainBasic(p,at))continue
    hits.push({u:p.u,at,power:p.damage,magic:true,basic:true,name:'Feathers'})
  }
  hits.push(...spells)
  for(const p of g.strafes){
    if(!follows(p))continue
    const at=pierceHit(g,p,v,roundWait)?.at
    if(at==null||at>horizon||uncertainBasic(p,at))continue
    const center={x:p.start.x+p.v.x*p.distance,y:p.start.y+p.v.y*p.distance}
    if(inSight(g,center,u.team,u))
      hits.push({u:p.u,at,power:strafePower(p,v),magic:false,basic:true,name:'Strafe'})
  }
  if(still)for(const b of g.bombs){
    if(b.at>horizon+1e-8||!allied(b.u)||b.kind!=='grenade'&&b.kind!=='air')continue
    const at=impactTime(g.time,b.at-g.time)
    if(enemyDistance(b.u,v,b.center,bombRadius(b.kind),at)<0)continue
    hits.push({u:b.u,at,power:b.damage,magic:false,phase:2,name:b.kind==='air'?'Air Support':'Grenade'})
  }
  // A queued bounce competes with existing ground fields in registration
  // order. New links follow those jobs. All other ties retain phase order.
  return hits.sort((a,b)=>a.at-b.at||(a.phase??0)-(b.phase??0)||(a.order!=null&&b.order!=null?a.order-b.order:0))
}
