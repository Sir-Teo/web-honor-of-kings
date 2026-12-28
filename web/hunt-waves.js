import {thunderFlight,thunderZones} from './thunder-flight.js'
import {marchPreview} from './march-preview.js'
import {vanguardSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'
import {advanceDaji,charmDuration,repeatHeart} from './daji.js'
import {controlDuration} from './boots.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {enemyDistance,targetable} from './targeting.js'
import {inSight} from './vision.js'
import {leashRemaining} from './jungle.js'
import {shroudGuardEnd} from './wukong.js'

const dt=1/tickRate

// Follow only released waves and hearts with a committed target. The
// first hit can pull a pack into or out of the next sweep.
export function campWaves(g,u,v,horizon,waves,hits,homing){
  if(v===g.falcon)return
  const lightning=g.thunderWaves.length||g.shots.some(s=>s.thunder)||g.queue.some(j=>j.fn.echo)
  if(!lightning&&!g.dajiShots.length)return
  const pack=v.wild?.pack??[v]
  const shots=g.dajiShots.filter(p=>!p.drawing&&p.u.team===u.team&&!p.u.retired&&
    (p.target?pack.includes(p.target):!p.struck.has(v))&&inSight(g,p,u.team,u))
  const zones=[],seconds=horizon-g.time
  const travel=e=>e.kind==='minion'?seconds*(e.flight?flightSpeed:vanguardSpeed):e.buff?seconds*(e.speed||0):0
  let plan=lightning?thunderZones(g,u.team,zones,travel,pack):null
  const near=e=>zones.some(z=>dist(e,z.center)<=z.radius+travel(e)+1e-8)
  if(plan&&!pack.some(near))plan=null
  if(!shots.length&&!plan)return
  let bodies=new Map()
  for(const m of pack){
    if(!m.hp||m.returning||g.concealed(m,u.team))continue
    const a=m.aggro
    if(a&&g.concealed(a,u.team))continue
    bodies.set(m,Object.assign(Object.create(m),{route:m.route?.slice()}))
  }
  const target=bodies.get(v)
  if(!target)return
  const members=[...bodies.values()]
  const sim=Object.create(g)
  let march,thunder
  const schedule=new Map()
  if(plan){
    plan.bolts=plan.bolts.filter(({s})=>inSight(g,s,u.team,u))
    // Include possible relays in spawn order. Only pack members can
    // draw this camp, even when the bolt is aimed at another unit.
    if(plan.arcs.length||plan.bolts.some(({s})=>s.legacy)){
      const visible=g.units.filter(e=>bodies.has(e)||!pack.includes(e)&&e.team!==u.team&&e.hp&&
        !e.retired&&!e.returning&&e.kind!=='base'&&e.kind!=='tower'&&near(e)&&!g.concealed(e,u.team))
      const moving=visible.filter(e=>e.kind==='minion'&&e.lane!=null&&(e.speed||e.flight||e.squad))
      if(moving.length)march=marchPreview(g,moving,u.team,Math.ceil(seconds*tickRate))
      bodies=new Map(visible.map(e=>[e,bodies.get(e)??march?.copies.get(e)??Object.create(e)]))
    }
    thunder=thunderFlight(g,plan,sim,bodies,(a,b,power,kind,{seq,echo,magic=true,basic,order})=>{
      if(!members.includes(b))return
      for(const m of members)m.aggro=a
      if(b!==target)return
      const at=sim.time
      if(seq!=null&&!echo){
        // The primary's two damage parts share one shot and one clock.
        if(basic)homing.push({at,seq,s:g.shots[seq]})
        return
      }
      const hit={u:a,at,magic,power,secondary:true,name:kind==='wave'?'Wish':'Echo',echo,seq,order}
      if(seq==null)waves.push(hit)
      else homing.push(hit)
    })
  }
  sim.effect=()=>({})
  const units=[...bodies.values()]
  sim.enemies=(a,r,origin)=>units.filter(m=>enemyDistance(a,m,origin,r,sim.time)>=0)
  sim.dajiShots=[]
  for(const p of shots){
    if(p.target&&!bodies.has(p.target))continue
    const struck=new Set(Array.from(p.struck,m=>bodies.get(m)))
    sim.dajiShots.push({...p,target:bodies.get(p.target),struck,impact(m){
      if(!p.i)struck.add(m)
      const at=sim.time
      if(m.invulnerable>at)return
      if(m===target&&!(p.u.fury>at)){
        const repeat=p.i===2&&(p.struck.has(v)||hits.some(h=>h.daji?.struck===p.struck))
        hits.push({u:p.u,at,daji:p,power:p.power,minimum:repeat?p.power*repeatHeart:p.power,
          magic:true,name:p.u.hero.skills[p.i][0]})
      }
      if(m.shroud>at){
        m.shroud=0
        m.invulnerable=shroudGuardEnd(at)
        return
      }
      if(p.i===1&&!(m.indomitable>at))
        m.stun=Math.max(m.stun,advanceTime(at,charmDuration*controlDuration(m,at)))
      if(members.includes(m))for(const member of members)member.aggro=p.u
    }})
  }
  for(let n=1;sim.dajiShots.length||thunder?.pending();n++){
    sim.time=advanceTime(g.time,n*dt)
    if(sim.time>horizon+1e-8)break
    if(march&&n>1)march.step(n-1)
    thunder?.queued()
    thunder?.wave()
    if(sim.dajiShots.length)advanceDaji(sim,dt)
    thunder?.fly(schedule,n)
    for(const shot of schedule.get(n)??[])shot.land()
    for(const m of members){
      const a=m.aggro
      if(!a||m.boss||m.sideObjective)continue
      if(leashRemaining(m)<0)return
      if(m.monsterStrike&&m.monsterStrike.at>=sim.time&&!(m.stun>sim.time))continue
      if(!(m.stun>sim.time)&&targetable(a,sim.time)&&dist(m,a)>m.range)sim.walkTo(m,a,dt)
    }
  }
}
