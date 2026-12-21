import {targetable} from './targeting.js'
import {markLaunch} from './control.js'
import {cloudJumps} from './nimbus.js'
import {open,dashLanding} from './nav.js'
import {destination} from './lu-bu.js'
import {beginSweep} from './dash-sweep.js'
import {criticalMultiplier} from './attack-limits.js'

export const staffShield=(u)=>500+100*(u.ranks[0]-1)+1.5*u.atk+.15*(u.bonus?.health||0)
export const vaultStrike=(rank,extra)=>320+64*rank+extra
export const staffSlam=(rank,extra)=>250+125*rank+.8*extra
export const markDamage=(rank,extra)=>240+120*rank+.65*extra
export const staffBonus=u=>475+10*(u.level-1)
export const staffCritical=criticalMultiplier

export function blockSkill(g,u){
  if(!(u.shroud>g.time))return false
  u.shroud=0
  u.invulnerable=g.time+.2
  u.shield=staffShield(u)
  u.shieldUntil=g.time+4
  g.effect('ring',u,u,'#ffdc88',.35,3).monkey='block'
  return true
}

export function staffMark(u,target,t){
  const mark=target.mark
  return mark?.owner===u&&mark.until>t&&mark.left?mark:null
}
export function staffDamage(u,target,t,power,critical){
  if(u.empowered>t)power+=staffBonus(u)
  if(critical)power*=staffCritical(u)
  return power+(staffMark(u,target,t)?.damage||0)
}
// All three empowered takes reach the ground on frame 11 at 2.4x playback.
export const staffWindow=5,staffReach=7,staffRate=2.4,staffWindup=11/30/staffRate
export function staffPoint({from,to,start},t){
  const f=t>=start+staffWindup?1:Math.max(0,(t-start)/staffWindup)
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
  if(t>=start+staffWindup){
    u.sweepLandedAt=start+staffWindup
    u.staffDash=null
  }
}

function staffLanding(u,target){
  const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)
  if(d<=1.5)return
  const x=u.x+dx/d*(d-1.5),y=u.y+dy/d*(d-1.5)
  if(open(x,y))return {x,y}
}

// A right-click order takes priority over a buffered attack. A new life
// invalidates the old target even if the unit object is reused.
export function staffGuide(g){
  const {player:u,input,time}=g
  if(!u.hp||!(u.empowered>time))return
  const {order,bufferedAttack:buffer}=input
  const pending=order||(buffer?.until>=time&&buffer.lock===input.lock?buffer:null)
  if(pending?.target&&pending.life!==pending.target.life)return
  const target=order?.attackMove?g.attackMoveScan().target:pending?.target||g.attackTarget(staffReach)
  if(!target||!g.canFocus(target)||Math.hypot(u.x-target.x,u.y-target.y)>staffReach)return
  return {target,landing:staffLanding(u,target)||{x:u.x,y:u.y}}
}

export function staffAttack(u,target,t){
  if(u.empowered>t){
    const to=staffLanding(u,target)
    if(to)u.staffDash={from:{x:u.x,y:u.y},to,start:t,target,targetLife:target.life,life:u.life}
    u.action='Atk4_'+(2+(u.staffCombo||0))
    u.staffCombo=((u.staffCombo||0)+1)%3
    u.empowered=0
  }
  return staffMark(u,target,t)
}

function vaultPoint(start,v,fraction){
  return destination(start,{x:start.x+v.x*fraction*5,y:start.y+v.y*fraction*5})
}

// Spell2_1 is an in-place crouch. The smoke can linger for another
// 400 ms after the final puff, independently of the approach clock.
export const approachDuration=.26
export const vaultReach=6
const reach=vaultReach,lead=.7
function firstContact(g,u,origin,v,from,until,visibleOnly){
  let victim,nearest=Infinity
  for(const e of g.enemies(u,7,origin)){
    if(e.kind==='tower'||e.kind==='base'||visibleOnly&&g.concealed(e,u.team))continue
    const x=e.x-origin.x,y=e.y-origin.y,d=x*v.x+y*v.y
    if(d<from-1e-8||d>until+1e-8||d>=nearest||Math.abs(x*v.y-y*v.x)>1.8)continue
    nearest=d;victim=e
  }
  if(victim)return {victim,distance:Math.max(from,nearest-lead)}
}

// A concealed unit can intercept the cast, but cannot change its preview.
export function vaultPath(g,u,v,visibleOnly=true){
  const {victim,distance=reach}=firstContact(g,u,u,v,0,reach,visibleOnly)||{}
  const contact=dashLanding(u,v,distance)
  return {victim,contact,end:victim?vaultPoint(contact,v,1):contact}
}

// Keep a legal position at every interruption point, even over a wall.
export const vaultDuration=.55
// A full-range target meets the front edge before the free dash ends.
export const vaultPreviewDuration=remaining=>remaining?approachDuration*(reach-lead)/reach:vaultDuration
const castLock=.28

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
  // The player can move or attack before the clip ends. Continue recovery
  // only if the same cast was still visible when the lock expired.
  if(action!==name&&(action!=='Idle'||m.last!==name))return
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
    u.sweepLandedAt=leap.start+vaultDuration
    u.leap=null
  }
}

export function castWukong(g,u,i,v,hit){
  const t=g.time,rank=u.ranks[i]-1,extra=u.bonus?.attack||0
  u.leap=null
  u.monkeyCast=t
  u.empowered=t+staffWindow;u.next=t;u.busy=t+castLock
  if(i===0){
    u.shroud=t+1.5;u.shroudSpeed=t+1
    return
  }
  if(i===2){
    const tip={x:u.x+u.face.x,y:u.y+u.face.y}
    // The impact emitter starts after 100ms. Its ground layer lives for 2s.
    g.effect('ring',u,tip,'#ffd263',2.1,5).monkey='slam'
    for(const e of g.enemies(u,5)){
      if(!hit(e,1,1,0,false,staffSlam(rank,extra))||!e.hp)continue
      markLaunch(e,t,1)
      e.mark={owner:u,until:t+6,left:3,damage:markDamage(rank,extra)}
    }
    return
  }
  const wave=g.effect('vault',u,u,'#ffdc88',approachDuration+.4,1.8)
  wave.monkey='vault'
  beginSweep(u,wave,v,reach,approachDuration)
  let covered=0
  // A rendered subframe can reach an enemy before the simulation step.
  // Stop at visible contact without applying a hit or giving away a hidden unit.
  u.sweepDash.preview=(dash,time)=>{
    const until=Math.min(reach,(time-t)*reach/approachDuration)
    const next=firstContact(g,u,wave.p,dash.dir,covered,Math.min(reach,until+lead),true)
    return dashLanding(wave.p,dash.dir,next?.distance??until)
  }
  u.sweepDash.intercept=(game,hero,dash)=>{
    const until=Math.min(reach,(game.time-t)*reach/approachDuration)
    const collision=firstContact(game,hero,wave.p,dash.dir,covered,Math.min(reach,until+lead),false)
    covered=until
    if(!collision)return false
    const {victim,distance}=collision
    const contact=dashLanding(wave.p,dash.dir,distance)
    const start=t+approachDuration*distance/reach
    Object.assign(hero,contact)
    Object.assign(wave.end,contact)
    hero.sweepDash=null
    hero.sweepLandedAt=start
    hero.double={...contact,v:dash.dir,start}
    hero.leap={...hero.double,life:hero.life}
    hero.action='Spell2_2';hero.busy=start;hero.leapSpeed=start+1
    const execute=!victim.boss&&(victim.kind==='minion'||victim.buff)&&victim.hp<victim.max*.15
    hero.double.execute=!!execute
    const damage=vaultStrike(rank,extra)*(victim.boss?1.25+.05*rank:1)
    hit(victim,1,0,0,!!execute,execute?victim.hp:damage,false,true)
    return true
  }
}

// A flight replaces the remaining channel. Travel time is tuned for the
// browser map and capped so a late second tap never delays arrival.
export const nimbusTime=distance=>.65+distance/32
export const nimbusDelay=.3
export function rideNimbus(u,t){
  const dx=u.spawn.x-u.x,dy=u.spawn.y-u.y,d=Math.hypot(dx,dy)
  if(d<1||u.recall<=t)return false
  const duration=Math.min(u.recall-t,nimbusTime(d))
  u.nimbus={x:u.x,y:u.y,start:t,duration,launch:Math.min(.65,duration*.4),safe:{x:u.x,y:u.y}}
  u.nimbus.jumps=cloudJumps(u.nimbus,u.spawn)
  u.face={x:dx/d,y:dy/d}
  u.leap=null
  u.recall=t+duration
  return true
}

export function advanceNimbus(u,t){
  const n=u.nimbus
  const f=Math.max(0,Math.min(1,(t-n.start-n.launch)/(n.duration-n.launch)))
  u.x=n.x+(u.spawn.x-n.x)*f
  u.y=n.y+(u.spawn.y-n.y)*f
  if(open(u.x,u.y)){n.safe.x=u.x;n.safe.y=u.y}
}

export function endRecall(u){
  if(u.nimbus){
    if(!open(u.x,u.y))Object.assign(u,u.nimbus.safe)
    u.nimbus=null
  }
  u.recall=0
}
