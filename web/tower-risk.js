import {fork} from './unit.js'
import {attackBoundary} from './attack-limits.js'
import {stormForecast,firstStorm} from './storm-forecast.js'
import {barrageReady,barrageRounds} from './luban.js'
import {attackHits,canSpread} from './counter-contacts.js'
import {targetable} from './targeting.js'
import {dist} from './kits.js'
import {basicDeadline} from './attack-speed.js'
import {structure} from './melee-area.js'
import {trackedSwing} from './swing-preview.js'
import {swingInReach} from './melee.js'
import {impactTime,tickRate} from './match-clock.js'
import {defensePath,movingContacts,positionAtHit} from './attack-forecast.js'

export function covered(g,d){
  return g.units.some(m=>m.kind==='minion'&&m.team!==d.team&&m.hp>0&&dist(d,m)<=d.range)
}

// A defense can switch off a minion, but not another hero. Use the
// attacker's position at contact, including lunges across the perimeter.
export function drawsFire(d,from,v,position=v){
  return d.hp>0&&d.team===v.team&&!d.focus?.hero&&dist(d,position)<=d.range&&dist(d,from)<=d.range
}

// Automatic lightning transfers focus before the final walk. A visible
// soldier or camp can spend the pulse before a defender enters the ring.
export function stormLock(g,u,d,ticks){
  if(!(u.stormUntil>g.time)||d.focus?.hero||!targetable(u,g.time)&&u.untargetableUntil>g.time+ticks/tickRate)return
  const storm=stormForecast(g,u,ticks)
  if(!storm)return
  return firstStorm(g,storm,ticks,u.team,(v,from,p,at)=>
    v.hero&&targetable(u,at)&&!(v.invulnerable>at||v.teleportGuards||g.practice?.guard.has(v))&&
    drawsFire(d,from,v,p))
}

// Manual taps can follow the marked hero through windup and flight.
// Preserve victim identity for guards, splash effects and visibility.
export function provokesDefense(g,u,v,d,path){
  const t=g.time,point=path?.point
  if(!v?.hp||!u.hp||v.team===u.team||!d.hp||d.team===u.team||d.focus?.hero||
     !v.hero&&!canSpread(u,t)||!targetable(v,t))return
  if(g.concealed(v,u.team))return
  const aim=point?point(v,t):v
  const gap=dist(u,aim)
  if(gap>attackBoundary(g.attackReach(u)))return
  const nearby=h=>h.hp&&h.team===d.team&&(point||dist(d,h)<=d.range)&&!g.concealed(h,u.team)
  if(!g.heroes.some(nearby))return
  const forecast=path&&movingContacts(g,u,v,aim,path)
  const {targets,plan}=attackHits(g,u,v,gap,nearby,forecast)
  // An ordinary weapon swing that misses its lock never applies the
  // secondary arc either. Use the same reach tolerance as meleeReady.
  if(point&&(plan?.kind==='arc'||plan?.kind==='hammer')){
    const at=targets.values().next().value?.[0]?.at
    if(at!=null&&!swingInReach(plan,plan.origin??positionAtHit(g,u,aim,at),point(v,at)))return
  }
  const positionAt=forecast?.point??point
  for(const [target,hits] of targets){
    if(!target.hero||!nearby(target))continue
    for(const hit of hits){
      const at=hit.at
      if(!targetable(u,at)||!targetable(target,at)||target.invulnerable>at||
        target.immune>at&&!hit.magic&&!hit.pure)continue
      const from=hit.attackPoint??plan?.origin??positionAtHit(g,u,aim,at)??u
      const position=hit.position??positionAt?.(target,at)
      if(drawsFire(d,from,target,position))return target
    }
  }
}

// An unprimed Dryad bolt can still trigger at random. Check both
// release schedules for the warning without sampling the combat RNG.
export function tapProvokesDefense(g,u,v,d,path){
  if(provokesDefense(g,u,v,d,path))return true
  if(u.hero.id!==174||u.nextBolt>g.time||structure(v))return false
  const scene=Object.create(g)
  scene.player=Object.assign(fork(u),{nextBolt:Infinity})
  return !!provokesDefense(scene,scene.player,v,d,path)
}

// A green targeting line is safe only until a basic hits a defender.
// Include an incoming wave before the defense acquires its first target.
export function canLoseCover(g,u,d,steering=false){
  const t=g.time
  if(!d.hp||d.team===u.team||d.focus?.hero||d.stun>t)return false
  const mobile=u.hero?.id===112&&barrageReady(u,t)&&barrageRounds(g,u)===1
  const step=steering||u.charge>t||u.empowered>t||mobile?g.attackReach(u):0
  return Math.abs(d.x-u.x)<=d.range+step&&Math.abs(d.y-u.y)<=d.range+step&&covered(g,d)
}

export function losesCover(g,u,v){
  const pending=u.hero.id===169&&u.multi>g.time&&g.nextWalker==null&&g.shots.length
  if(!v?.hp||!v.hero&&!canSpread(u,g.time)&&!pending)return
  let scene,flight,lead
  for(const d of g.defenses){
    if(!canLoseCover(g,u,d))continue
    if(u!==g.player||g.botPlayer){
      if(trackedSwing(u,g.time)&&g.heroes.some(e=>e.team!==u.team&&e.nimbus))
        flight??=defensePath(g,u,false)
      if(provokesDefense(g,u,v,d,flight?.tracks(v)?flight:undefined))return d
      continue
    }
    // Walkers can stop immediately. A rider keeps flying even with
    // walking lead off. Check both outcomes before spending cover.
    if(!scene){
      const time=impactTime(g.time,basicDeadline(u)-g.time)
      scene=g.nextWalker==null?Object.assign(Object.create(g),{time}):g
    }
    flight??=defensePath(g,u,false,scene.time)
    const ride=flight.tracks(v)
    if(ride?tapProvokesDefense(scene,flight.actor,v,d,flight):provokesDefense(g,u,v,d))return d
    if(!g.settings.leadAim)continue
    lead??=defensePath(g,u,true,scene.time)
    if(lead.tracks(v)&&tapProvokesDefense(scene,lead.actor,v,d,lead))return d
  }
}
