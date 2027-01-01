import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {controlDuration} from './boots.js'
import {rangedShot} from './ranged.js'
import {afterglow} from './aim.js'
import {inField,fieldDiagonal} from './nav.js'
import {intercept,mapContact,sunBox,sunBlast} from './projectiles.js'
import {dist} from './kits.js'
import {enemyDistance} from './targeting.js'
import {daybreakBonus} from './daybreak.js'
import {impactTime} from './match-clock.js'
import {houYiActions} from './assets/hou-yi-actions.js'
import {sunOrigin} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'
import {effectDamage as damage,effectRate as slow} from './effect-values.js'

const {flight,stats}=houYiActions
// The inner circle adds a second identical damage and slow effect.
export const afterglowDamage=(rank,bonus)=>2*damage(stats.rim,rank,bonus)
export const afterglowScale=(center,e)=>dist(e,center)<=afterglow.inner?1:.5
export const afterglowSlow=(rank,scale)=>2*slow(stats.rimSlow,rank)*scale
export const afterglowSlowTime=stats.rimSlow.duration/1000
export const sunDamage=(rank,bonus)=>damage(stats.blast,rank,bonus)
export const sunSlowRate=rank=>slow(stats.blastSlow,rank)
export const sunSlowTime=stats.blastSlow.duration/1000

export const sunSpeed=flight.speed/1000
// Each contact ID has its own lifetime. The first increase is only 250 ms.
export function sunStun(travel){
  const age=travel/sunSpeed*1000
  let index=0
  while(age+1e-6>=flight.bands[index+1])index++
  return flight.stuns[index]/1000
}
export const sunRelease=houYiActions.sunRelease/1000
export const phoenixPoint=shot=>launchPoint(shot,sunOrigin,1.8)
const gold='#ffb948'
export const stacks=(u,t)=>u.chastiseUntil>t?u.chastise:0

export const chastiseDuration=stats.passive/1000
export const volleyDuration=stats.volley/1000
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

const sector=houYiActions.volley
const edge=Math.cos(sector.degrees*Math.PI/360)
export const volleyRelease=(start,rate)=>impactTime(start,houYiActions.attackRelease/(1000*rate))

// Attack direction and range boosts belong to the swing. The search
// itself runs from the archer's position on the release tick.
export function volleyAim(u,target,start,aim=target){
  const x=aim.x-u.x,y=aim.y-u.y,d=Math.hypot(x,y)
  const face=d?{x:x/d,y:y/d}:u.face
  return {target,face,reach:sector.radius/1000+daybreakBonus(u,start)}
}

export function volleyFan(g,u,{target,face,reach},hidden,at,point,margin=0){
  const center={x:u.x+face.x*sector.forward/1000,y:u.y+face.y*sector.forward/1000}
  const hits=[]
  for(const e of g.units){
    if(e===target||enemyDistance(u,e,center,point&&e.hero?Infinity:reach+margin+1e-8,at)<0)continue
    if((hidden?hidden.has(e):g.concealed(e,u.team))||
      (e.kind==='base'||e.kind==='tower')&&g.locked(e))continue
    const p=point?point(e,at):e
    const x=p.x-center.x,y=p.y-center.y,d=Math.hypot(x,y)
    if(d>reach+1e-8||x*face.x+y*face.y<d*edge-1e-8)continue
    hits.push({e,d:dist(p,u)})
  }
  return hits.sort((a,b)=>a.d-b.d).slice(0,sector.targets).map(hit=>hit.e)
}

function bowDamage(v,{power,critical,arrows,swingPower},secondary){
  const building=v.kind==='tower'||v.kind==='base'
  if(building)return {damage:bowPower(swingPower,!!arrows,secondary),critical:false}
  if(!secondary)return {damage:power,critical,arrows}
  return {damage:power/2,critical,arrows:arrows.map(a=>({...a,damage:a.damage/2}))}
}

// Pending copies feed the incoming damage estimates. Refresh them
// together until release, keeping shot order, crit rolls and hand pose.
function updateVolley(g,s,first){
  const {fan,u}=s
  const targets=volleyFan(g,u,fan,undefined,g.time)
  // All arrows of one swing are consecutive, including after a lost lock.
  let count=0
  while(g.shots[first+count]?.fan===fan)count++
  if(count===targets.length&&targets.every((v,i)=>{
    const shot=g.shots[first+i]
    return shot.v===v&&shot.life===v.life
  }))return
  const copies=targets.map(v=>{
    const volleyLock={v,life:v.life}
    return {u,...volleyLock,volleyLock,x:s.x,y:s.y,bow:true,volley:true,enhanced:true,
      sourceLife:s.sourceLife,roll:null,secondary:true,speed:s.speed,launch:s.launch,
      ...bowDamage(v,fan.result,true),fan}
  })
  if(u===g.player&&u.lastStrike)u.lastStrike.volley=copies.map(shot=>shot.volleyLock)
  g.shots.splice(first,count,...copies)
}

// The APK schedules the sector on the release frame, independently of
// the primary arrow. A moment with no valid recipients must not cancel
// the search. Only real projectiles belong in the incoming damage list.
export function updateVolleys(g){
  const {shots,volleyDraws:draws,time:t}=g
  for(let i=draws.length-1;i>=0;i--){
    const {shot,before}=draws[i],{u,fan,launch}=shot
    if(!u.hp||u.life!==shot.sourceLife||u.stun>t){
      draws.splice(i,1)
      continue
    }
    let first=shots.findIndex(s=>s.fan===fan)
    if(first<0){
      // Even if the entire group disappeared, later swings and tower
      // bolts must still resolve after this draw on a tied impact.
      first=0
      while(first<shots.length&&before.has(shots[first].fan??shots[first]))first++
    }else if(!shots[first].secondary)first++
    updateVolley(g,shot,first)
    if(t+1e-8>=launch.at)draws.splice(i,1)
  }
}

export function bowAttack(g,u,target,result){
  const t=g.time,enhanced=!!result.arrows,volley=u.multi>t
  if(enhanced||volley)u.action='Atk2'
  const shot=rangedShot({u,v:target,life:target.life,x:u.x,y:u.y,bow:true,volley,enhanced,
    roll:u.weaponRoll,secondary:false,...bowDamage(target,result,false)})
  g.shots.push(shot)
  if(u===g.player&&u.lastStrike)u.lastStrike.volley=[]
  if(!enhanced||!volley)return
  shot.fan={...volleyAim(u,target,t),result}
  const before=new Set()
  for(let i=0;i<g.shots.length-1;i++)before.add(g.shots[i].fan??g.shots[i])
  g.volleyDraws.push({shot,before})
  updateVolley(g,shot,g.shots.length)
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

export const slowAfterglow=(g,e,rank,scale)=>applySlow(g,e,afterglowSlow(rank,scale),afterglowSlowTime)
export const slowArrow=(g,e,rank)=>applySlow(g,e,sunSlowRate(rank),sunSlowTime)

function applySlow(g,e,rate,duration){
  if(e.indomitable>g.time||!e.hp)return
  e.sunSlow=g.time+duration*controlDuration(e,g.time)
  e.sunRate=rate
}

export function castBow(g,u,i,{start,v,range,hit,shift}){
  const rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  if(!i){
    u.multi=g.time+volleyDuration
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
      if(hit(e,0,0,0,false,power(e)))slowAfterglow(g,e,rank,scale(e))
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
    if(hit(e,0,e===first?stun:0,0,false,damage))slowArrow(g,e,rank)
  }
  return false
}
