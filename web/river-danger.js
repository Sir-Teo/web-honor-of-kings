import {dangerGap,dangerZones,riverBeat,riverMoves,halfSweep} from './river-attacks.js'
import {combatSpeed,homingMotion} from './homing-arrival.js'
import {advancing,riverMotion,aimedRiverMotion,riverPath} from './river-motion.js'
import {ridePath} from './wukong.js'
import {protectedFromGust} from './falcon.js'
import {phaseOf} from './river-clock.js'
import {advanceTime,impactCountdown,impactTime,tickRate} from './match-clock.js'
import {inSight} from './vision.js'
import {clearLine} from './nav.js'
import {distanceOut} from './ground-route.js'
import {walkLocked,walkStep,unsafeWalk} from './ground-danger.js'
import {dist} from './kits.js'

const dt=1/tickRate

const protectedAt=(g,u,z,at)=>!z.pure&&u.immune>at||u.invulnerable>at||u.teleportGuards||g.practice?.guard.has(u)

// Count only beats that can affect the player. A boss can leave in
// mid-roar and an immunity can expire between two contacts.
function contacts(g,u,b,z,recall=u.recall){
  const gust=z.kind==='gust'
  if(gust&&b.stun>g.time||z.seen?.has(u))return []
  const end=b.training||gust?Infinity:phaseOf(b).until??Infinity
  const times=[]
  for(let i=z.index;i<(z.scans??z.count??1);i++){
    const due=i===z.index?z.at:riverBeat(z,i)
    const at=impactTime(g.time,due-g.time)
    if(at>=end||recall&&recall<=at)break
    if(gust?u.untargetableUntil>at||protectedFromGust(u,at):
      !z.seen&&protectedAt(g,u,z,at))continue
    times.push(at)
  }
  return times
}

// Legacy half-circle warnings have a straight back edge.
function clearance(u,v,z){
  const rim=distanceOut(u,v,z)
  if(!halfSweep(z))return rim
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
  for(let i=0;i<(halfSweep(z)?25:24);i++){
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

// A hero still outside the attack can step into it on the contact tick.
// Scan each remaining beat separately so entry after a pulse skips it.
function routeEntry(g,u,b,z,times,motion){
  const walkFirst=g.units.indexOf(u)<g.units.indexOf(b)
  // Scripted movement advances before boss contact. Only the walk after
  // landing depends on the relative order of the hero and monster.
  const path=fightAt=>motion?riverPath(g,motion,fightAt,walkFirst):homingMotion(g,u,fightAt,walkFirst)
  const ride=!motion&&u.nimbus&&ridePath(g,u)
  let walk=!ride&&path()
  if(!ride&&!walk)return
  let entry
  for(const at of times){
    if(z.kind==='gust'&&motion?.guardUntil>at)continue
    const sample=walkFirst?advanceTime(at,dt):at
    const point=ride?ride.before(sample):walk(at)
    if(!point||dangerGap(point,z)>1e-8)continue
    if(z.seen&&protectedAt(g,u,z,at))return
    if(!entry){
      entry={at,route:{x:point.x,y:point.y},count:0}
      // Even a shield hit grounds Nimbus at the last safe point.
      // A runner loses rested speed after the walk that met the hit.
      if(ride)ride.ground(sample)
      else if(z.kind==='pulse'&&combatSpeed(u,g.time))walk=path(sample)
    }
    if(++entry.count===z.count)break
  }
  return entry
}

function scan(g,landing,aim){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  let warning,entry,motion=aim
  for(const [b,z] of dangerZones(g)){
    if(z.hit||!inSight(g,z,u.team,u))continue
    const inside=dangerGap(u,z)<=1e-8
    const enters=landing&&dangerGap(landing,z)<=1e-8
    if(landing&&!inside&&!enters)continue
    const times=contacts(g,u,b,z,landing||aim||u.nimbus?0:u.recall)
    if(!times.length)continue
    const name=z.kind==='slam'?(b===g.storm?'Dragon slam':'Pit slam'):riverMoves[z.kind]
    if(!landing)motion??=riverMotion(g)
    if(!landing&&(!inside||motion||u.tempestDash||advancing(u)||u.nimbus)){
      const route=routeEntry(g,u,b,z,times,motion)
      if(route&&(!warning||warning.at>route.at))warning={zone:z,name,inside,entering:!inside,...route}
      continue
    }
    if(z.seen){
      if(protectedAt(g,u,z,times[0]))continue
      times.length=1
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

export function riverWarning(g,landing){
  return scan(g,landing)
}

// Keep the real warning on the hero. A separate badge on the proposed
// route answers what happens if the player releases the skill now.
export function riverAim(g,current,guide){
  if(!g.input.preview||g.botPlayer||g.replay||!g.player.hp||g.winner!=null||
    g.settings.shotWarnings===false||!dangerZones(g).some(([,z])=>!z.hit))return
  const aim=aimedRiverMotion(g,guide)
  if(!aim)return
  const hit=scan(g,null,aim)
  if(hit){
    const name=hit.name+(hit.count>1?' ×'+hit.count:'')
    return {point:hit.route,labels:['On cast · '+name+' · '+impactCountdown(hit.at,g.time)],state:'danger'}
  }
  if(current?.inside||current?.entering)
    return {point:aim.to,labels:['Clears '+current.name],state:'clear'}
}
