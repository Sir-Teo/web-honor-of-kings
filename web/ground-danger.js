import {magmaScale,magmaSlow} from './lian-po.js'
import {excaliburImpact} from './excalibur-danger.js'
import {fountains,fountainRadius} from './assets/terrain/fountain.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {crossesRing,distanceOut} from './ground-route.js'
import {covered} from './structures.js'
import {inSight,visibleWarning} from './vision.js'
import {visibleField,fieldContact,cudgelLabel} from './pulse-fields.js'
import {dangerGap,dangerSources} from './river-attacks.js'
import {speedToward,walkTime} from './movement.js'
import {walkGround} from './ground-motion.js'
import {swingWalkTime} from './attack-motion.js'
import {dreadProtected} from './volley-danger.js'
import {advanceTime,impactTime,tickRate,impactCountdown} from './match-clock.js'

const names={dread:'Fear',impact:'Impact',prison:'Prison',breeze:'Breeze',landing:'Lu Bu',judgment:'Judgment',
  magma:'Magma Slam',slam:'Slam',afterglow:'Afterglow',grenade:'Grenade',air:'Air Support',timeLapse:'Time Lapse'}

// Time Lapse is harmless between hits. Keep fighting until there is
// time for one center-to-edge crossing plus a small turning margin.
export function imminent(g,u,w){
  if(w.kind!=='timeLapse')return true
  const start=u.lapseSlow>g.time?u.lapseSlow:g.time
  return w.at-start<=.4+w.radius/speedToward(g,u,w,true,start)
}

// A scripted displacement changes the origin. Wait for its landing.
export function walkLocked(g,u){
  const t=g.time
  return u.teleport||u.beam>t||u.windup||u.moonUntil>t||u.lightningDash||u.dianMotion||u.excalibur||
    u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.leap||u.mechJump||u.quake||
    u.hammerDash||u.halberd||u.vault||u.oak||u.tremor||u.magma||u.star?.returnAt>t||g.portal.channel?.u===u
}

export function walkStep(g,u,v,t,dt){
  if(u.shotReady>t||u.fearUntil>t)return 0
  // A release partway through this tick leaves only the remainder to walk.
  const step=walkTime(u,t,u.shotReady?Math.min(dt,t-u.shotReady):dt)
  return swingWalkTime(u,t,step)*g.walkSpeed(u,v,t)
}

// Attacks and queued hits resolve before the steering step on their tick.
// Keep the preview off the live unit, including its facing and run cycle.
export function steerBefore(g,u,until,resume=g.time){
  const pos={x:u.x,y:u.y},move=g.input.move
  const ticks=Math.ceil((until-g.time-1e-8)*tickRate)
  for(let i=1;i<ticks;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(at>resume)walkGround(pos,move,walkStep(g,u,move,at,Math.min(at-resume,1/tickRate)))
  }
  return pos
}

// Damage resolves before walking. A bot can use the current step. A
// player responding to the rendered frame first moves on the next one.
export function walkBudget(g,u,v,at,dt,zone){
  let distance=0,walker=u
  const m=zone?.magma,rate=m&&magmaSlow(m.rank)
  const ticks=Math.round((at-g.time)*tickRate)
  for(let i=dt?0:1;i<ticks;i++){
    const t=advanceTime(g.time,i/tickRate)
    // The first slow scan may still be pending on the cast frame.
    // A protected hero can cross the rim before protection wears off.
    if(m&&i&&walker===u&&!(u.invulnerable>t||u.indomitable>t||u.untargetableUntil>t)&&
       !(u.slamSlow>t&&u.slamRate>rate)&&
       Math.hypot(u.x+v.x*distance-m.x,u.y+v.y*distance-m.y)<=zone.radius)
      walker=Object.assign(Object.create(u),{slamRate:rate,slamSlow:m.end})
    distance+=walkStep(g,walker,v,t,i?1/tickRate:dt)
  }
  return distance
}

// Reject chords through a second hazard even if the endpoint is safe.
// If already inside both, allow a path that moves away from both centers.
function enters(u,end,v,circle,range){
  const x=u.x-circle.x,y=u.y-circle.y
  if(x*x+y*y<=range*range)return x*v.x+y*v.y<0
  return crossesRing(u,end,{x:circle.x,y:circle.y,range})
}

export function unsafeWalk(g,u,w,v,end,bot,escaping){
  return enters(u,end,v,fountains[1-u.team],fountainRadius)||
    g.defenses.some(d=>d!==w&&d.team!==u.team&&d.hp&&!(d.stun>g.time)&&
      enters(u,end,v,d,d.range)&&!escaping?.includes(d)&&(!bot||!covered(g,d)))||
    g.warnings.some(z=>z!==w&&z.team!==u.team&&visibleWarning(g,z,u)&&enters(u,end,v,z,z.radius))||
    g.pulseFields.some(f=>visibleField(g,u,f)&&enters(u,end,v,f,f.radius))||
    dangerSources(g).some(b=>b.hp&&b.impact&&b.impact!==w&&!b.impact.hit&&b.impact.at>=g.time&&
      dangerGap(end,b.impact)<=.3&&inSight(g,b.impact,u.team,u))
}

export function groundExit(g,u,w,at,dt){
  const t=g.time
  if(walkLocked(g,u))return
  const gap=dist(u,w),edges=[w.radius??w.range]
  if(w.magma){
    const scale=magmaScale(gap)
    if(scale>1)edges.push(w.middle)
    if(scale===2)edges.push(w.inner)
  }else if(gap<=w.inner)edges.push(w.inner)
  const away=gap<.01?Math.atan2(u.spawn.y-u.y,u.spawn.x-u.x):Math.atan2(u.y-w.y,u.x-w.x)
  // Gao's pursuit and crossing a slow field depend on direction.
  const pending=w.magma&&!(u.slamSlow>=w.magma.end&&u.slamRate>=magmaSlow(w.magma.rank))
  const reach=u.hero.id===153||pending?null:walkBudget(g,u,u.face,at,dt)
  if(reach!=null&&reach<=Math.max(0,edges.at(-1)-gap)+1e-8)return
  let best=Infinity,exit
  for(let i=0;i<24;i++){
    const angle=away+i*Math.PI/12
    const v={x:Math.cos(angle),y:Math.sin(angle)}
    const budget=reach??walkBudget(g,u,v,at,dt,w)
    // Prefer a complete dodge. Leaving the bonus circle can still
    // help when the outer edge is too far away or behind a wall.
    for(let tier=0;tier<edges.length;tier++){
      const distance=distanceOut(u,v,w,edges[tier])
      if(distance+1e-8>=budget)continue
      v.d=Math.min(distance+.28,budget)
      // A tower can acquire on any step. Probe the full held direction
      // through its firing tick, including overshoot into an adjacent ring.
      const probe=w.kind==='tower'||w.kind==='base'?budget:v.d
      const end={x:u.x+v.x*probe,y:u.y+v.y*probe}
      const cost=tier*10+distance/budget+.003*dist(end,u.spawn)
      if(cost>=best||!clearLine(u,end)||unsafeWalk(g,u,w,v,end,!!dt))continue
      best=cost
      exit={...v,partial:tier>0}
      if(w.magma&&tier)exit.scale=magmaScale(dist(end,w))
      break
    }
  }
  return exit
}

export const warningRadius=w=>w.kind==='timeLapse'?w.radius+1e-8:w.radius

export function groundProtected(u,w,at){
  return w.kind==='magma'?(u.immune>at||u.shroud>at):w.kind==='timeLapse'&&u.shroud>at
}

function groundContact(g,u,w){
  const t=g.time
  if(w.team===u.team||w.struck?.has(u)||!(w.at>t+1e-8)||!visibleWarning(g,w,u)||
    w.strike?.life!=null&&w.strike.u.life!==w.strike.life)return
  const at=impactTime(t,w.at-t)
  if(groundProtected(u,w,at)||w.kind==='dread'&&u.indomitable>at)return
  if(!(u.untargetableUntil>at||u.invulnerable>at))return at
}

function exposedToFear(g,u,zone,at){
  return dist(u,zone)<=zone.radius&&!(u.recall&&u.recall<at-1e-8)&&!dreadProtected(g,u,at)
}

export function groundWarning(g,flashing=false){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
    g.practice?.guard.has(u)||u.teleportGuards)return
  let first,landing
  for(const enemy of g.heroes){
    if(!enemy.excalibur)continue
    const impact=excaliburImpact(g,enemy,u)
    if(!impact||u.shroud>impact.at||u.recall&&u.recall<impact.at-1e-8)continue
    if(!first||impact.at<first.at)first=impact
  }
  for(const w of g.warnings){
    const inside=dist(u,w)<=warningRadius(w)
    const preview=(w.kind==='dread'||w.magma)&&flashing?.x!=null&&dist(flashing,w)<=w.radius
    if(!inside&&!preview)continue
    const at=groundContact(g,u,w)
    if(at==null||first&&first.at<=at)continue
    if(w.kind==='dread'?exposedToFear(g,u,w,at):inside&&!(u.recall&&u.recall<at-1e-8))
      first={zone:w,at,name:names[w.kind]||'Impact'}
    else if(preview&&(!landing||at<landing.at)&&(w.magma||!dreadProtected(g,u,at,flashing)))
      landing={zone:w,at,landingOnly:true}
  }
  if(!first)return landing
  if(!flashing&&!first.locked&&imminent(g,u,first.zone))first.exit=groundExit(g,u,first.zone,first.at)
  return first
}

export const fieldName=f=>f.kind==='cudgel'?'Cudgel':f.kind==='seal'?'Excalibur seal':f.kind==='phantom'?'Phantom':f.slot===2?'Winter':'Arrows of Gold'

// Flash cancels Recall. Query the real hero's visit history even when
// the landing is outside the circle where the last pulse hit.
export function flashZones(g,u){
  const zones=[]
  if(g.practice?.guard.has(u)||u.teleportGuards)return zones
  for(const zone of g.warnings){
    const at=groundContact(g,u,zone)
    if(at!=null)zones.push({zone,at,name:zone.kind==='landing'?'Lu Bu’s landing':names[zone.kind]||'Impact'})
  }
  for(const zone of g.pulseFields){
    if(!visibleField(g,u,zone))continue
    const at=fieldContact(u,zone,0)
    if(at!=null)zones.push({zone,at,name:fieldName(zone)})
  }
  return zones
}

export function spellLanding(g,point){
  const u=g.player
  if(!point||g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
    !g.warnings.length&&!g.pulseFields.length)return
  let hit,escape,count=0
  for(const entry of flashZones(g,u)){
    const {zone,at}=entry
    if(dist(point,zone)<=warningRadius(zone)&&!(zone.kind==='dread'&&dreadProtected(g,u,at,point))){
      count++
      if(!hit||at<hit.at)hit=entry
    }else if(!escape||at<escape.at){
      if((zone.kind==='cudgel'||zone.magma)&&u.recall&&u.recall<at-1e-8)continue
      if(zone.kind==='dread'?exposedToFear(g,u,zone,at):dist(u,zone)<=warningRadius(zone))escape=entry
    }
  }
  if(!hit)return escape&&{clear:true,label:escape.zone.kind==='dread'?'Clears fear':'Clears '+escape.name}
  const {name,zone}=hit
  if(count>1)return {clear:false,label:'In '+name+' +'+(count-1)}
  if(zone.magma){
    const scale=magmaScale(dist(point,zone))
    const here=dist(u,zone)<=zone.radius&&!(u.recall&&u.recall<hit.at-1e-8)
    const label='Magma '+scale+'×'+(here?'':' · '+impactCountdown(hit.at,g.time))
    return here&&scale<magmaScale(dist(u,zone))?{clear:false,partial:true,label}:{clear:false,label}
  }
  if(zone.kind==='cudgel'){
    const risk=cudgelLabel(u,hit.at)
    return {clear:false,label:(risk==='Cudgel'?'In Cudgel':risk)+' · '+impactCountdown(hit.at,g.time)}
  }
  if(zone.kind==='dread'){
    // Keep only one clock when the player is already in the ring.
    const clock=exposedToFear(g,u,zone,hit.at)?'':' · '+impactCountdown(hit.at,g.time)
    return {clear:false,label:'In fear radius'+clock}
  }
  if(dist(point,zone)<=zone.inner)return {clear:false,label:name+' · Center'}
  if(dist(u,zone)<=zone.inner)return {clear:false,partial:true,label:name+' · Outer hit'}
  return {clear:false,label:'In '+name}
}
