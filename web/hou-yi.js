import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {controlDuration} from './boots.js'
import {rangedShot} from './ranged.js'
import {afterglow} from './aim.js'
import {inField,fieldDiagonal} from './nav.js'
import {intercept,mapContact,sunBox,sunBlast} from './projectiles.js'
import {dist} from './kits.js'
import {enemyDistance} from './targeting.js'
import {houYiActions} from './assets/hou-yi-actions.js'
import {sunOrigin} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'

export const afterglowDamage=(rank,bonus)=>480+96*rank+1.1*bonus
export const afterglowScale=(center,e)=>dist(e,center)<=afterglow.inner?1:.5
export const afterglowSlow=(rank,scale)=>(.25+.05*rank)*scale
export const sunDamage=(rank,bonus)=>800+400*rank+1.2*bonus

const {flight}=houYiActions
export const sunSpeed=flight.speed/1000
// Contact IDs 169390–169396 change with flight time. Only the shortest
// and longest stuns are known, so interpolate the intermediate durations.
export function sunStun(travel){
  const age=travel/sunSpeed*1000
  let index=0
  while(age+1e-6>=flight.bands[index+1])index++
  return .75+2.75*index/(flight.bands.length-1)
}
export const sunRelease=houYiActions.sunRelease/1000
export const phoenixPoint=shot=>launchPoint(shot,sunOrigin,1.8)
const gold='#ffb948'
export const stacks=(u,t)=>u.chastiseUntil>t?u.chastise:0

export const chastiseDuration=3
export const volleyDuration=4
export const volleyPower=(rank,attack)=>125+25*rank+.8*attack
export const bowPower=(power,enhanced,secondary=false)=>power*(enhanced?1.2:1)*(secondary?.5:1)

// The three arrows travel together but can crit separately. Walk a local
// copy of the meter so the last-hit preview cannot consume the next crit.
export function tripleShot(u,target,swingPower){
  let charge=u.critCharge||0,critical=false
  const arrows=[]
  const normal=bowPower(swingPower,true)
  let power=normal
  for(let i=0;i<3;i++){
    const step=criticalStep(u,target,charge)
    charge=step.charge
    const bonus=step.critical?normal/3*(criticalMultiplier(u)-1):0
    arrows.push({damage:normal/3+bonus,critical:step.critical})
    power+=bonus
    critical||=step.critical
  }
  return {arrows,charge,critical,power,swingPower}
}

export const canVolley=(u,t)=>u.hero.id===169&&u.multi>t&&stacks(u,t)===3

// Aim the forward half-circle at the selected target even before the
// archer turns. Range buffs apply to the entire attack at windup.
export function volleyTargets(g,u,target,hidden){
  if(!canVolley(u,g.time))return []
  return volleyFan(g,u,target,hidden,g.time)
}

// A held attack can use projected centers. Keep the same forward
// half-circle and stable distance ordering as the live selection.
export function volleyFan(g,u,target,hidden,at,position,margin=0){
  const aim=position?position(target):target
  const x=aim.x-u.x,y=aim.y-u.y
  const face=x||y?{x,y}:u.face
  const reach=g.attackReach(u,at)
  const hits=[]
  // A dashing hero can arrive from beyond the walking margin.
  for(const e of position?g.units:g.enemies(u,reach)){
    if(position&&enemyDistance(u,e,u,e.hero?Infinity:reach+margin,at)<0)continue
    if(e===target||(hidden?hidden.has(e):g.concealed(e,u.team))||
      (e.kind==='base'||e.kind==='tower')&&g.locked(e))continue
    const p=position?position(e):e
    if((p.x-u.x)*face.x+(p.y-u.y)*face.y<=0)continue
    const d=dist(p,u)
    if(!position||d<=reach)hits.push({e,d})
  }
  return hits.sort((a,b)=>a.d-b.d).slice(0,2).map(hit=>hit.e)
}

export function bowAttack(g,u,target,{power,critical,arrows,swingPower}){
  const t=g.time,enhanced=!!arrows,volley=u.multi>t
  if(enhanced||volley)u.action='Atk2'
  const others=volleyTargets(g,u,target)
  const strike=u===g.player&&u.lastStrike
  if(strike)strike.volley=[]
  for(const v of [target,...others]){
    // Volley copies the attack at half power. A structure can never
    // inherit a critical hit from the main target.
    const secondary=v!==target,building=v.kind==='tower'||v.kind==='base'
    const split=secondary&&!building?arrows.map(a=>({...a,damage:a.damage/2})):arrows
    const damage=building?bowPower(swingPower,enhanced,secondary):secondary?power/2:power
    const shot=rangedShot({u,v,life:v.life,x:u.x,y:u.y,bow:true,volley,enhanced,
      sourceLife:u.life,roll:secondary?null:u.weaponRoll,critical:!building&&critical,secondary,damage,
      arrows:building?undefined:split})
    if(secondary&&strike){
      // Each copy can lose its own lock before the hand releases.
      shot.volleyLock={v,life:v.life}
      strike.volley.push(shot.volleyLock)
    }
    g.shots.push(shot)
  }
}

export function bowHit(g,shot){
  const {u,v}=shot
  // Each target gets one burst, even when the shot carries three shafts.
  // Only the primary hit plays the cue and advances Chastising Shot.
  if(!g.concealed(v,g.player.team)){
    const impact=g.effect('bowHit',v,v,gold,shot.volley?.18:.2)
    impact.solar=shot.volley?'volley':'basic'
    impact.height=v.kind==='minion'?.7:1.25
    impact.yaw=Math.atan2(v.x-shot.x,v.y-shot.y)
  }
  if(shot.secondary)return
  g.cue(v,shot.volley?'169-volley':'169-hit')
  if(!u.hp||u.life!==shot.sourceLife)return
  u.chastise=Math.min(3,stacks(u,g.time)+1)
  u.chastiseUntil=g.time+chastiseDuration
}

export function sunSlow(g,e,rate,duration){
  if(e.indomitable>g.time||!e.hp)return
  e.sunSlow=g.time+duration*controlDuration(e,g.time)
  e.sunRate=rate
}

export function castBow(g,u,i,{start,v,range,hit,shift}){
  const rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  if(!i){
    u.multi=g.time+volleyDuration
    u.busy=g.time+.15
    return
  }
  u.busy=g.time+houYiActions.attackLock[i]/1000
  if(i===1){
    u.afterglow=prepareShot(g,{u,center:shift(start,v,range),rank,bonus,hit},afterglow.release)
    return
  }
  const length=Math.hypot(v.x,v.y)
  const dx=length?v.x/length:u.team?-1:1,dy=length?v.y/length:0
  g.sunArrows.push(prepareShot(g,{u,...start,dx,dy,rank,hit,damage:sunDamage(rank,bonus)},sunRelease))
}

// Spell2 launches the stationary s2b1 field. Keep the chosen ground point
// even if the caster moves. After release the field owns its damage event.
export function advanceAfterglow(g,u,dt){
  const shot=u.afterglow
  const elapsed=releaseShot(g,shot,dt)
  if(elapsed!==null&&shot.drawing)return
  u.afterglow=null
  if(elapsed===null)return
  const {center,rank,bonus,hit}=shot
  const {width,inner,warning}=afterglow
  const scale=e=>afterglowScale(center,e)
  const power=e=>afterglowDamage(rank,bonus)*scale(e)
  // Preserve the original deadline when a tick straddles field creation.
  const remaining=shot.release+warning-g.time
  g.scout(u,center,width,2-elapsed)
  let zone
  if(remaining>0){
    zone=g.warn(u,center,width,remaining,'afterglow')
    zone.inner=inner
    zone.strike={u,slot:1,power,rank}
    Object.assign(g.effect('ring',center,center,gold,warning,width),
      {solar:'aim',team:u.team,start:shot.release})
  }
  const land=()=>{
    if(u.retired)return
    g.cue(center,'169-afterglow')
    Object.assign(g.effect('ring',center,center,gold,.5,width),{solar:'strike',team:u.team})
    for(const e of g.enemies(u,width,center)){
      if(hit(e,0,0,0,false,power(e)))sunSlow(g,e,afterglowSlow(rank,scale(e)),2)
    }
  }
  land.zone=zone
  g.later(null,remaining,land)
}

// Sweep the whole segment so a long frame cannot skip a nearby interceptor.
export function advanceSun(g,arrow,dt){
  const {u,dx,dy,hit,damage,rank}=arrow
  if(arrow.drawing){
    dt=releaseShot(g,arrow,dt)
    if(dt==null)return false
    if(arrow.drawing)return true
  }
  const step=dt*sunSpeed
  const {first,distance}=intercept(g,arrow,step,sunBox)||{}
  if(!first){
    arrow.x+=dx*step;arrow.y+=dy*step;arrow.travel+=step
    return inField(arrow)&&arrow.travel<fieldDiagonal
  }
  const stun=sunStun(arrow.travel+distance)
  g.cue(u===g.player?u:first,'169-sun')
  const impact=g.effect('ring',first,first,gold,.5,sunBlast)
  impact.solar='sun'
  impact.mapHit=mapContact(arrow,distance)
  impact.yaw=Math.atan2(dx,dy)
  for(const e of g.enemies(u,sunBlast,first)){
    if(hit(e,0,e===first?stun:0,0,false,damage))sunSlow(g,e,.3+.15*rank,1)
  }
  return false
}
