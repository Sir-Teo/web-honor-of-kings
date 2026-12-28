import {campQiao,qiaoFlight} from './qiao-forecast.js'
import {thunderFlight,thunderZones} from './thunder-flight.js'
import {marchPreview} from './march-preview.js'
import {vanguardSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'
import {advanceFire,copyFlames,addBurning,cinderPulses} from './angela.js'
import {cinderPath} from './angela-path.js'
import {advanceDaji,charmDuration,repeatHeart} from './daji.js'
import {controlDuration} from './boots.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {enemyDistance,targetable} from './targeting.js'
import {inSight} from './vision.js'
import {leashRemaining} from './jungle.js'
import {shroudGuardEnd} from './wukong.js'

const dt=1/tickRate

// Follow only committed spells. The first hit can pull a pack into or out of the next sweep.
export function campWaves(g,u,v,horizon,waves,hits,homing){
  if(v===g.falcon)return
  const lightning=g.thunderWaves.length||g.shots.some(s=>s.thunder)||g.queue.some(j=>j.fn.echo)
  const hasQiao=g.heroes.some(a=>a.fan?.x!=null)||g.queue.some(j=>j.fn.breeze?.strike||j.fn.meteor)
  if(!lightning&&!hasQiao&&!g.dajiShots.length&&!g.fireballs.length&&!g.cinders.length)return
  const pack=v.wild?.pack??[v]
  const shots=g.dajiShots.filter(p=>!p.drawing&&p.u.team===u.team&&!p.u.retired&&
    (p.target?pack.includes(p.target):!p.struck.has(v))&&inSight(g,p,u.team,u))
  const zones=[],seconds=horizon-g.time
  const travel=e=>e.kind==='minion'?seconds*(e.flight?flightSpeed:vanguardSpeed):e.buff?seconds*(e.speed||0):0
  let plan=lightning?thunderZones(g,u.team,zones,travel,pack):null
  const near=e=>zones.some(z=>dist(e,z.center)<=z.radius+travel(e)+1e-8)
  if(plan&&!pack.some(near))plan=null
  const drift=seconds*cinderPath.drift
  const include=(center,radius,a=center.u)=>{
    if(a.team!==u.team||a.retired||!pack.some(m=>dist(center,m)<=radius+travel(m)+1e-8)||
       !inSight(g,center,u.team,u))return false
    zones.push({center,radius})
    return true
  }
  const flames=g.fireballs.filter(p=>p.launched&&include(p,Math.hypot(p.left+p.front,p.width)+
    (p.slot?cinderPath.radius+drift:0)))
  const vortices=g.cinders.filter(c=>c.ticks<cinderPulses&&include(c,c.radius+drift))
  const qiaoPlan=hasQiao?campQiao(g,pack,horizon,include):null
  if(!shots.length&&!plan&&!flames.length&&!vortices.length&&!qiaoPlan)return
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
  if(plan)plan.bolts=plan.bolts.filter(({s})=>inSight(g,s,u.team,u))
  // Preserve spawn order across relays and interceptors. Fireballs
  // stop at a hero, Cinders on the first body. A soldier can reduce
  // fan damage on both passes.
  const includeMinions=qiaoPlan?.fans.length||flames.some(p=>p.slot)||plan&&(plan.arcs.length||plan.bolts.some(({s})=>s.legacy))
  if(flames.length||includeMinions){
    const visible=g.units.filter(e=>bodies.has(e)||(includeMinions||e.hero)&&!pack.includes(e)&&e.team!==u.team&&e.hp&&
      !e.retired&&!e.returning&&e.kind!=='base'&&e.kind!=='tower'&&near(e)&&!g.concealed(e,u.team))
    const moving=visible.filter(e=>e.kind==='minion'&&e.lane!=null&&(e.speed||e.flight||e.squad))
    if(moving.length)march=marchPreview(g,moving,u.team,Math.ceil(seconds*tickRate))
    // March keeps heroes as live, read-only targets. Only its soldiers
    // can safely receive a projected stun, slow or Burning stack.
    bodies=new Map(visible.map(e=>{
      const soldier=e.kind==='minion'?march?.copies.get(e):null
      return [e,bodies.get(e)??soldier??Object.create(e)]
    }))
  }
  if(plan){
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
  function spellLands(m,a,stun,at){
    if(m.shroud>at){
      m.shroud=0
      m.invulnerable=shroudGuardEnd(at)
      return false
    }
    if(stun&&!(m.indomitable>at))m.stun=Math.max(m.stun,advanceTime(at,stun*controlDuration(m,at)))
    if(members.includes(m))for(const member of members)member.aggro=a
    return true
  }
  const qiao=qiaoPlan&&qiaoFlight(g,qiaoPlan,sim,bodies,target,waves,spellLands)
  const flameHit=p=>(m,mult,stun,slow,pure,power)=>{
    const at=sim.time
    if(m.invulnerable>at)return false
    const landed=spellLands(m,p.u,stun,at)
    // Bots can rely on a single base hit from a released lane or an
    // existing field. A flying orb can still open on a different body.
    const minimum=power
    if(landed)power+=addBurning(m,at,p.burn)
    if(m===target&&!(p.u.fury>at))hits.push({u:p.u,at,fire:true,orb:p.slot===1,minimum,power,magic:true,
      name:p.struck?'Fireballs':'Cinders'})
    return landed
  }
  copyFlames(sim,flames,vortices,bodies,flameHit)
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
      spellLands(m,p.u,p.i===1?charmDuration:0,at)
    }})
  }
  for(let n=1;sim.dajiShots.length||sim.fireballs.length||sim.cinders.length||qiao?.pending()||thunder?.pending();n++){
    sim.time=advanceTime(g.time,n*dt)
    if(sim.time>horizon+1e-8)break
    if(march&&n>1)march.step(n-1)
    thunder?.queued()
    qiao?.advance()
    thunder?.wave()
    if(sim.fireballs.length||sim.cinders.length)advanceFire(sim,dt)
    if(sim.dajiShots.length)advanceDaji(sim,dt)
    thunder?.fly(schedule,n)
    for(const shot of schedule.get(n)??[])shot.land()
    qiao?.walk(members)
    for(const m of members){
      const a=m.aggro
      if(!a||m.returning||m.boss||m.sideObjective)continue
      if(leashRemaining(m)<0){
        // A cub can reset while the adult stays inside the same vortex.
        if(m===target)return
        m.returning=true
        continue
      }
      if(m.monsterStrike&&m.monsterStrike.at>=sim.time&&!(m.stun>sim.time))continue
      if(!(m.stun>sim.time)&&targetable(a,sim.time)&&dist(m,a)>m.range)sim.walkTo(m,a,dt)
    }
  }
}
