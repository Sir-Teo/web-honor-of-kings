import {spinFrames,spinPower,visibleSpin,warriorContacts,spinSource,exposedToSpin,physicalSpinFrames,spinExposure,spinRoute} from './spin-contacts.js'
import {walkLocked} from './ground-steering.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {reacted} from './difficulty.js'
import {tickRate} from './match-clock.js'
import {exposed} from './bot-common.js'

// Evaluate the actual contacts along each escape. An attempted escape
// through Wuyan's rim can cost more HP than staying inside for one hit.
function escape(g,h,{frames,standing,physical,sweep=frames},manual){
  // Aim for the outer blast boundary while it is still a threat.
  // Stopping just beyond the smaller burn circle can waste a clean exit.
  const last=frames[0].blast?frames[0]:frames.at(-1)
  const center=last.center
  const from=dist(h,center)>.01?Math.atan2(h.y-center.y,h.x-center.x):
    Math.atan2(h.spawn.y-h.y,h.spawn.x-h.x)
  const start=g.time+(manual?1/tickRate:0)
  let best=Infinity,exit
  for(let i=0;i<16;i++){
    const angle=from+i*Math.PI/8,v={x:Math.cos(angle),y:Math.sin(angle)}
    const speed=g.walkSpeed(h,v)
    const x=h.x-center.x,y=h.y-center.y,b=x*v.x+y*v.y
    const boundary=Math.sqrt(Math.max(0,b*b+last.radius**2-x*x-y*y))-b
    if(!(speed>0)||boundary>=(last.at-start)*speed-1e-8)continue
    // A dash may hit on the way to a point already clear of the hero.
    v.d=Math.max(.45,boundary+.45)
    const end={x:h.x+v.x*v.d,y:h.y+v.y*v.d}
    if(!clearLine(h,end)||exposed(g,h,end))continue
    const position=at=>{
      const travel=Math.min(v.d,Math.max(0,at-start)*speed)
      return {x:h.x+v.x*travel,y:h.y+v.y*travel}
    }
    let cost=0
    if(physical)cost=spinExposure(h,physical,position).standing
    else for(const frame of sweep)cost+=spinPower(frame,position(frame.at))
    const score=cost+v.d/speed+.01*dist(end,h.spawn)
    if(cost>=standing||score>=best)continue
    best=score
    exit=v
  }
  return exit
}

export function spinDanger(g,h,dt){
  const t=g.time
  if(g.replay||g.winner!=null||!h.hp||h.teleportGuards||g.practice?.guard.has(h)||
    dt==null&&g.settings.shotWarnings===false)return
  let danger
  const ready=dt==null?undefined:cast=>reacted(g,h,cast,dt)
  const physical=physicalSpinFrames(g,h,ready)
  if(physical){
    const {contact,first,standing,blocked,powers}=spinRoute(g,h,physical)
    if(first&&(first.hammer||!h.recall||h.recall>=contact.at-1e-8)){
      const frames=physical.filter(f=>!f.smash&&f.u===first.u&&(!f.hammer||powers.has(f)))
      const edge=first.hammer&&powers.get(first)>first.spin.power
      danger={frames,first,edge,count:frames.length,standing,physical,blocked}
    }
  }
  const heroes=g.heroes
  for(let i=0;i<heroes.length;i++){
    const u=heroes[i]
    if(!(u.whirls||u.warrior)||!visibleSpin(g,u,h))continue
    if(ready&&!ready(spinSource(u)))continue
    const remaining=spinFrames(g,u,Infinity,undefined,h)
    if(!remaining?.length)continue
    const frames=u.warrior?warriorContacts(g,h,remaining):remaining.filter(f=>exposedToSpin(h,f))
    const first=frames[0]
    if(!first||danger&&first.at>=danger.first.at)continue
    const standing=frames.reduce((sum,f)=>sum+f.power,0)
    // The exit arrow must also avoid burns outside the current route.
    const sweep=u.warrior?remaining.filter(f=>exposedToSpin(h,f)):frames
    danger={frames,first,edge:false,count:frames.length,standing,sweep}
  }
  if(!danger)return
  if(danger.first.whirl||danger.first.warrior||danger.first.hammer){
    danger.entering=dist(h,danger.first.center)>danger.first.radius
    if(danger.entering||h.nimbus||walkLocked(g,h))return danger
  }
  if(!(h.stun>t||h.beam>t||h.teleport||h.hammerDash||h.mechJump))
    danger.exit=escape(g,h,danger,dt==null)
  return danger
}

export function evadeSpin(g,h,dt){
  // Melee fighters can keep trading. Ranged heroes, retreating fighters
  // and those low enough to die to the next rotations make space.
  if(h.range<=4&&!h.retreat&&h.hp>h.max*.4||h.hurricane||h.mechSpin)return false
  const exit=spinDanger(g,h,dt)?.exit
  if(!exit)return false
  g.walk(h,exit,dt,exit.d)
  return true
}
