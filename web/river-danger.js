import {dangerGap,dangerSources,riverBeat,riverMoves} from './river-attacks.js'
import {combatSpeed,homingMotion} from './homing-arrival.js'
import {halberdPoint,leapDuration} from './lu-bu.js'
import {steeringPath} from './ground-steering.js'
import {ridePath} from './wukong.js'
import {protectedFromGust} from './falcon.js'
import {phaseOf} from './river-clock.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {inSight} from './vision.js'
import {clearLine} from './nav.js'
import {distanceOut} from './ground-route.js'
import {walkLocked,walkStep,unsafeWalk} from './ground-danger.js'
import {dist} from './kits.js'

const dt=1/tickRate

// Count only beats that can affect the player. A boss can leave in
// mid-roar and an immunity can expire between two contacts.
function contacts(g,u,b,z,recall=u.recall){
  const gust=z.kind==='gust'
  if(gust&&b.stun>g.time)return []
  const end=b.training||gust?Infinity:phaseOf(b).until??Infinity
  const times=[]
  for(let i=z.index;i<(z.count??1);i++){
    const due=i===z.index?z.at:riverBeat(z,i)
    const at=impactTime(g.time,due-g.time)
    if(at>=end||recall&&recall<=at)break
    if(gust?u.untargetableUntil>at||protectedFromGust(u,at):
      u.immune>at||u.invulnerable>at||u.teleportGuards||g.practice?.guard.has(u))continue
    times.push(at)
  }
  return times
}

// A sweep can also be escaped across its straight back edge.
function clearance(u,v,z){
  const rim=distanceOut(u,v,z)
  if(z.kind!=='sweep')return rim
  const back=-(v.x*z.face.x+v.y*z.face.y)
  if(back<=0)return rim
  const depth=(u.x-z.x)*z.face.x+(u.y-z.y)*z.face.y
  return Math.min(rim,Math.max(0,depth)/back)
}

function walkDistances(g,u,v,times,walkFirst){
  let distance=0,i=1
  return times.map(at=>{
    // The local hero normally updates before the neutral monsters.
    // Training targets appended later can have the opposite order.
    const ticks=Math.round((at-g.time)*tickRate)-(walkFirst?0:1)
    for(;i<=ticks;i++)distance+=walkStep(g,u,v,advanceTime(g.time,i*dt),dt)
    return distance
  })
}

function exitRoute(g,u,b,z,times){
  if(walkLocked(g,u)||u.fearUntil>g.time)return
  const walkFirst=g.units.indexOf(u)<g.units.indexOf(b)
  const reach=v=>walkDistances(g,u,v,times,walkFirst)
  const common=u.hero.id===153?null:reach(u.face)
  if(common&&common.at(-1)<=-dangerGap(u,z)+1e-8)return
  const away=u.x===z.x&&u.y===z.y?Math.atan2(u.spawn.y-u.y,u.spawn.x-u.x):Math.atan2(u.y-z.y,u.x-z.x)
  let best=Infinity,exit
  for(let i=0;i<(z.kind==='sweep'?25:24);i++){
    const angle=away+i*Math.PI/12
    const v=i===24?{x:-z.face.x,y:-z.face.y}:{x:Math.cos(angle),y:Math.sin(angle)}
    const budgets=common??reach(v)
    const gap=clearance(u,v,z)
    const lost=budgets.findIndex(d=>d>gap+1e-8)
    if(lost<0)continue
    const d=Math.min(gap+.25,budgets[lost])
    const end={x:u.x+d*v.x,y:u.y+d*v.y}
    const cost=lost*10+gap/budgets[lost]+.003*dist(end,u.spawn)
    if(cost>=best||dangerGap(end,z)<=1e-8||!clearLine(u,end)||unsafeWalk(g,u,z,v,end,false))continue
    best=cost
    exit={...v,d,partial:lost>0,avoided:times.length-lost}
  }
  return exit
}

// Lu Bu can be hit during windup and on the landing tick. A held
// direction resumes after recovery, while a flick is spent in flight.
function leapRoute(g,u,fightAt,walkFirst){
  const {move,attack}=g.input
  if(attack||!move.x&&!move.y)return at=>halberdPoint(u,at)
  const {start,to}=u.halberd
  const walkFrom=advanceTime(start,leapDuration)
  const walk=steeringPath(g,{...u,...to,halberd:null,walkFrom},fightAt)
  return at=>at<=walkFrom?halberdPoint(u,at):walk(walkFirst?advanceTime(at,dt):at)
}

// A hero still outside the attack can step into it on the contact tick.
// Scan each remaining beat separately so entry after a pulse skips it.
function routeEntry(g,u,b,z,times){
  const walkFirst=g.units.indexOf(u)<g.units.indexOf(b)
  // Tempest always advances before boss contact. Only the walk after
  // landing depends on the relative order of the hero and monster.
  const path=fightAt=>u.halberd?leapRoute(g,u,fightAt,walkFirst):homingMotion(g,u,fightAt,walkFirst)
  const ride=u.nimbus&&ridePath(g,u)
  let walk=!ride&&path()
  if(!ride&&!walk)return
  let entry
  for(const at of times){
    const sample=walkFirst?advanceTime(at,dt):at
    const point=ride?ride.before(sample):walk(at)
    if(!point||dangerGap(point,z)>1e-8)continue
    if(!entry){
      entry={at,route:{x:point.x,y:point.y},count:0}
      // Even a shield hit grounds Nimbus at the last safe point.
      // A runner loses rested speed after the walk that met the hit.
      if(ride)ride.ground(sample)
      else if(z.kind==='pulse'&&combatSpeed(u,g.time))walk=path(sample)
    }
    entry.count++
  }
  return entry
}

export function riverWarning(g,landing){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  let warning,entry
  for(const b of dangerSources(g)){
    const z=b.impact
    if(!b.hp||!z||z.hit||!inSight(g,z,u.team,u))continue
    const inside=dangerGap(u,z)<=1e-8
    const enters=landing&&dangerGap(landing,z)<=1e-8
    if(landing&&!inside&&!enters)continue
    const times=contacts(g,u,b,z,landing||u.nimbus?0:u.recall)
    if(!times.length)continue
    const name=z.kind==='slam'?(b===g.storm?'Dragon slam':'Pit slam'):riverMoves[z.kind]
    if(!landing&&(!inside||u.tempestDash||u.nimbus||u.halberd)){
      const route=routeEntry(g,u,b,z,times)
      if(route&&(!warning||warning.at>route.at))warning={zone:z,name,inside,entering:!inside,...route}
      continue
    }
    const threat={zone:z,at:times[0],count:times.length,name,inside}
    if(enters&&(!entry||entry.at>threat.at))entry=threat
    if(inside&&(!warning||warning.at>threat.at)){
      warning=threat
      if(!landing)warning.exit=exitRoute(g,u,b,z,times)
    }
  }
  // Preserve the countdown here while showing the attack at the other
  // end of Flash. Clearing a nearer attack must not hide a later one.
  if(landing&&(warning||entry)){
    return {...(warning||entry),flash:entry?'Inside':'Clear',flashName:(entry||warning).name}
  }
  return warning
}
