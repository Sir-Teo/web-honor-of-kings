import {shape} from './aim.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {flightRange} from './nav.js'
import {unitContact} from './projectiles.js'
import {restore} from './kits.js'
import {timeOrigins} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'

export const bombHit=(rank,magic)=>200+40*rank+.2*magic
export const bombDamage=(rank,magic)=>575+115*rank+.6*magic
export const bombSlow=rank=>.15+.03*rank
export const fluxSpeed=rank=>130+26*rank
export const fluxRate=rank=>(25+5*rank)/100
// Record the rank at cast time. Older recordings always returned 25%.
export const fluxHealing=flux=>(flux.damage??0)*(flux.rate??fluxRate(0))
export const fieldDamage=(b)=>500+125*b.rank+.45*b.magic
export const fieldBlast=(b)=>1500+375*b.rank+1.35*b.magic
export const timeShotSpeed=28
export const timeRelease=i=>i===1?0:timeOrigins[i===2?1:0][0]/30

// Replays save the release point with the flight. Old ones only know the
// ground path, so keep their original constant height.
export function timePoint(s){
  if(!s.origin)return {x:s.x,y:s.y,height:1.2}
  const travel=(s.x-s.origin.x)*s.dx+(s.y-s.origin.y)*s.dy
  return launchPoint(s,timeOrigins[+s.ultimate],1.2,travel)
}

export function timeReduction(u){
  if(u.hero.id!==118||!u.ranks[1])return 0
  return .075+.015*(u.ranks[1]-1)
}

export const hourglassSpeed=u=>65+65*(u.level-1)/14
export function timeSpeed(u,t){
  const passive=u.hourglass>t?hourglassSpeed(u):0
  return passive+(u.flux?.until>t?u.flux.speed:0)
}


function trajectory(u,start,v,spec){
  const length=Math.hypot(v.x,v.y)
  const dx=length?v.x/length:1,dy=length?v.y/length:0
  const left=flightRange(start,dx,dy,spec.reach)
  return {x:start.x,y:start.y,u,dx,dy,left,width:spec.width}
}

// Aiming projects current visible positions. Flight tests every unit again each tick.
export function timePreview(g,u,v,spec){
  const b=trajectory(u,u,v,spec)
  const target=unitContact(g,b,b.left,e=>g.concealed(e,u.team))?.first
  const ultimate=spec===shape(u.hero,2)
  if(!target&&!ultimate)return null
  const center=target||{x:b.x+b.dx*b.left,y:b.y+b.dy*b.left}
  return {center,radius:ultimate?6:4,target}
}

export function castTime(g,u,i,{start,v,hit,color}){
  const rank=u.ranks[i]-1
  u.hourglass=g.time+2
  if(i===1){
    g.effect('ring',u,u,color,.4,9).timeSpell='flux'
    for(const a of g.heroes){
      if(!a.hp||a.team!==u.team||Math.hypot(a.x-u.x,a.y-u.y)>9)continue
      const flux=a.flux={damage:0,until:g.time+2,speed:fluxSpeed(rank),rate:fluxRate(rank)}
      g.later(a,2,()=>{
        if(a.flux!==flux)return
        restore(g,a,fluxHealing(flux),u)
        a.flux=null
      })
    }
    return
  }
  const spec=shape(u.hero,i)
  g.timeShots.push(prepareShot(g,{...trajectory(u,start,v,spec),reach:spec.reach,
    rank,hit,color,ultimate:i===2,magic:u.magic||0},timeRelease(i)))
}

function affect(g,b,center,radius,damage,slow=0){
  g.effect('ring',center,center,b.color,.4,radius).timeSpell=b.ultimate?'lapse':'bomb'
  for(const e of g.enemies(b.u,radius,center)){
    if(!b.hit(e,0,0,0,false,damage)||!e.hp||!slow||e.indomitable>g.time)continue
    const duration=(b.ultimate?1:2)*controlDuration(e,g.time)
    if(b.ultimate){
      e.lapseSlow=g.time+duration
      disable(g,b.u,e,g.time+duration,'silence',b.hit)
      if(e.beam>g.time){e.beam=g.time;e.busy=g.time}
    }else{
      e.timeSlow=g.time+duration
      e.timeRate=slow
    }
  }
}

function attach(g,b,e){
  const {rank,magic}=b
  if(!b.hit(e,0,0,0,false,bombHit(rank,magic)))return
  const bomb=e.bomb={until:g.time+3,color:b.color,damage:bombDamage(rank,magic),slow:bombSlow(rank),explode(){
    if(e.bomb!==bomb)return
    e.bomb=null
    affect(g,b,e,4,bomb.damage,bomb.slow)
  }}
  if(!e.hp)bomb.explode()
  else g.later(e,3,bomb.explode)
}

export function advanceTimeShots(g,dt){
  if(g.timeFields.length)g.timeFields=g.timeFields.filter(f=>{
    if(g.time<f.until)return true
    affect(g,f.shot,f,6,fieldBlast(f.shot))
    return false
  })
  if(!g.timeShots.length)return
  g.timeShots=g.timeShots.filter(b=>{
    let elapsed=dt
    if(b.drawing){
      elapsed=releaseShot(g,b,dt)
      if(elapsed===null)return false
      if(b.drawing)return true
      // Displacement during the throw can change the distance to the edge.
      b.origin={x:b.x,y:b.y}
      b.left=flightRange(b,b.dx,b.dy,b.reach)
    }
    const step=Math.min(b.left,elapsed*timeShotSpeed)
    const contact=unitContact(g,b,step)?.first
    b.x+=b.dx*step;b.y+=b.dy*step;b.left-=step
    if(!contact&&b.left>1e-8)return true
    if(b.ultimate){
      const {x,y}=contact||b
      const warning=g.warn(b.u,{x,y},6,5)
      warning.kind='timeLapse'
      const field={x,y,shot:b,until:warning.at}
      g.timeFields.push(field)
      affect(g,b,field,6,fieldDamage(b),1)
    }else if(contact)attach(g,b,contact)
    return false
  })
}
