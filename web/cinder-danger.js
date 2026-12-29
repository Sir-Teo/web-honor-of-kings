import {cinderContact,cinderFrames,cinderHits,inCinders} from './cinder-contacts.js'
import {cinderPath} from './angela-path.js'
import {inSight} from './vision.js'
import {reacted,reactionTime} from './difficulty.js'
import {tickRate} from './match-clock.js'
import {strikeDash} from './strike-motion.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {exposed} from './bot-common.js'

// Collision runs before walking. Even a route that clears the vortex
// must not turn a near miss into the first hit of the flying orb.
function intercepts(p,t,impact,position){
  const {x,y,v,front,width,left}=p
  const step=cinderPath.speed/tickRate
  const ticks=Math.round((impact-t)*tickRate)
  for(let i=1;i<=ticks;i++){
    const pt=position(t+i/tickRate)
    const a=pt.x-x,b=pt.y-y,d=a*v.x+b*v.y
    if(d>Math.min(left,i*step)+front+1e-8||d<(i-1)*step)continue
    if(Math.abs(a*v.y-b*v.x)<=width+1e-8)return true
  }
  return false
}

// Find a point beyond every future pulse along this ray. A moving
// circle can cross the ray even when the hero starts outside it.
function clearance(h,v,frames){
  let d=0
  for(const {center,radius} of frames){
    const x=h.x-center.x,y=h.y-center.y,b=x*v.x+y*v.y
    const disc=b*b+radius*radius-x*x-y*y
    if(disc>=0)d=Math.max(d,Math.sqrt(disc)-b)
  }
  return d
}

function cinderExit(g,h,danger,manual){
  const {shot,first,stun,count}=danger
  const direct=shot&&danger.zone.first===h
  // After a sidestep the shot keeps going. A second body or the end
  // of its path can still put the same hero inside the drifting area.
  const zone=direct?cinderContact(g,shot,e=>e===h||g.concealed(e,h.team)):danger.zone
  const frames=direct?cinderFrames(g,zone):danger.frames
  const angle=direct?Math.atan2(shot.v.x,-shot.v.y):Math.atan2(h.y-first.center.y,h.x-first.center.x)
  const start=g.time+(manual?1/tickRate:0)
  let best=Infinity,exit
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8,v={x:Math.cos(a),y:Math.sin(a)}
    const speed=g.walkSpeed(h,v)
    if(!(speed>0))continue
    v.d=clearance(h,v,frames)+.35
    if(direct){
      const side=(h.y-shot.y)*shot.v.x-(h.x-shot.x)*shot.v.y
      const rate=v.y*shot.v.x-v.x*shot.v.y
      if(Math.abs(rate)<.25)continue
      v.d=Math.max(v.d,(shot.width+.2-side*Math.sign(rate))/Math.abs(rate))
    }
    const position=at=>{
      const d=Math.min(v.d,Math.max(0,at-start)*speed)
      return {x:h.x+d*v.x,y:h.y+d*v.y}
    }
    if(shot&&intercepts(shot,g.time,zone.start,position))continue
    let hits=0,shroud=h.shroud
    for(const f of frames){
      if(h.invulnerable>f.at||h.untargetableUntil>f.at||!inCinders(f,position(f.at)))continue
      if(shroud>f.at)shroud=0
      else hits++
    }
    if(hits>=count&&!stun)continue
    const end=position(Infinity)
    const score=hits*10+v.d/speed+.01*dist(end,h.spawn)
    if(score>=best||!clearLine(h,end)||exposed(g,h,end))continue
    best=score
    exit=v
  }
  return exit
}

export function cinderDanger(g,h,dt){
  const t=g.time
  if(g.replay||g.winner!=null||!h.hp||h.teleportGuards||g.practice?.guard.has(h)||
    dt==null&&g.settings.shotWarnings===false)return
  let danger
  function check(effect,shot){
    if(effect.u.team===h.team||effect.u.retired||!inSight(g,effect,h.team,h))return
    if(dt!=null&&!(effect.first===h&&t-effect.start>=reactionTime(g,h))&&!reacted(g,h,effect,dt))return
    const zone=shot?cinderContact(g,shot,e=>g.concealed(e,h.team)):effect
    const frames=cinderFrames(g,zone,Infinity,h),hits=cinderHits(frames,h)
    if(!hits||h.recall&&h.recall<hits.first.at-1e-8)return
    if(!danger||hits.first.at<danger.first.at)danger={...hits,shot,zone,frames}
  }
  for(const p of g.fireballs)if(p.slot&&p.launched)check(p,p)
  for(const c of g.cinders)check(c)
  if(!danger)return
  if(!(strikeDash(h)||h.stun>t||h.beam>t||h.teleport||h.hammerDash||h.mechJump))
    danger.exit=cinderExit(g,h,danger,dt==null)
  return danger
}

// Finish the short clearance margin after the last predicted contact
// disappears, provided the same hazard is still visible.
const exits=new WeakMap()
export function evadeCinders(g,u,dt){
  if(!g.cinders.length&&!g.fireballs.length)return false
  const danger=cinderDanger(g,u,dt)
  if(danger?.exit){
    const v=danger.exit
    exits.set(u,{effect:danger.shot||danger.zone,v,until:g.time+.12,life:u.life})
    g.walk(u,v,dt,v.d)
    return true
  }
  const saved=exits.get(u)
  if(!saved)return false
  const {effect,v,until,life}=saved
  if(!danger&&life===u.life&&until>g.time&&!u.recall&&
      (g.fireballs.includes(effect)||g.cinders.includes(effect))&&inSight(g,effect,u.team,u)){
    const d=Math.min(.35,g.walkSpeed(u,v)*dt)
    const end={x:u.x+v.x*d,y:u.y+v.y*d}
    if(clearLine(u,end)&&!exposed(g,u,end)){
      g.walk(u,v,dt,d)
      return true
    }
  }
  exits.delete(u)
  return false
}
