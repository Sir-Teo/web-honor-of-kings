import {effectDamage,healthValue} from './effect-values.js'
import {heroSkillStats} from './assets/hero-skill-stats.js'
import {attackScene} from './attack-landing.js'
import {wukongActions} from './assets/wukong-actions.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {directionalAttack,targetable,enemyDistance} from './targeting.js'
import {maxStrideSpeed,projectileStride,strideSamples,walkPending} from './stride.js'
import {empoweredSwing} from './attack-speed.js'
import {markLaunch} from './control.js'
import {cloudFraction,cloudJumps,cloudTrip} from './nimbus.js'
export {nimbusTime} from './nimbus.js'
import {open,dashLanding} from './nav.js'
import {destination} from './lu-bu.js'
import {orderedStrikePoint,strikeDash} from './strike-motion.js'
import {beginSweep,sweepPoint} from './dash-sweep.js'
import {criticalMultiplier} from './attack-limits.js'

const {staff,advance,slam,shroud}=wukongActions
const {barrier}=shroud
export const staffShield=u=>healthValue(barrier,u.ranks[0]-1,u)+barrier.attack/10000*u.atk
export const vaultStrike=(rank,extra)=>effectDamage(advance.damage,rank,extra)
export const vaultBossDamage=(rank,power)=>power*((advance.bossRate+advance.bossGrowth*rank)/10000)
export const staffSlam=(rank,extra)=>effectDamage(slam.damage,rank,extra)
export const markDamage=(rank,extra)=>effectDamage(slam.mark,rank,extra)
export const staffBonus=u=>staff.base+10*(u.level-1)
export const staffCritical=criticalMultiplier

export const shroudHaste=shroud.rate/10000
const vaultSpeedTime=advance.haste/1000
export const vaultSpeedEnd=start=>advanceTime(start,vaultSpeedTime)
export const vaultHaste=(u,t)=>u.leapSpeed>t?advance.rate/10000*(u.leapSpeed-t)/vaultSpeedTime:0
export const shroudGuard=shroud.guard/1000
export const shroudGuardEnd=at=>advanceTime(at,shroudGuard)
export function blockSkill(g,u){
  if(!(u.shroud>g.time))return false
  u.shroud=0
  u.invulnerable=shroudGuardEnd(g.time)
  u.shield=staffShield(u)
  u.shieldUntil=advanceTime(g.time,shroud.shield/1000)
  g.effect('ring',u,u,'#ffdc88',.35,3).monkey='block'
  return true
}

export function staffMark(u,target,t){
  const mark=target.mark
  if(!mark?.owner||!(mark.until>t)||!mark.left)return null
  // A steering preview inherits from the live attacker. Keep that
  // owner's marks without sharing them with another Wukong.
  return mark.owner===u||Object.prototype.isPrototypeOf.call(mark.owner,u)?mark:null
}
// Frame 11 is the staff's ground pose. Its contact and the end of the
// approach are separate events in all three enhanced basic attacks.
export const staffReach=heroSkillStats.attacks[167].empowered.reach/1000
const staffOffset=staff.offset/1000
export const staffWindow=staff.window/1000,staffTravel=staff.travel/1000,staffWindup=staff.contact/1000
export const staffRate=11/30/staffWindup,doubleRate=2.4
export const slamRadius=slam.radius/1000,slamRelease=slam.release/1000
const slamScans=Array.from({length:Math.ceil(slam.active/slam.interval)},(_,i)=>
  (slam.release+slam.delay+i*slam.interval)/1000)
export const slamLastScan=impactTime(0,slamScans.at(-1))
export function staffPoint({from,to,start},t){
  const f=t>=start+staffTravel?1:Math.max(0,(t-start)/staffTravel)
  // Commit to the initial contact point. A target can still evade the swing.
  const p=f*f*(3-2*f)
  return destination(from,{x:from.x+(to.x-from.x)*p,y:from.y+(to.y-from.y)*p})
}
export function advanceStaff(u,t){
  const {start,target,targetLife,life}=u.staffDash
  if(!u.hp||u.life!==life||u.stun>t||!targetable(target,t,targetLife)){
    u.staffDash=null
    return
  }
  Object.assign(u,staffPoint(u.staffDash,t))
  if(t+1e-8>=start+staffTravel){
    u.walkFrom=start+staffTravel
    u.staffDash=null
  }
}

export function staffLanding(u,target){
  const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)
  if(d<=staffOffset+1e-10)return
  // Prefer the stop specified by the strike. When it falls inside a
  // bank, try nearby points on the line before landing at the target.
  for(let i=0;i<=24;i++){
    const gap=staffOffset+(i%2?-1:1)*Math.ceil(i/2)*.2
    if(gap<=0||gap>=d)continue
    const x=target.x-dx/d*gap,y=target.y-dy/d*gap
    if(open(x,y))return {x,y}
  }
  if(open(target.x,target.y))return {x:target.x,y:target.y}
}

// The vault is interruptible on its first airborne step. Reuse the
// support forecast so concealed units never affect the attack preview.
function staffOrigin(g,u){
  const path=advanceSupport(g,u,true)
  if(!path.leap)return
  return {at:path.contactAt,point:path(path.contactAt),haste:vaultSpeedEnd(path.leap.start)}
}

export function staffGuide(g,hidden){
  const scene=attackScene(g),{player:u,time}=scene
  if(!u.hp||!empoweredSwing(u,time))return
  const target=directionalAttack(scene,staffReach,hidden)?.target
  if(!target)return
  const guide={target,landing:staffLanding(u,target)||{x:u.x,y:u.y}}
  if(scene!==g)guide.origin={x:u.x,y:u.y}
  return guide
}

export function staffAttack(u,target,t){
  if(u.empowered>t){
    const to=staffLanding(u,target)
    if(to)u.staffDash={from:{x:u.x,y:u.y},to,start:t,target,targetLife:target.life,life:u.life}
    u.busy=t+staff.recovery/1000
    u.action='Atk4_'+(2+(u.staffCombo||0))
    u.staffCombo=((u.staffCombo||0)+1)%3
    u.empowered=0
  }
}

function vaultPoint(start,v,fraction){
  return destination(start,{x:start.x+v.x*fraction*5,y:start.y+v.y*fraction*5})
}

// Spell2_1 is an in-place crouch. The smoke can linger for another
// 400 ms after the final puff, independently of the approach clock.
export const approachDelay=advance.start/1000,approachDuration=advance.travel/1000
export const vaultReach=advance.distance/1000
const reach=vaultReach,lead=(advance.box.forward+advance.box.depth/2)/1000
const side=advance.box.width/2000
export const vaultContactReach=reach+lead
export const vaultRadius=Math.hypot(vaultContactReach,side)+1e-8
const approachAt=(start,t)=>Math.min(reach,(t-start)*reach/approachDuration)
function depth(origin,v,p,from,until){
  const x=p.x-origin.x,y=p.y-origin.y,d=x*v.x+y*v.y
  if(d<from-1e-8||d>until+1e-8||Math.abs(x*v.y-y*v.x)>side+1e-8)return Infinity
  return d
}

function firstContact(g,u,origin,v,from,until,visibleOnly,position){
  let victim,nearest=Infinity
  for(const e of position?g.units:g.enemies(u,vaultRadius,origin)){
    if(e.kind==='tower'||e.kind==='base'||visibleOnly&&g.concealed(e,u.team))continue
    const p=position?.(e)??e
    if(position&&enemyDistance(u,e,origin,vaultRadius,g.time,p)<0)continue
    const d=depth(origin,v,p,from,until)
    if(d<nearest){nearest=d;victim=e}
  }
  if(victim)return {victim,distance:Math.max(from,nearest-lead)}
}

// An Advance scan runs in the hero movement pass, just like a flying
// Blade. It sees only earlier heroes' dash steps. Nimbus still has
// its previous position until the later ordinary movement pass.
export function advancePoint(g,u,e,frame){
  if(strikeDash(e))return orderedStrikePoint(g,u,e,frame.at)
  if(e.nimbus)return nimbusBefore(e,g.time,frame.n)
}

// Remove only the defender from the collision order, so walking and
// Flash can put them ahead of a blocker. Practice keeps every body.
export function advanceFrames(g,u,h,d,{start:t=g.time,viewer=h,leadAim=false,viewerAt}={}){
  const {p:origin,start}=d.wave,v=d.dir
  const frames=[],bodies=[]
  let lo=d.covered,before=true
  const ticks=Math.ceil((start+approachDuration-t)*tickRate-1e-8)
  const end=advanceTime(t,ticks/tickRate)
  const wait=Math.round((t-g.time)*tickRate)
  const range=vaultRadius+(leadAim?maxStrideSpeed*(wait+ticks-1)/tickRate:0)
  for(let n=1;n<=ticks;n++){
    const at=advanceTime(t,n/tickRate)
    if(h&&u.stun>at)break
    if(at<start)continue
    const until=approachAt(start,at)
    frames.push({n:n+wait,at,origin,v,lo,hi:until+lead,width:side})
    lo=until
  }
  if(!frames.length)return frames
  for(const e of g.units){
    if(e===h){before=false;continue}
    const projected=e===viewer&&viewerAt
    const forced=projected||u===g.player&&viewer===u&&(strikeDash(e)||e.nimbus)
    if(e.kind==='tower'||e.kind==='base'||enemyDistance(u,e,origin,forced?Infinity:range,end)<0)continue
    if(g.concealed(e,viewer.team,undefined,viewer))continue
    if(forced){
      bodies.push({e,before,points:frames.map(f=>projected?viewerAt(f.at):advancePoint(g,u,e,f))})
      continue
    }
    const track=leadAim&&projectileStride(g,u,e)
    const along=depth(origin,v,e,d.covered,vaultContactReach)
    if(!track&&along===Infinity)continue
    bodies.push({e,along,before,points:track&&strideSamples(e,track,frames)})
  }
  for(const [i,f] of frames.entries()){
    let block
    for(const b of bodies){
      if(b.e.untargetableUntil>f.at||b.e.recall&&b.e.recall<f.at-1e-8)continue
      const p=b.points?.[i],along=p?depth(origin,v,p,f.lo,f.hi):b.along
      if(along<f.lo-1e-8||along>f.hi+1e-8)continue
      if(!block||along<block.along)block={e:b.e,before:b.before,along,p}
    }
    if(block){
      f.block=block
      f.hi=block.along
      frames.length=i+1
      break
    }
  }
  return frames
}

// A tied contact belongs to the earlier body in Match.units. The
// attack point is the start of the jump, before the airborne movement.
export function advanceContact(f,p){
  const d=depth(f.origin,f.v,p,f.lo,f.hi)
  if(d===Infinity||f.block&&(d>f.hi||d===f.hi&&f.block.before))return
  return Math.max(f.lo,d-lead)
}

// Aim, tower risk and Practice must agree on which scan starts the vault.
// A concealed unit can intercept the cast, but cannot change its preview.
export function vaultPath(g,u,v,{start=g.time,viewer=u,leadAim=false,origin}={}){
  const wave={p:origin??u,start:start+approachDelay}
  const frames=advanceFrames(g,u,null,{wave,dir:v,covered:0},{start,viewer,leadAim})
  const last=frames.at(-1),victim=last.block?.e
  const approach=victim?Math.max(last.lo,last.block.along-lead):reach
  const contact=dashLanding(wave.p,v,approach)
  // A dodge is relevant only when the visible first body at rest
  // would have triggered a vault and no replacement did.
  let miss
  if(!victim&&u===g.player&&viewer===u&&g.heroes.some(e=>e.team!==u.team&&strikeDash(e))){
    const target=firstContact(g,u,wave.p,v,0,vaultContactReach,true)?.victim
    if(target&&strikeDash(target)){
      const frame=frames.find(f=>depth(wave.p,v,target,f.lo,f.hi)<Infinity)
      if(frame)miss={target,p:advancePoint(g,u,target,frame)}
    }
  }
  return {victim,origin,contact,approach,miss,end:victim?vaultPoint(contact,v,1):contact,
    at:victim?last.at:undefined,point:last.block?.p,width:side,front:last.hi}
}

// The aim guide has already picked a visible blocker. Use its contact
// for both tower range and river attacks, without inspecting the lane again.
export function vaultMotion(u,v,path,t=0){
  const launch=t+approachDelay
  const start=launch+approachDuration*path.approach/reach
  const leap=path.victim&&{...path.contact,v,start}
  const end=path.stop?t+path.stop.age:leap?start+vaultDuration:start
  const point=(at,afterWalk=true)=>{
    if(at<=launch)return u
    if(leap&&at>=start){
      if(!afterWalk&&at===path.at)return path.contact
      return leapPoint(leap,afterWalk?at:advanceTime(at,-1/tickRate))
    }
    return dashLanding(u,v,approachAt(launch,at))
  }
  return {point,end,to:path.end,leapSpeed:leap&&vaultSpeedEnd(start)}
}

// Roaming and healing see Advance contact before the airborne step.
// Start with the remaining strip, never rescan an already cleared part.
export function advanceSupport(g,u,afterWalk=false,viewer=u,viewerAt){
  const d=u.sweepDash
  const last=advanceFrames(g,u,null,d,{viewer,viewerAt,leadAim:g.settings?.leadAim}).at(-1)
  if(!last?.block)return at=>sweepPoint(d,at)
  const distance=Math.max(last.lo,last.block.along-lead)
  const contact=dashLanding(d.wave.p,d.dir,distance)
  const leap={...contact,v:d.dir,start:d.wave.start+approachDuration*distance/reach}
  const point=at=>at<last.at?sweepPoint(d,at):!afterWalk&&at===last.at?contact:leapPoint(leap,afterWalk?at:advanceTime(at,-1/tickRate))
  point.leap=leap
  point.contactAt=last.at
  return point
}

export const advanceThreshold=advance.execute/10000
export const advanceExecutes=(victim,hp=victim.hp)=>
  !victim.boss&&(victim.kind==='minion'||!!victim.buff)&&hp<victim.max*advanceThreshold

// Passive 92701 enables a health marker only on the listed actors.
// The damage rule also covers lane soldiers and the Mountain Bear.
export function advanceMarker(g,v){
  if(g.player.hero?.id!==167||!v.hp||v.returning||!advance.executeBars.includes(v.buff)||
    g.replay&&g.visionTeam!=null&&g.visionTeam!==g.player.team)return
  return advanceExecutes(v)?'Excute_bl_killable':'Excute_bl_killunable'
}

export function advanceHit(victim,rank,power){
  const pure=advanceExecutes(victim)
  return {pure,power:pure?victim.hp:victim.boss?vaultBossDamage(rank,power):power}
}

// Forecasting passes a private sweep cursor and visible bodies. The live
// vault advances the same cursor even on scans that find no target.
export function advanceCollision(g,u,dash,position){
  const {p,start}=dash.wave
  if(g.time<start)return
  const until=approachAt(start,g.time)
  const collision=firstContact(g,u,p,dash.dir,dash.covered,until+lead,false,position)
  dash.covered=until
  if(collision)return {victim:collision.victim,distance:collision.distance,point:dashLanding(p,dash.dir,collision.distance)}
}

// Keep a legal position at every interruption point, even over a wall.
export const vaultDuration=advance.vault/1000
export const vaultPreviewDuration=remaining=>remaining?approachDelay+approachDuration:vaultDuration
// Shroud grants the strike on the cast event and has no attack lock.
const castLocks=[0,advance.recovery/1000,slam.recovery/1000]

// Spell2_2 already contains the entire airborne trajectory. Scale the
// authored frames to travel time even if the first visible frame is late.
export function monkeyPose(u,m,action,t){
  if(action==='Spell2_2'&&u.leap){
    const clip=m.clips.Spell2_2
    const fraction=Math.min(1,Math.max(0,(t-u.leap.start)/vaultDuration))
    return {name:action,elapsed:fraction*(clip.rows.length-1)/clip.rate,once:true}
  }
  const name=u.action
  if(!['Spell1','Spell2_1','Spell3'].includes(name)||u.recall)return
  // Shroud can already be idle on its first draw. A later walk or hit
  // changes the model's action clock and must not restart this pose.
  const opening=name==='Spell1'&&(t===u.monkeyCast||m.since<=u.monkeyCast)
  if(action!==name&&(action!=='Idle'||m.last!==name&&!opening))return
  const elapsed=t-u.monkeyCast,clip=m.clips[name]
  if(elapsed>=0&&elapsed*clip.rate<clip.rows.length-1)
    return {name,elapsed,once:true}
}

export function leapPoint(leap,t){
  return vaultPoint(leap,leap.v,Math.max(0,Math.min(1,(t-leap.start)/vaultDuration)))
}
export function advanceLeap(u,t){
  const leap=u.leap
  if(!leap)return
  if(u.stun>t||u.recall||u.life!==leap.life){u.leap=null;return}
  Object.assign(u,leapPoint(leap,t))
  if(t>=leap.start+vaultDuration){
    u.walkFrom=leap.start+vaultDuration
    u.leap=null
  }
}

export function castWukong(g,u,i,v,hit){
  const t=g.time,rank=u.ranks[i]-1,extra=u.bonus?.attack||0
  u.leap=null
  u.monkeyCast=t
  u.empowered=advanceTime(t,staffWindow);u.next=t;u.busy=t+castLocks[i]
  if(i===0){
    u.shroud=advanceTime(t,shroud.block/1000)
    u.shroudSpeed=advanceTime(t,shroud.haste/1000)
    return
  }
  if(i===2){
    // The cast releases a field. Sample the circle on its own clock,
    // remembering each body so it cannot take multiple hits or refresh marks.
    const damage=staffSlam(rank,extra),bonus=markDamage(rank,extra),launch=slam.launch/1000
    const face={...u.face},seen=new Set()
    // All scans share a single visit. The windup follows Wukong until
    // release, then the detached ring keeps its own position.
    const field={kind:'cudgel',u,life:u.life,slot:2,power:damage,seen,radius:slamRadius,
      start:t,show:t,release:impactTime(t,slamRelease),next:0,stride:slamScans.length,
      times:slamScans.map(delay=>impactTime(t,delay)),
      get x(){return (this.center||u).x},get y(){return (this.center||u).y}}
    g.pulseFields.push(field)
    g.later(u,slamRelease,()=>{
      if(!u.hp||u.stun>g.time){field.next=field.times.length;return}
      const center=field.center={x:u.x,y:u.y}
      const tip={x:center.x+face.x,y:center.y+face.y}
      const fx=g.effect('ring',center,tip,'#ffd263',2.1,slamRadius)
      fx.start=t+slamRelease
      fx.monkey='slam'
    })
    for(const [i,delay] of slamScans.entries()){
      const scan=()=>{
        if(!field.center)return
        field.next=i+1
        for(const e of g.enemies(u,slamRadius,field.center)){
          if(seen.has(e))continue
          seen.add(e)
          if(!hit(e,1,launch,0,false,damage)||!e.hp)continue
          markLaunch(e,g.time,launch)
          e.mark={owner:u,until:advanceTime(g.time,6),left:3,damage:bonus}
        }
      }
      scan.pulseField=field
      scan.scan=i
      g.later(u,delay,scan)
    }
    return
  }
  const wave=g.effect('vault',u,u,'#ffdc88',approachDuration+.4,side)
  wave.start=t+approachDelay
  wave.monkey='vault'
  beginSweep(u,wave,v,reach,approachDuration)
  const sweep=u.sweepDash
  sweep.kind='advance'
  sweep.attackPose=staffOrigin
  sweep.covered=0
  sweep.power=vaultStrike(rank,extra)
  sweep.rank=rank
  // A rendered subframe can reach an enemy before the simulation step.
  // Stop at visible contact without applying a hit or giving away a hidden unit.
  sweep.preview=(dash,time)=>{
    if(time<wave.start)return wave.p
    const until=approachAt(wave.start,time)
    const next=firstContact(g,u,wave.p,dash.dir,dash.covered,until+lead,true)
    return dashLanding(wave.p,dash.dir,next?.distance??until)
  }
  sweep.intercept=(game,hero,dash)=>{
    const collision=advanceCollision(game,hero,dash)
    if(!collision)return false
    const {victim,distance,point:contact}=collision
    const start=wave.start+approachDuration*distance/reach
    Object.assign(hero,contact)
    Object.assign(wave.end,contact)
    hero.sweepDash=null
    hero.walkFrom=start
    hero.double={...contact,v:dash.dir,start}
    hero.leap={...hero.double,life:hero.life}
    hero.action='Spell2_2';hero.busy=start;hero.leapSpeed=vaultSpeedEnd(start)
    const {pure,power}=advanceHit(victim,rank,dash.power)
    hero.double.execute=pure
    hit(victim,1,0,0,pure,power,false,true)
    return true
  }
}

// Bots wait briefly before reactivating Recall.
export const nimbusDelay=.3
export function rideNimbus(u,t){
  const dx=u.spawn.x-u.x,dy=u.spawn.y-u.y,d=Math.hypot(dx,dy)
  if(d<1||u.recall<=t)return false
  const trip=cloudTrip(d,u.recall-t)
  u.nimbus={x:u.x,y:u.y,start:t,...trip,safe:{x:u.x,y:u.y}}
  u.nimbus.jumps=cloudJumps(u.nimbus,u.spawn)
  u.face={x:dx/d,y:dy/d}
  u.leap=null
  u.recall=advanceTime(t,trip.duration)
  return true
}

// A flight can end between ticks. Projectiles resolve before the
// landing pass on the first simulation tick at or after that deadline.
export const recallTick=(u,t)=>u.nimbus&&u.recall>t?impactTime(t,u.recall-t):u.recall

// Forecasts can sample a committed flight without changing the safe
// landing point used if the rider is interrupted above a wall.
export function nimbusPoint(u,t,p){
  const n=u.nimbus
  const f=cloudFraction(n,t)
  p.x=n.x+(u.spawn.x-n.x)*f
  p.y=n.y+(u.spawn.y-n.y)*f
}

// Attacks and queued casts see the position before the tick's walk.
// Always return a snapshot so previews never move the live rider.
export function nimbusBefore(u,t,n){
  const p={x:u.x,y:u.y}
  if(n>1)nimbusPoint(u,advanceTime(t,(n-1)/tickRate),p)
  return p
}

// A cloud follows a known path even if walking lead is disabled.
// A target later in the current movement pass still gets that step.
export function flightPositions(g,walk){
  const t=g.time
  return (e,at)=>{
    if(!e.nimbus)return walk?walk(e,at):e
    if(at>recallTick(e,t))return e.spawn
    // Count a pending step without advancing the absolute flight clock.
    const start=walkPending(g,e)?advanceTime(t,-1/tickRate):t
    return nimbusBefore(e,start,Math.round((at-start)*tickRate))
  }
}

// The flight origin and jumps are fixed. Only the last safe landing
// changes when a projected hit interrupts the ride above terrain.
export function copyNimbus(body,u){
  body.spawn=u.spawn
  body.nimbus={...u.nimbus,safe:{...u.nimbus.safe}}
}

export function advanceNimbus(u,t){
  const n=u.nimbus
  nimbusPoint(u,t,u)
  if(open(u.x,u.y)){n.safe.x=u.x;n.safe.y=u.y}
}

export function endRecall(u){
  if(u.nimbus){
    if(!open(u.x,u.y))Object.assign(u,u.nimbus.safe)
    u.nimbus=null
  }
  u.recall=0
}

// Cache each position before movement. A damaging round grounds the
// rider before later rounds, including when the hit is over a wall.
export function ridePath(g,e){
  const body={x:e.x,y:e.y},points=[e],until=recallTick(e,g.time)
  const pending=walkPending(g,e)?1:0
  copyNimbus(body,e)
  let landed
  function before(at){
    if(landed&&at>=landed.at)return landed.p
    if(at>until)return e.spawn
    const n=Math.round((at-g.time)*tickRate)-1+pending
    while(points.length<=n){
      advanceNimbus(body,advanceTime(g.time,(points.length-pending)/tickRate))
      points.push({x:body.x,y:body.y})
    }
    return points[Math.max(0,n)]
  }
  function ground(at){
    if(landed)return
    endRecall(body)
    landed={at,p:{x:body.x,y:body.y}}
  }
  return {before,ground,away:at=>!landed&&at>until}
}

// Reflection uses the position after the hit interrupted recall. Trace
// only as far as this contact to preserve the last safe point over a wall.
export function nimbusLanding(g,e,at){
  const path=ridePath(g,e)
  path.before(at)
  path.ground(at)
  return path.before(at)
}
