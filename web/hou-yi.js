import {controlDuration} from './boots.js'
import {rangedShot} from './ranged.js'
import {afterglow} from './aim.js'
import {intercept,mapContact,sunRadius,sunBlast} from './projectiles.js'
import {dist} from './kits.js'
import {sunOrigin} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'

export const afterglowDamage=(rank,bonus)=>480+96*rank+1.1*bonus
export const sunDamage=(rank,bonus)=>800+400*rank+1.2*bonus

export const sunSpeed=34
export const sunRelease=sunOrigin[0]/30
// Join the aimed centerline over the first few units. The model's hand
// offset must not shift collision, shot length, or the minimap bearing.
export function phoenixPoint({x,y,dx,dy,travel}){
  const [,,forward,side,height]=sunOrigin
  const k=Math.max(0,1-travel/4)
  return {x:x+k*(dx*forward+dy*side),y:y+k*(dy*forward-dx*side),
    height:1.8+k*(height+fieldLift-1.8)}
}
const gold='#ffb948'
export const stacks=(u,t)=>u.chastiseUntil>t?u.chastise:0

export const bowPower=(power,enhanced)=>power*(enhanced?1.2:1)
export function bowAttack(g,u,target,power,critical=false){
  const t=g.time,count=stacks(u,t),enhanced=count===3,volley=u.multi>t
  if(enhanced||volley)u.action='Atk2'
  const targets=[target]
  if(volley&&enhanced){
    const others=g.enemies(u,u.range).filter(e=>e!==target&&!g.concealed(e,u.team)&&
      (e.x-u.x)*u.face.x+(e.y-u.y)*u.face.y>0&&
      (!(e.kind==='base'||e.kind==='tower')||!g.locked(e)))
    targets.push(...others.sort((a,b)=>dist(a,u)-dist(b,u)).slice(0,2))
  }
  for(const v of targets){
    // One attack roll and one impact per target. The three shafts travel together.
    g.shots.push(rangedShot({u,v,life:v.life,x:u.x,y:u.y,speed:32,bow:true,volley,enhanced,
      sourceLife:u.life,roll:v===target?u.weaponRoll:null,critical,secondary:v!==target,damage:bowPower(power,enhanced)*(v===target?1:.5)}))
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
  u.chastiseUntil=g.time+3
}

function slow(g,e,rate,duration){
  if(e.indomitable>g.time||!e.hp)return
  e.sunSlow=g.time+duration*controlDuration(e,g.time)
  e.sunRate=rate
}

export function castBow(g,u,i,{start,v,range,hit,shift}){
  const rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  if(!i){
    u.multi=g.time+4
    u.busy=g.time+.15
    return
  }
  if(i===1){
    const center=shift(start,v,range)
    const {width,inner,delay}=afterglow
    g.scout(u,center,width,2)
    g.warn(u,center,width,delay)
    g.effect('ring',center,center,gold,delay,width).solar='aim'
    g.later(u,delay,()=>{
      g.cue(center,'169-afterglow')
      g.effect('ring',center,center,gold,.32,width).solar='strike'
      for(const e of g.enemies(u,width,center)){
        const scale=dist(e,center)<=inner?1:.5
        if(hit(e,0,0,0,false,(afterglowDamage(rank,bonus))*scale)){
          slow(g,e,(.25+.05*rank)*scale,2)
        }
      }
    })
    return
  }
  const length=Math.hypot(v.x,v.y)
  const dx=length?v.x/length:u.team?-1:1,dy=length?v.y/length:0
  u.sunDraw=g.time+sunRelease
  g.sunArrows.push({u,...start,dx,dy,travel:0,rank,hit,damage:sunDamage(rank,bonus),
    release:u.sunDraw,sourceLife:u.life,drawing:true})
}

// Sweep the whole segment so a long frame cannot skip a nearby interceptor.
export function advanceSun(g,arrow,dt){
  const {u,dx,dy,hit,damage,rank}=arrow
  if(arrow.drawing){
    if(!u.hp||u.life!==arrow.sourceLife)return false
    if(u.stun>g.time||u.silence>g.time||u.moonUntil>g.time){
      u.sunDraw=u.busy=0
      u.castMotion=null
      return false
    }
    if(g.time+1e-8<arrow.release)return true
    arrow.drawing=false
    u.sunDraw=0
    arrow.x=u.x
    arrow.y=u.y
    dt=Math.min(dt,Math.max(0,g.time-arrow.release))
    if(dt<1e-8)dt=0
  }
  const step=dt*sunSpeed
  const {first,distance}=intercept(g,arrow,step,sunRadius)||{}
  if(!first){
    arrow.x+=dx*step;arrow.y+=dy*step;arrow.travel+=step
    return arrow.x>=0&&arrow.x<=100&&arrow.y>=0&&arrow.y<=100&&arrow.travel<142
  }
  const stun=.75+2.75*Math.min(1,(arrow.travel+distance)/50)
  g.cue(u===g.player?u:first,'169-sun')
  const impact=g.effect('ring',first,first,gold,.5,sunBlast)
  impact.solar='sun'
  impact.mapHit=mapContact(arrow,distance)
  impact.yaw=Math.atan2(dx,dy)
  for(const e of g.enemies(u,sunBlast,first)){
    if(hit(e,0,e===first?stun:0,0,false,damage))slow(g,e,.3+.15*rank,1)
  }
  return false
}
