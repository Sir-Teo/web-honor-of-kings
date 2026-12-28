import {barrageReady,barrageRounds} from './luban.js'
import {attackHits,canSpread,contactOrigin,spreadsOnHit} from './counter-contacts.js'
import {targetable} from './targeting.js'
import {dist} from './kits.js'
import {steerBefore} from './ground-danger.js'
import {attackRate,basicDeadline} from './attack-speed.js'
import {boltDelay,rangedTiming} from './ranged.js'
import {structure} from './melee-area.js'
import {rangedTimes} from './ranged-preview.js'
import {swingInReach} from './melee.js'
import {canVolley} from './hou-yi.js'
import {volleyReady} from './bow-preview.js'
import {piercing} from './attack-contacts.js'
import {pierceAt} from './pierce-preview.js'
import {thunderArrival} from './thunder-preview.js'
import {impactTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'
import {flightPositions,recallTick} from './wukong.js'
import {punchReach,thunderImpact} from './devara.js'

export function covered(g,d){
  return g.units.some(m=>m.kind==='minion'&&m.team!==d.team&&m.hp>0&&dist(d,m)<=d.range)
}

// A defense can switch off a minion, but not another hero. Use the
// attacker's position at contact, including lunges across the perimeter.
export function drawsFire(d,from,v,position=v){
  return d.hp>0&&d.team===v.team&&!d.focus?.hero&&dist(d,position)<=d.range&&dist(d,from)<=d.range
}

// The tower checks the attacker at damage time. Walking resumes after
// the last hand release, even when the projectile is still in flight.
function positionAtHit(g,u,v,at){
  const {time:t,input}=g,id=u.hero.id
  if(g.player!==u||g.botPlayer||g.replay||!(input.move.x||input.move.y)||
     id===112&&barrageReady(u,t))return contactOrigin(g,u,v,at)
  if(id===538)return steerBefore(g,u,at)
  if(!rangedTiming[id]&&id!==537)return contactOrigin(g,u,v,at)
  const rate=attackRate(u,t)
  const delay=id===537?thunderImpact(u,v,t,rate,0).delay:
    id===174&&u.nextBolt>t&&!structure(v)?boltDelay:rangedTiming[id].release/(1000*rate)
  return steerBefore(g,u,at,t+delay)
}

// A manual forecast starts between ticks. An idle attack is evaluated
// inside the movement pass, possibly before the defender's current step.
export function defensePath(g,u,lead=g.settings.leadAim,start=g.time){
  const point=flightPositions(g,lead&&stridePositions(g,u))
  // An earlier primary can supply the third stack before the queued
  // attack. Share the ring preview's check without changing the archer.
  const loaded=u.hero.id===169&&u.multi>start&&start>g.time&&!canVolley(u,start)&&volleyReady(g,u,start,point)
  const actor=loaded?Object.assign(Object.create(u),{chastise:3,chastiseUntil:Infinity}):u
  // A stationary target can put a moving bystander in the line of fire.
  const moving=e=>e.hero&&(e.nimbus||lead&&point(e,g.time+2/tickRate)!==e)
  let crossing
  function tracks(v){
    // A moving soldier can win one of the two extra Volley locks.
    if(moving(v)||canVolley(actor,start)||canVolley(u,g.time))return true
    if(!piercing(u,start)&&!spreadsOnHit(u,start))return false
    return crossing??=g.heroes.some(e=>e.team!==u.team&&e.hp&&(lead||e.nimbus)&&!g.concealed(e,u.team)&&moving(e))
  }
  return {point,tracks,clock:g,actor}
}

function movingContacts(g,u,v,aim,path){
  const t=g.time,id=u.hero.id,{point,clock}=path
  if(piercing(u,t)){
    const lane=pierceAt(g,u,v,t,point,{clock})
    return {contacts:lane.hits,point:lane.point}
  }
  if(rangedTiming[id]){
    // Bound work if a very fast runner outpaces the shot. Outside the
    // prediction window retain the ordinary contact estimate.
    const until=v.nimbus?recallTick(v,clock.time):t+2
    const at=rangedTimes(g,u,v,t,aim,until,point,true)
    if(at.every(time=>time!=null))return {contacts:[{target:v,at}],point}
    if(v.nimbus)return {contacts:at[0]!=null?[{target:v,at}]:[],point}
    return
  }
  if(id===537){
    const {melee,delay}=thunderImpact(u,aim,t,attackRate(u,t),0)
    if(melee){
      const at=impactTime(t,delay)
      if(dist(u,point(v,at))>punchReach(u.thunderHit>t))return {contacts:[]}
    }else if(!(u.thunderHit>t||u.legacyUntil>t)){
      const at=thunderArrival(g,u,v,t+delay,point)
      return {aim,contacts:[{target:v,at:[at]}]}
    }
  }
  return {aim,point}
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
  if(gap>g.attackReach(u))return
  const nearby=h=>h.hp&&h.team===d.team&&(point||dist(d,h)<=d.range)&&!g.concealed(h,u.team)
  if(!g.heroes.some(nearby))return
  const forecast=path&&movingContacts(g,u,v,aim,path)
  if(forecast?.point)forecast.observedAt=path.clock.time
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
      const from=plan?.origin??positionAtHit(g,u,aim,at)??u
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
  scene.player=Object.assign(Object.create(u),{nextBolt:Infinity})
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
      if(provokesDefense(g,u,v,d))return d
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
