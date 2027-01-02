import {fork} from './unit.js'
import {committedRoute} from './strike-motion.js'
import {projectHalberd} from './lu-bu.js'
import {advanceTime,tickRate} from './match-clock.js'
import {intercept,rocketBox,rocketStep,rocketCenter,rocketBlast,sunBox,sunBlast} from './projectiles.js'
import {dropsBefore,applyDrop,walkAfterDrop} from './ordnance-path.js'
import {controlDuration} from './boots.js'
import {sunSpeed,slowArrow,sunStun} from './hou-yi.js'
import {inSight} from './vision.js'
import {inField,fieldDiagonal} from './nav.js'
import {projectileStride} from './stride.js'
import {projectSequence} from './team-aid.js'
import {advanceNimbus,copyNimbus,endRecall,shroudGuardEnd} from './wukong.js'
import {curtainReady,darkCurtain} from './weapons.js'
import {dist} from './kits.js'

const ready=(p,team)=>!p.drawing&&p.u.team===team&&!p.u.retired
export const pendingGlobal=(g,team)=>g.rockets?.some(p=>ready(p,team))||g.sunArrows?.some(p=>ready(p,team))

// A hero who dies or spends Shroud on one blast can let a later
// projectile through. Keep each defender's hit history private.
function screen(g,body,shot,at,stun){
  const e=body.target
  if(!body.hp||body.invulnerable>at||e.untargetableUntil>at)return
  const {u,damage:power,rocket}=shot
  const guard=e.teleportGuards||g.practice?.guard.has(e)
  const hit={u,at,stun,power:guard?0:power,spell:true,shot:rocket&&!guard?shot:null}
  body.prior.push(hit)
  const event=projectSequence(g,e,body.prior,e,u.team).at(-1)
  if(event?.hit!==hit)return
  if(event.blocked==='Shroud')body.invulnerable=shroudGuardEnd(at)
  if(event.blocked)return
  body.hp=event.hp
  if(!body.hp&&curtainReady(e,at)){
    const saved=fork(e)
    darkCurtain(saved,at)
    body.hp=1
    body.invulnerable=saved.invulnerable
  }
  // A shield still takes a hit. Under physical immunity the rocket
  // needs missing HP for its magic hit, and the arrow needs its stun.
  const interrupts=rocket?event.hp<e.max:stun&&!event.controlImmune&&!event.cleansed
  if(body.recall&&!guard&&(!(e.immune>at)||interrupts))endRecall(body)
  if(!rocket&&body.hp&&!event.cleansed){
    const runner=body.runner??=fork(e)
    if(stun&&!event.controlImmune)body.stun=at+stun*controlDuration(e,at)
    slowArrow({time:at},runner,shot.rank)
  }
}

// Only a hero can set off these blasts. Sample the same accelerating
// box as combat before each walk, without consulting unseen blockers.
export function globalSplashes(g,team,horizon,hidden){
  const blasts=[]
  if(g.replay||!pendingGlobal(g,team))return blasts
  const shots=[]
  function add(p,rocket){
    if(ready(p,team)&&inSight(g,p,team))shots.push({...p,rocket})
  }
  for(const p of g.rockets??[])add(p,true)
  for(const p of g.sunArrows??[])add(p,false)
  if(!shots.length)return blasts
  const bodies=[]
  const viewer=team===g.player.team?g.player:shots[0].u
  for(const e of g.heroes){
    if(!e.hp||e.retired||e.team===team||hidden?.has(e)||g.concealed(e,team))continue
    const dash=!e.halberd&&!e.recall&&committedRoute(g,viewer,e)
    const track=!dash&&!e.halberd&&!e.recall&&team===g.player.team&&projectileStride(g,g.player,e)
    const dir=track&&{x:track.dx,y:track.dy}
    const body={x:e.x,y:e.y,hp:e.hp,team:e.team,target:e,invulnerable:e.invulnerable,
      recall:e.recall,dash,path:track&&{dir,speed:track.speed},prior:[]}
    if(e.nimbus)copyNimbus(body,e)
    bodies.push(body)
  }
  if(!bodies.length)return blasts
  const moving=bodies.filter(b=>b.target.halberd||b.dash)
  const drops=dropsBefore(g,horizon+1e-8,team)
  // Cannon resolves before marked bombs, Sun Arrow after them.
  function bombs(time){
    while(drops[0]?.time<=time){
      const drop=drops.shift()
      for(const b of bodies)applyDrop(g,b,drop)
    }
  }
  let left=shots.length
  for(let n=1;left;n++){
    const time=advanceTime(g.time,n/tickRate)
    if(time>horizon+1e-8)break
    for(const b of moving){
      if(b.target.halberd)projectHalberd(b,b.target,time)
      else if(b.dash){
        if(b.stun>time){b.dash=null;continue}
        const point=b.dash(time)
        b.x=point.x
        b.y=point.y
      }
    }
    for(const p of shots){
      if(p.done)continue
      if(!p.rocket&&drops.length)bombs(time)
      const step=p.rocket?rocketStep(p,1/tickRate):sunSpeed/tickRate
      const hit=intercept({time},p,step,p.rocket?rocketBox:sunBox,bodies)
      if(!hit){
        p.x+=p.dx*step;p.y+=p.dy*step;p.travel+=step
        if(inField(p)&&(p.rocket||p.travel<fieldDiagonal))continue
      }
      p.done=true
      left--
      if(!hit)continue
      const center=p.rocket?rocketCenter(p,p.dx,p.dy,hit.distance):{x:hit.first.x,y:hit.first.y}
      const radius=p.rocket?rocketBlast:sunBlast
      blasts.push({center,radius,at:time,u:p.u,rank:p.rank,power:p.damage,rocket:p.rocket})
      if(left)for(const b of bodies)if(dist(b,center)<=radius)
        screen(g,b,p,time,!p.rocket&&b===hit.first?sunStun(p.travel+hit.distance):0)
    }
    if(!left)break
    if(drops.length)bombs(time)
    for(const b of bodies){
      if(b.recall&&b.recall<=time)b.hp=0
      if(!b.hp)continue
      if(b.nimbus)advanceNimbus(b,time)
      else if(b.path&&!(b.stun>time))walkAfterDrop(g,b,b.path,time)
    }
  }
  return blasts
}
