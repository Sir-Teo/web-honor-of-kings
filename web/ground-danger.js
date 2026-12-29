import {recallTick} from './wukong.js'
import {halberdLandingPoint,halberdPoint} from './lu-bu.js'
import {windContact} from './qiao-timing.js'
import {guidedBlast,flashTooLate,blastProtected,blastLanding} from './blast-danger.js'
import {tremorProtected,tremorName,tremorLanding} from './tremor-danger.js'
import {dashPath} from './dash-contacts.js'
import {coversStrike} from './strike-shapes.js'
import {magmaScale,magmaSlow,contacts,tremorSlow} from './lian-po.js'
import {excaliburImpact} from './excalibur-danger.js'
import {fountains,fountainRadius} from './assets/terrain/fountain.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {crossesRing,distanceOut} from './ground-route.js'
import {covered} from './structures.js'
import {inSight,visibleWarning} from './vision.js'
import {visibleField,fieldContact,cudgelLabel,groundPulse} from './pulse-fields.js'
import {dangerGap,dangerSources} from './river-attacks.js'
import {manaShieldReady} from './magic-items.js'
import {cudgelForecast} from './skill-threats.js'
import {dreadPath} from './piercing-danger.js'
import {incomingHits,projectIncoming} from './team-aid.js'
import {speedToward} from './movement.js'
import {delayedBlast,insideBlast,crossesSector,rearExit,contactRadius,walkLocked,walkStep,steering,steeringPath} from './ground-steering.js'
import {homingMotion} from './homing-arrival.js'
import {dreadProtected} from './volley-danger.js'
import {advanceTime,impactTime,tickRate,impactCountdown} from './match-clock.js'

export {walkLocked,walkStep,steerBefore} from './ground-steering.js'

const names={dread:'Fear',impact:'Impact',prison:'Prison',breeze:'Breeze',landing:'Lu Bu',halberdSweep:'Sweep',thrust:'Thrust',judgment:'Judgment',
  magma:'Magma Slam',slam:'Slam',afterglow:'Afterglow',grenade:'Grenade',air:'Air Support',timeLapse:'Time Lapse'}

// Time Lapse is harmless between hits. Keep fighting until there is
// time for one center-to-edge crossing plus a small turning margin.
export function imminent(g,u,w){
  if(w.kind!=='timeLapse')return true
  const start=u.lapseSlow>g.time?u.lapseSlow:g.time
  return w.at-start<=.4+w.radius/speedToward(g,u,w,true,start)
}

// Damage resolves before walking. A bot can use the current step. A
// player responding to the rendered frame first moves on the next one.
export function walkBudget(g,u,v,at,dt,zone){
  let distance=0,walker=u
  const m=zone?.magma,rate=m&&magmaSlow(m.rank)
  const tremor=zone?.tremor
  let strike=zone?.index
  const ticks=Math.round((at-g.time)*tickRate)
  for(let i=dt?0:1;i<ticks;i++){
    const t=advanceTime(g.time,i/tickRate)
    // When planning past a fist, assume it connects before walking.
    // Simulate both slows on a private copy, preserving stronger slows.
    if(tremor&&strike<2&&t>=tremor.start+contacts[strike]-1e-8){
      if(!(u.untargetableUntil>t||u.shroud>t)){
        if(walker===u)walker=Object.create(u)
        tremorSlow(walker,tremor.rank,strike,t)
      }
      strike++
    }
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
  if(circle.sector){
    if(!insideBlast(circle,u))return crossesSector(circle,u,end)
    if(!insideBlast(circle,end))return false
  }
  const x=u.x-circle.x,y=u.y-circle.y
  if(x*x+y*y<=range*range)return x*v.x+y*v.y<0
  return crossesRing(u,end,{x:circle.x,y:circle.y,range})
}

export function unsafeWalk(g,u,w,v,end,bot,escaping){
  return enters(u,end,v,fountains[1-u.team],fountainRadius)||
    g.defenses.some(d=>d!==w&&d.team!==u.team&&d.hp&&!(d.stun>g.time)&&
      enters(u,end,v,d,d.range)&&!escaping?.includes(d)&&(!bot||!covered(g,d)))||
    g.warnings.some(z=>z!==w&&z.team!==u.team&&visibleWarning(g,z,u)&&enters(u,end,v,z,warningRadius(z)))||
    g.pulseFields.some(f=>visibleField(g,u,f)&&enters(u,end,v,f,f.radius))||
    dangerSources(g).some(b=>b.hp&&b.impact&&b.impact!==w&&!b.impact.hit&&b.impact.at>=g.time&&
      dangerGap(end,b.impact)<=.3&&inSight(g,b.impact,u.team,u))
}

// A Ram can launch the walker before they reach the advertised edge.
function ramInterrupts(g,u,v,path,at,dt){
  for(const frame of path.frames){
    if(frame.at>at)return false
    if(u.untargetableUntil>frame.at)continue
    const d=Math.min(v.d,walkBudget(g,u,v,frame.at,dt))
    if(coversStrike(frame,frame.origin,frame.v,{x:u.x+v.x*d,y:u.y+v.y*d}))
      return !(u.indomitable>frame.at||u.shroud>frame.at||u.invulnerable>frame.at)
  }
  return false
}

export function groundExit(g,u,w,at,dt){
  if(walkLocked(g,u))return
  const gap=dist(u,w),edges=[w.radius??w.range]
  if(w.tremor){
    // Prefer clearing all remaining steering distance. Leaving only
    // the current footprint is useful, but the caster can still turn.
    const drift=w.drift
    if(drift){
      edges[0]+=drift
      if(gap<=w.radius)edges.push(w.radius)
    }
    if(gap<=w.inner+1e-8&&!(u.immune>at)&&w.inner+drift<w.radius)edges.push(w.inner+drift)
  }else if(w.magma){
    const scale=magmaScale(gap)
    if(scale>1)edges.push(w.middle)
    if(scale===2)edges.push(w.inner)
  }else if(gap<=w.inner)edges.push(w.inner)
  const exit=chooseExit(g,u,w,at,dt,gap,edges)
  if(exit||!w.tremor||w.index===2||gap>w.radius||!dt&&at-g.time<=1/tickRate+1e-8)return exit
  // If this hit is unavoidable, begin moving now to avoid the launch.
  // This amber direction never claims to clear the upcoming strike.
  const finish=impactTime(g.time,w.tremor.start+contacts[2]-g.time)
  const prep=chooseExit(g,u,w,finish,dt,gap,[w.radius])
  if(prep){
    prep.d=Math.min(prep.d,walkBudget(g,u,prep,at,dt))
    if(prep.d>1e-8)return {...prep,partial:true,prep:true}
  }
}

function chooseExit(g,u,w,at,dt,gap,edges){
  const away=gap<.01?Math.atan2(u.spawn.y-u.y,u.spawn.x-u.x):Math.atan2(u.y-w.y,u.x-w.x)
  // Gao's pursuit and crossing a slow field depend on direction.
  const pending=w.magma&&!(u.slamSlow>=w.magma.end&&u.slamRate>=magmaSlow(w.magma.rank))
  const reach=u.hero.id===153||pending?null:walkBudget(g,u,u.face,at,dt,w)
  if(!w.sector&&reach!=null&&reach<=Math.max(0,edges.at(-1)-gap)+1e-8)return
  const path=w.tremor&&w.strike.u.sweepDash&&dashPath(g,w.strike.u,u)
  let best=Infinity,exit
  for(let i=0;i<24;i++){
    const angle=away+i*Math.PI/12
    const v={x:Math.cos(angle),y:Math.sin(angle)}
    const budget=reach??walkBudget(g,u,v,at,dt,w)
    // Prefer a complete dodge. Leaving the bonus circle can still
    // help when the outer edge is too far away or behind a wall.
    for(let tier=0;tier<edges.length;tier++){
      const radial=distanceOut(u,v,w,edges[tier])
      const distance=w.sector?Math.min(radial,rearExit(w,u,v,budget)):radial
      if(distance+1e-8>=budget)continue
      v.d=Math.min(distance+.28,budget)
      // A tower can acquire on any step. Probe the full held direction
      // through its firing tick, including overshoot into an adjacent ring.
      const probe=w.kind==='tower'||w.kind==='base'||w.sector?budget:v.d
      const end={x:u.x+v.x*probe,y:u.y+v.y*probe}
      if(w.sector&&insideBlast(w,end))continue
      const cost=tier*10+distance/budget+.003*dist(end,u.spawn)
      if(cost>=best||!clearLine(u,end)||unsafeWalk(g,u,w,v,end,!!dt))continue
      if(path&&ramInterrupts(g,u,v,path,at,dt))continue
      best=cost
      exit={...v,partial:tier>0}
      if(w.tremor&&tier&&edges[tier]===w.radius)exit.turn=true
      if(w.magma&&tier)exit.scale=magmaScale(dist(end,w))
      break
    }
  }
  return exit
}

export const warningRadius=w=>w.tremor?w.radius+w.drift:contactRadius(w)

export const insideWarning=(w,p,pad=0)=>insideBlast(w,p,warningRadius(w),pad)

export function groundProtected(g,u,w,at,point=u,walk){
  if(guidedBlast(w))return blastProtected(g,u,w,at,point,walk)
  if(w.tremor)return tremorProtected(g,u,w,at,point)
  return w.kind==='magma'&&(u.immune>at||u.shroud>at)
}

function groundContact(g,u,w,point=u,walk){
  const t=g.time
  if(w.team===u.team||w.struck?.has(u)||!(w.at>t+1e-8)||!visibleWarning(g,w,u)||
    w.strike?.life!=null&&w.strike.u.life!==w.strike.life)return
  let at
  if(w.kind==='breeze'){
    at=windContact(t,w,u,walk)
    // While leaving, keep the first eligible deadline as the escape
    // clock. A hero already outside only needs a real future contact.
    if(at==null&&walk&&dist(u,w)<=w.radius)at=windContact(t,w,u)
    if(at==null)return
  }else at=impactTime(t,w.at-t)
  if((delayedBlast(w)||w.kind==='timeLapse'||w.kind==='judgment')&&!halberdPoint(u,at))return
  if(groundProtected(g,u,w,at,point,walk)||w.kind==='dread'&&u.indomitable>at)return
  if(!(u.untargetableUntil>at||u.invulnerable>at))return at
}

// A previous volley can spend the single block on the way into the
// ring. Check both contacts on the same path, without moving the caster.
function fearProtected(g,u,zone,at,path){
  return path?blastProtected(g,u,zone,at,u,path):dreadProtected(g,u,at)
}

function exposedToFear(g,u,zone,at,path){
  const p=path?path(at):u
  return p&&(path||!u.recall||u.recall>=at-1e-8)&&insideWarning(zone,p)&&!fearProtected(g,u,zone,at,path)
}

export function groundWarning(g,flashing=false){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
    g.practice?.guard.has(u)||u.teleportGuards)return
  const recall=recallTick(u,g.time)
  let first,landing,entry,leaving
  let walk
  for(const enemy of g.heroes){
    if(!enemy.excalibur)continue
    const impact=excaliburImpact(g,enemy,u)
    if(!impact||u.shroud>impact.at||u.recall&&u.recall<impact.at-1e-8)continue
    if(!first||impact.at<first.at)first=impact
  }
  for(const w of g.warnings){
    const inside=insideWarning(w,u)
    const guided=guidedBlast(w)
    const preview=(guided||w.kind==='dread'||w.magma||w.tremor)&&flashing?.x!=null&&insideWarning(w,flashing)
    const walking=guided&&!flashing&&(u.nimbus||steering(g,u))&&imminent(g,u,w)
    if(walking)walk??=steeringPath(g,u)
    const catching=(w.kind==='breeze'||w.kind==='timeLapse'||w.kind==='judgment'||delayedBlast(w))&&u.halberd&&!flashing
    const dash=u.tempestDash&&!flashing&&(delayedBlast(w)||w.kind==='breeze'||w.kind==='judgment'||w.kind==='timeLapse'&&imminent(g,u,w))
    if(dash)walk??=homingMotion(g,u)
    const path=catching?at=>halberdLandingPoint(u,at)??u:
      walking||dash?walk:w.kind==='dread'&&!flashing&&dreadPath(g,u,impactTime(g.time,w.at-g.time))
    if(!inside&&!preview&&!path)continue
    const at=inside||path?groundContact(g,u,w,u,path||undefined):undefined
    // A brief crossing is harmless if the next step takes the hero
    // back out before contact. Never sample a hidden warning.
    const returned=path&&w.kind==='dread'?at!=null&&!path(at):recall&&recall<at-1e-8
    if(path&&returned)continue
    const protectedFear=w.kind==='dread'&&at!=null&&fearProtected(g,u,w,at,path)
    const route=path&&at!=null&&!protectedFear?path(at):undefined
    if(!inside&&route&&insideBlast(w,route)&&(!entry||at<entry.at))
      entry={zone:w,at,name:names[w.kind],route,entering:true}
    // Leaving one circle must not mask another blast on the same path.
    if(inside&&route&&!insideBlast(w,route)){
      if(!leaving||at<leaving.at)leaving={zone:w,at,name:names[w.kind],route}
      continue
    }
    if(inside&&at!=null&&!protectedFear&&(!first||at<first.at)&&!returned){
      first={zone:w,at,name:w.tremor?tremorName(u,w,at):names[w.kind]||'Impact'}
      if(route)first.route=route
    }else if(preview){
      const arrival=groundContact(g,u,w,flashing)
      if(arrival!=null&&(!landing||arrival<landing.at)&&(w.kind!=='dread'||!dreadProtected(g,u,arrival,flashing)))
        landing={zone:w,at:arrival,landingOnly:true}
    }
  }
  // A nearer entry can land before a later threat underfoot.
  if(entry&&first?.route&&entry.at<first.at)return entry
  if(!first){
    if(landing||entry)return landing||entry
    if(!leaving)return
    first=leaving
  }
  if(!flashing&&!first.locked&&imminent(g,u,first.zone)){
    const {zone,route,at}=first
    // Mana Shield removes control only when the hit reaches HP and
    // crosses its threshold. Keep the warning for the magic damage.
    if(zone.kind==='prison'&&zone.strike&&manaShieldReady(u,at)){
      const hits=incomingHits(g,u)
      if(hits)first.cleansed=projectIncoming(g,u,hits).some(e=>e.hit.source===zone.strike&&e.cleansed)
    }
    // Steering cancels Nimbus, so a walking arrow cannot describe its route.
    if(u.nimbus&&route)return first
    first.exit=groundExit(g,u,zone,at)
    // Do not send a player back across the center if the held direction
    // already reaches the best available ring along a safe straight path.
    if(route&&first.exit&&(g.input.move.x||g.input.move.y)){
      const clear=!insideBlast(zone,route)
      if((clear||first.exit.partial&&dist(route,zone)>zone.inner)&&clearLine(u,route)&&
        !unsafeWalk(g,u,zone,g.input.move,route,false)){
        const {x,y}=g.input.move
        first.exit={x,y,d:dist(u,route),partial:!clear}
      }
    }
  }
  return first
}

export const fieldName=f=>f.kind==='cudgel'?'Cudgel':f.kind==='seal'?'Excalibur seal':f.kind==='phantom'?'Phantom':f.slot===2?'Winter':'Arrows of Gold'

// Flash cancels Recall. Query the real hero's visit history even when
// the landing is outside the circle where the last pulse hit.
export function flashZones(g,u,point=u,compare=false){
  const zones=[]
  if(g.practice?.guard.has(u)||u.teleportGuards)return zones
  for(const zone of g.warnings){
    // Moving outside both rings can preserve a block that would have
    // been spent at the original position. Evaluate escapes from there.
    const outside=guidedBlast(zone)&&!insideBlast(zone,point)
    const at=groundContact(g,u,zone,outside?u:point)
    if(at!=null)zones.push({zone,at,name:zone.tremor?tremorName(u,zone,at):zone.kind==='landing'?'Lu Bu’s landing':names[zone.kind]||'Impact'})
  }
  for(const zone of g.pulseFields){
    if(!visibleField(g,u,zone))continue
    const at=fieldContact(u,zone,0)
    if(compare&&zone.kind==='cudgel'&&(at==null||!insideWarning(zone,point))){
      const here=cudgelForecast(g,u,zone)
      if(here&&!here.leaving)zones.push({zone,at:here.at,name:fieldName(zone),clears:true})
    }else if(at!=null)zones.push({zone,at,name:fieldName(zone)})
  }
  return zones
}

// The arena stays at the landing even if Lu Bu walks or Flashes.
// Its visible rim can still catch a hero after the sweep has ended.
function rimLanding(g,u,point){
  let first
  for(const caster of g.heroes){
    const arena=caster.arena
    if(!arena?.rimAt||caster.team===u.team||!caster.hp||caster.retired||!inSight(g,arena.center,u.team,u))continue
    const at=arena.rimAt(u,()=>point)
    if(at==null||u.invulnerable>at||blastProtected(g,u,arena,at,point))continue
    if(first==null||at<first)first=at
  }
  return first
}

export function spellLanding(g,point){
  const u=g.player
  if(!point||g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
    g.practice?.guard.has(u)||u.teleportGuards)return
  const rim=rimLanding(g,u,point)
  if(rim==null&&!g.warnings.length&&!g.pulseFields.length)return
  const ride=u.nimbus&&steeringPath(g,u),recall=recallTick(u,g.time)
  let hit,escape,count=0
  for(const entry of flashZones(g,u,point,true)){
    const {zone,at}=entry
    if(entry.clears){
      if(!escape||at<escape.at)escape=entry
      continue
    }
    if(insideWarning(zone,point)&&!(zone.kind==='dread'&&dreadProtected(g,u,at,point))){
      count++
      if(!hit||at<hit.at)hit=entry
    }else if(!escape||at<escape.at){
      if(groundPulse(zone)&&ride){
        const contact=fieldContact(u,zone,recall,ride)
        if(contact!=null&&(!escape||contact<escape.at))escape={...entry,at:contact}
        continue
      }
      if(groundPulse(zone)&&fieldContact(u,zone)==null)continue
      if((guidedBlast(zone)||zone.magma||zone.tremor)&&recall&&recall<at-1e-8)continue
      if(zone.tremor&&tremorProtected(g,u,zone,at))continue
      const origin=ride&&guidedBlast(zone)?ride(at):u
      if(zone.kind==='dread'?exposedToFear(g,u,zone,at,dreadPath(g,u,at)):insideWarning(zone,origin))escape=entry
    }
  }
  if(!hit&&escape&&flashTooLate(u,escape))
    return {clear:false,label:'Flash locked · '+escape.name}
  if(rim!=null){
    if(!hit&&escape)return {clear:false,partial:true,label:escape.name+' clear · Rim hit'}
    if(!hit)return {clear:false,label:'Arena rim · '+impactCountdown(rim,g.time)}
    if(count===1&&hit.zone.kind==='halberdSweep')
      return {clear:false,label:'Rim + Sweep · '+impactCountdown(Math.min(hit.at,rim),g.time)}
    count++
    if(rim<hit.at)return {clear:false,label:'Arena rim +'+(count-1)}
  }
  if(!hit)return escape&&{clear:true,label:escape.zone.kind==='dread'?'Clears fear':'Clears '+escape.name}
  const {name,zone}=hit
  if(count>1)return {clear:false,label:'In '+name+' +'+(count-1)}
  if(groundPulse(zone)){
    const here=ride?fieldContact(u,zone,recall,ride)===hit.at:dist(u,zone)<=zone.radius&&fieldContact(u,zone)===hit.at
    return {clear:false,label:'In '+name+(here?'':' · '+impactCountdown(hit.at,g.time))}
  }
  if(guidedBlast(zone))return blastLanding(g,point,hit)
  if(zone.tremor)return tremorLanding(g,point,hit)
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
