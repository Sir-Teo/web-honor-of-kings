import {projectHalberd} from './lu-bu.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {blastMotion} from './river-motion.js'
import {defenseMotion,homingMotion} from './homing-arrival.js'
import {supportDash} from './support-motion.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {fieldDiagonal,inField} from './nav.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {sunSpeed} from './hou-yi.js'
import {nimbusPoint,recallTick,shroudGuardEnd} from './wukong.js'
import {intercept,sunBox,sunBlast,rocketBox,rocketCenter,rocketContact,rocketStep,rocketBlast} from './projectiles.js'

const horizon=.9
const visible=(g,u,p)=>p.u.team!==u.team&&!p.u.retired&&!p.drawing&&inSight(g,p,u.team,u)

// Advance one private flight through the same pre-walk segment as the
// match. An immunity can expire while a hero is already inside the box.
function fly(frame,p){
  const step=p.rocket?rocketStep(p,1/tickRate):sunSpeed/tickRate
  const hit=intercept(frame,p,step,p.rocket?rocketBox:sunBox)
  if(!hit){
    p.x+=p.dx*step;p.y+=p.dy*step;p.travel+=step
    if(inField(p)&&(p.rocket||p.travel<fieldDiagonal))return
  }
  p.done=true
  return hit
}

function flight(p,rocket){
  return {u:p.u,x:p.x,y:p.y,dx:p.dx,dy:p.dy,travel:p.travel||0,rocket}
}

// The shot pass precedes the rider’s movement. A Flash landing has
// already canceled Recall and must not inherit any remaining travel.
function advanceReturn(h,at){
  if(!h.recall)return
  if(h.recall>at){
    if(h.unit.nimbus)nimbusPoint(h.unit,at,h)
    return
  }
  h.recall=0
  h.x=h.unit.spawn.x;h.y=h.unit.spawn.y
}

// Interception and splash use the same pose. Sample before the sweep
// so the hero cannot dodge with the walk on the impact tick.
function place(hero,point){
  hero.x=point.x
  hero.y=point.y
}

// The local defender can keep steering after a dash. Other predictions
// see only committed movement, never a held stick on another hero.
const advance=u=>u.leap||u.sweepDash?.kind==='advance'
const committed=u=>advance(u)||strikeDash(u)
const shotRoute=(g,u)=>advance(u)?homingMotion(g,u):blastMotion(g,u)??defenseMotion(g,u)

// An ally's committed dash can intercept the shot or uncover a teammate.
// Keep a supplied route or Flash landing fixed to its own forecast.
function shotMotion(g,heroes,walker,walk,landing){
  // Reuse one visible approach scan per interceptor. A vault moves
  // after projectiles, so its position is the previous tick's step.
  const moving=[]
  for(const h of heroes){
    const u=h.unit
    if(u===landing||!u.halberd&&(h===walker||!committed(u)))continue
    moving.push({h,route:advance(u)&&supportDash(g,u,g.player?.team)})
  }
  return at=>{
    if(walker)place(walker,walk(at))
    for(const {h,route} of moving){
      if(h.unit.halberd)projectHalberd(h,h.unit,at)
      else place(h,route?route(at):strikeDashPoint(g,h.unit,at))
    }
  }
}

function timedContact(g,p,rocket,shape,subject,walk){
  const frame={time:g.time,heroes:[]}
  for(const h of g.heroes)if(h.team!==p.u.team&&h.hp){
    frame.heroes.push({unit:h,x:h.x,y:h.y,hp:h.hp,team:h.team,invulnerable:h.invulnerable,recall:recallTick(h,g.time)})
  }
  const walker=walk&&frame.heroes.find(h=>h.unit===subject)
  const move=shotMotion(g,frame.heroes,walker,walk)
  const path=flight(p,rocket)
  for(let n=1;!path.done&&path.travel<fieldDiagonal;n++){
    const at=frame.time=advanceTime(g.time,n/tickRate)
    if(walker&&n>horizon*tickRate)return
    move(at)
    const hit=fly(frame,path)
    if(hit){
      const {first,distance}=hit
      const center=rocket?rocketCenter(path,path.dx,path.dy,distance):{x:first.x,y:first.y}
      // A late entry at distance zero belongs to this tick. Never
      // round it back onto the last protected frame in team forecasts.
      const part=rocket?rocketContact(path,distance):distance/sunSpeed
      const wait=n>1&&part<1e-8?n/tickRate:(n-1)/tickRate+part
      return {first:first.unit,point:first,walker,positions:frame.heroes,center,wait,at,shot:p,shape,rocket,radius:rocket?rocketBlast:sunBlast}
    }
    // A projectile gets the last chance to interrupt a tied Recall.
    for(const h of frame.heroes)advanceReturn(h,at)
  }
}

// Defenders know their teammates' positions even when the shooter is
// in fog. Only project steering for the subject of a local forecast.
// Bot dodges and portal checks never receive player steering.
export function shotContact(g,p,rocket,subject,route){
  const walk=subject&&(route??shotRoute(g,subject))
  const shape=rocket?rocketBox:sunBox
  if(walk||g.heroes.some(h=>h.team!==p.u.team&&h.hp&&(h.invulnerable>g.time||h.recall||h.halberd||committed(h))))
    return timedContact(g,p,rocket,shape,subject,walk)
  const hit=intercept(g,p,rocket?Infinity:fieldDiagonal-(p.travel||0),shape)
  if(!hit)return
  const {first,distance}=hit
  const center=rocket?rocketCenter(p,p.dx,p.dy,distance):first
  const wait=rocket?rocketContact(p,distance):distance/sunSpeed
  return {first,center,wait,at:impactTime(g.time,wait),shot:p,shape,rocket,radius:rocket?rocketBlast:sunBlast}
}

export function exposedToShot(u,hit){
  const moving=u.nimbus||u.halberd||committed(u)||hit.walker?.unit===u
  const point=moving&&hit.positions?.find(h=>h.unit===u)||u
  return !(point.invulnerable>hit.at||u.untargetableUntil>hit.at||u.invulnerable>hit.at||u.recall&&point.recall<hit.at-1e-8)&&
    dist(point,hit.center)<=hit.radius
}

// Warn about geometry only. Do not read the distant shooter's equipment,
// rank or position. The live collision still runs before the next walk.
export function shotWarning(g){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
     !g.rockets.length&&!g.sunArrows.length)return
  let first
  function check(p,rocket){
    if(!visible(g,u,p))return
    const hit=shotContact(g,p,rocket,u)
    if(!hit||hit.at>g.time+horizon+1e-8||first&&first.at<=hit.at||!exposedToShot(u,hit))return
    first=hit
  }
  // Keep the match's impact order when both projectiles land this tick.
  for(const p of g.rockets)check(p,true)
  for(const p of g.sunArrows)check(p,false)
  return first
}

// Move the hero, not just the blast check. Vacating the line can move
// the first interception behind the old position or remove it entirely.
function flashContact(g,u,point,shots){
  const frame={time:g.time,heroes:[]}
  for(const h of g.heroes){
    if(h.team!==u.team||!h.hp)continue
    const landing=h===u&&point
    const {x,y}=landing||h
    const hero={unit:h,x,y,hp:h.hp,team:h.team,shroud:h.shroud,invulnerable:h.invulnerable,
      untargetableUntil:h.untargetableUntil,recall:landing?0:recallTick(h,g.time)}
    frame.heroes.push(hero)
  }
  // Compare the held walk with a fixed Flash landing. Never carry
  // current movement into the destination preview.
  const walk=!point&&shotRoute(g,u)
  const walker=walk&&frame.heroes.find(h=>h.unit===u)
  // Immunity can expire while the projectile still overlaps a blocker.
  const move=shotMotion(g,frame.heroes,walker,walk,point&&u)
  const flights=shots.map(s=>({...s}))
  let left=flights.length
  for(let i=1;left&&i<=horizon*tickRate;i++){
    const at=frame.time=advanceTime(g.time,i/tickRate)
    move(at)
    for(const p of flights){
      if(p.done)continue
      const hit=fly(frame,p)
      if(!p.done)continue
      left--
      if(!hit)continue
      const center=p.rocket?rocketCenter(p,p.dx,p.dy,hit.distance):hit.first
      const blast={at,center,radius:p.rocket?rocketBlast:sunBlast}
      for(const h of frame.heroes){
        if(!exposedToShot(h,blast))continue
        if(h.shroud>at){h.shroud=0;h.invulnerable=shroudGuardEnd(at);continue}
        // Physical immunity still leaves arrow control or a wounded
        // hero's missing-health magic damage from the cannon.
        const {unit}=h
        if(unit.immune>at&&(p.rocket?h.hp>=unit.max:unit.indomitable>at))continue
        if(unit!==u){
          if(!(unit.immune>at)||p.rocket||hit.first===h)h.recall=0
          continue
        }
        return {at,rocket:p.rocket,direct:hit.first===h}
      }
    }
    // All shots on the return tick resolve before Recall moves the hero.
    for(const h of frame.heroes){
      if(h.unit===u&&h.recall&&h.recall<=at)return
      advanceReturn(h,at)
    }
  }
}

// A bot can test its own landing independently of the player's HUD.
export function flashShot(g,point,actor){
  const u=actor??g.player
  if(!point||g.replay||g.winner!=null||!u.hp||u.teleportGuards||g.practice?.guard.has(u)||
    !actor&&(g.botPlayer||g.settings.shotWarnings===false)||!g.rockets.length&&!g.sunArrows.length)return
  const shots=[]
  function add(p,rocket){
    if(visible(g,u,p))shots.push(flight(p,rocket))
  }
  // Match resolves cannons before arrows on a tied tick.
  for(const p of g.rockets)add(p,true)
  for(const p of g.sunArrows)add(p,false)
  if(!shots.length)return
  const hit=flashContact(g,u,point,shots)
  if(hit)return {clear:false,at:hit.at,label:hit.direct?
    hit.rocket?'In cannon path':'In arrow path':hit.rocket?'Cannon splash':'Arrow splash'}
  const escape=flashContact(g,u,null,shots)
  if(escape)return {clear:true,at:escape.at,label:escape.rocket?'Clears cannon':'Clears arrow'}
}
