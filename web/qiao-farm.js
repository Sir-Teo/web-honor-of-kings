import {advanceFan,sweepWind} from './xiao-qiao.js'
import {fanFront,fanSpeed,windLaunch} from './qiao-timing.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {marchPreview} from './march-preview.js'
import {steering,steeringPath} from './ground-steering.js'
import {vanguardSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'
import {minionMagicDamage} from './strikes.js'
import {shroudGuardEnd} from './wukong.js'
import {dist} from './kits.js'

const releasedFan=(a,team)=>a.team===team&&a.hp&&!a.retired&&a.fan?.x!=null
const releasedWind=(w,team)=>w.kind==='breeze'&&w.strike?.u.team===team&&!w.strike.u.retired
const cacheKey=Symbol('Xiao Qiao lane contacts')

export function pendingQiao(g,team){
  return g.heroes.some(a=>releasedFan(a,team))||g.warnings.some(w=>releasedWind(w,team))
}

// Trace the whole visible group once per HUD draw. An earlier contact
// can stop a soldier in the wind, remove it from the return sweep or
// reduce the damage of a later hit on a different soldier.
export function qiaoContacts(g,team,limit,previews){
  const cached=previews?.get(cacheKey)
  if(cached?.team===team&&cached.limit>=limit)return cached.contacts
  const contacts=new Map()
  previews?.set(cacheKey,{team,limit,contacts})
  const fans=g.heroes.filter(a=>releasedFan(a,team))
  const winds=g.warnings.filter(w=>releasedWind(w,team)&&w.at<=g.time+limit/tickRate+1e-8)
  const seconds=limit/tickRate
  const visible=g.units.filter(e=>{
    if(!e.hp||e.team===team||e.retired||e.returning||e.kind==='base'||e.kind==='tower')return false
    const reach=e.kind==='minion'?seconds*(e.flight?flightSpeed:vanguardSpeed):0
    return (winds.some(w=>dist(e,w)<=w.radius+reach+1e-8)||
      fans.some(a=>dist(e,a.fan)<=reach+fanSpeed*seconds+Math.hypot(fanFront,a.fan.width)+1e-8))&&
      !g.concealed(e,team)
  })
  if(!visible.some(e=>e.kind==='minion'))return contacts
  const lead=g.laneCount>=0?0:1
  const moving=visible.filter(e=>e.kind==='minion'&&e.lane!=null&&(e.speed||e.flight||e.squad))
  const march=moving.length?marchPreview(g,moving,team,limit-lead):null
  const bodies=new Map()
  const units=visible.map(e=>{
    const body=e.kind==='minion'&&march?.copies.has(e)?march.copies.get(e):Object.create(e)
    body.original=e
    bodies.set(e,body)
    return body
  })
  const visits=seen=>new Set(Array.from(seen??[],e=>bodies.get(e)))
  const frame={time:g.time,enemies(a,r,p){
    return units.filter(e=>enemyDistance(a,e,p,r,this.time)>=0)
  }}
  let tick
  function hit(a,b,power,wind,point=a){
    const at=frame.time,m=b.original
    if(b.invulnerable>at)return false
    if(b.shroud>at){
      b.shroud=0
      b.invulnerable=shroudGuardEnd(at)
      return false
    }
    if(m.kind==='minion'&&!m.teleportGuards&&!g.practice?.guard.has(m)){
      if(wind&&!(b.indomitable>at))b.stun=Math.max(b.stun,advanceTime(at,windLaunch))
      b.hp=Math.max(0,b.hp-minionMagicDamage(g,a,m,power,at,b.hp,point))
      if(!contacts.has(m))contacts.set(m,[])
      contacts.get(m).push({a,tick,wind,power,point})
    }
    return true
  }
  const fields=winds.map(w=>({w,seen:visits(w.struck),last:impactTime(g.time,w.lastScan-g.time)}))
  const lastWind=Math.max(0,...fields.map(f=>f.last))
  const throws=fans.map(a=>{
    const caster=Object.create(a)
    caster.fan={...a.fan,seen:visits(a.fan.seen),hit:(b,m,stun,slow,pure,power)=>hit(a,b,power,false,{x:caster.x,y:caster.y})}
    return {caster,walk:steering(g,a)&&steeringPath(g,a)}
  })
  // In a bot or player decision the current walk is still outstanding.
  // Queued winds resolve before both sweeps, then the wave moves.
  for(tick=1;tick<=limit;tick++){
    frame.time=advanceTime(g.time,tick/tickRate)
    if(frame.time>lastWind&&!throws.some(t=>t.caster.fan))break
    if(march&&tick>lead)march.step(tick-1)
    for(const {w,seen,last} of fields){
      if(frame.time+1e-8<w.at||frame.time>last)continue
      const {u,power}=w.strike
      sweepWind(frame,u,w,w.radius,seen,b=>hit(u,b,power(),true))
    }
    for(const {caster,walk} of throws){
      if(!caster.fan)continue
      if(walk)Object.assign(caster,walk(frame.time))
      advanceFan(frame,caster,1/tickRate)
    }
  }
  return contacts
}
