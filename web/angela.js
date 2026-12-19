import {fireSpeed,cinderSpeed} from './projectiles.js'
import {controlDuration} from './boots.js'
import {shape} from './aim.js'

export function flameDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  return [280+56*rank+.3*magic,125+25*rank+.2*magic,150+40*rank+.21*magic][i]
}
export const beamShield=u=>850+450*(u.ranks[2]-1)+.88*(u.magic||0)
export const cinderSlow=u=>.3+.06*(u.ranks[1]-1)
export const burnPerStack=u=>10+(u.level-1)*10/14+.02*(u.magic||0)

export function castAngela(g,u,i,{start,v,aim,range,shift,hit,shield}){
  const {reach,width}=shape(u.hero,i),power=flameDamage(u,i),t=g.time
  if(i===2){
    u.beam=t+2;u.beamStart=t;u.busy=u.beam
    shield(beamShield(u),2)
    u.preBeamImmunity=u.indomitable||0
    u.indomitable=Math.max(u.preBeamImmunity,u.beam)
    for(let j=0;j<12;j++)g.later(u,j/6,()=>{
      if(u.beam<=g.time||u.beamStart!==t)return
      const {x,y}=u.face
      for(const e of g.enemies(u,reach+width)){
        const dx=e.x-u.x,dy=e.y-u.y,d=dx*x+dy*y
        if(d>=0&&d<=reach&&Math.abs(dx*y-dy*x)<=width)hit(e,1,0,0,false,power)
      }
    })
    return
  }
  const shot={u,life:u.life,hit,left:reach,power,release:t+.12}
  if(i===1){
    g.fireballs.push({...shot,...start,v,width,slow:cinderSlow(u)})
    return
  }
  const focus=shift(start,v,aim?9:Math.max(3,range))
  const struck=new Set()
  for(let j=-2;j<=2;j++){
    const origin=shift(start,{x:-v.y,y:v.x},j*.8)
    const dx=focus.x-origin.x,dy=focus.y-origin.y,d=Math.hypot(dx,dy)
    g.fireballs.push({...shot,...origin,release:shot.release+.04*Math.abs(j),
      v:d?{x:dx/d,y:dy/d}:v,width:.95,struck,seen:new Set()})
  }
}

function sweep(g,p,dt){
  // The five balls leave at different times. Defeat cancels the remaining
  // windups, while a released ball and its ground effect finish unaided.
  if(!p.launched){
    if(p.life!==p.u.life)return false
    if(g.time<p.release)return true
    p.launched=true
  }
  if(g.time<=p.release)return true
  const step=Math.min(p.left,(p.slow?cinderSpeed:fireSpeed)*Math.min(dt,g.time-p.release))
  const along=e=>(e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y
  const targets=g.enemies(p.u,step+p.width,p).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&
    !p.seen?.has(e)&&along(e)>=0&&along(e)<=step+1e-8&&
    Math.abs((e.x-p.x)*p.v.y-(e.y-p.y)*p.v.x)<=p.width)
  for(const e of targets.sort((a,b)=>along(a)-along(b))){
    if(p.slow){
      vortex(g,p,e)
      return false
    }
    p.seen.add(e)
    if(p.hit(e,1,0,0,false,p.power*(p.struck.has(e)?.3:1)))p.struck.add(e)
    if(e.hero)return false
  }
  p.x+=step*p.v.x;p.y+=step*p.v.y;p.left-=step
  if(p.left>1e-7)return true
  if(p.slow)vortex(g,p)
  return false
}

function vortex(g,p,first){
  const {x,y}=first||p
  g.cinders.push({...p,x,y,first,start:g.time,ticks:0})
}

export function advanceFire(g,dt){
  if(g.fireballs.length)g.fireballs=g.fireballs.filter(p=>sweep(g,p,dt))
  if(!g.cinders.length)return
  g.cinders=g.cinders.filter(c=>{
    while(c.ticks<6&&g.time+1e-8>=c.start+c.ticks*.5){
      for(const e of g.enemies(c.u,3,c)){
        const stun=!c.ticks&&e===c.first?1:0
        if(!c.hit(e,1,stun,0,false,c.power)||!e.hp||e.indomitable>g.time)continue
        e.cinderSlow=g.time+1.5*controlDuration(e,g.time)
        e.cinderRate=c.slow
      }
      c.ticks++
    }
    return g.time<c.start+3
  })
}
