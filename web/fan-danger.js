import {fork} from './unit.js'
import {strikeDash} from './strike-motion.js'
import {combatSpeedChanges,fanDefenseMotion,fanFrames} from './fan-motion.js'
import {walkLocked,walkStep} from './ground-steering.js'
import {fanPath,fanArrival,fanContact} from './fan-contacts.js'
import {recallTick,shroudGuardEnd} from './wukong.js'
import {tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {clearLine} from './nav.js'
import {exposed} from './bot-common.js'

// Share pre-walk distances across headings unless the hero gets a
// directional pursuit bonus. After contact, switch to combat speed.
function walkDistances(g,h,v,steps){
  const travel=[0],fight=[0]
  const fighting=combatSpeedChanges(h,g.time)&&Object.assign(fork(h),{lastFight:g.time,combatUntil:g.time+5})
  for(const {at} of steps){
    travel.push(travel.at(-1)+walkStep(g,h,v,at,1/tickRate))
    if(fighting)fight.push(fight.at(-1)+walkStep(g,fighting,v,at,1/tickRate))
  }
  return {travel,fight:fighting?fight:travel}
}

// Score both passes, including a return that would miss a stationary
// hero. A late dodge can still prevent the second hit.
function fanExit(g,h,legs,hits){
  const {sweeps,steps}=fanFrames(g,legs)
  const tracks=[]
  for(const leg of legs){
    if(leg.seen?.has(h))continue
    const x=h.x-leg.x,y=h.y-leg.y
    const along=x*leg.dx+y*leg.dy,side=x*leg.dy-y*leg.dx
    tracks.push({leg,side,along,frames:sweeps[+leg.back]})
  }
  let distances
  const side=hits[0].leg
  const angle=Math.atan2(side.dx,-side.dy)
  let best=Infinity,exit
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8,v={x:Math.cos(a),y:Math.sin(a)}
    const speed=g.walkSpeed(h,v)
    if(!(speed>0))continue
    if(!distances||h.hero.id===153)distances=walkDistances(g,h,v,steps)
    const {travel,fight}=distances
    for(let d=.5;d<=4;d+=.5){
      const end={x:h.x+v.x*d,y:h.y+v.y*d}
      const cost=d/speed+.01*dist(end,h.spawn)
      if(cost>=best||!clearLine(h,end)||exposed(g,h,end))continue
      let count=0,shroud=h.shroud,guard=0,contact
      for(const {leg,frames,side,along} of tracks){
        const forward=v.x*leg.dx+v.y*leg.dy,lateral=v.x*leg.dy-v.y*leg.dx
        for(const {at,lo,hi,n} of frames){
          if(h.untargetableUntil>at)continue
          const distance=contact==null?travel[n-1]:travel[contact]+fight[n-1]-fight[contact]
          const walked=Math.min(d,distance)
          const x=along+walked*forward
          if(x<lo-1e-8||x>hi+1e-8||Math.abs(side+walked*lateral)>leg.width+1e-8)continue
          if(h.invulnerable>at||guard>at)break
          if(shroud>at){shroud=0;guard=shroudGuardEnd(at)}
          else{count++;contact=n-1}
          break
        }
      }
      if(count>=hits.length||count*10+cost>=best)continue
      best=count*10+cost
      exit={...v,d,hits:count,partial:count>0}
    }
  }
  return exit
}

// Keep the target identity for both passes, including when Flash
// cancels Recall and replaces the current route with a fixed point.
export function fanRisk(g,legs,h,point){
  const motion=!point&&fanDefenseMotion(g,legs,h)
  const hits=[]
  let shroud=h.shroud,guard=0
  for(const leg of legs){
    const hit=point?fanArrival(g.time,leg,h,point):fanContact(g.time,leg,h,motion)
    if(!hit||h.invulnerable>hit.at||guard>hit.at)continue
    if(shroud>hit.at){shroud=0;guard=shroudGuardEnd(hit.at);continue}
    hits.push(hit)
  }
  if(!point&&h.recall&&hits.length&&recallTick(h,g.time)<hits[0].at-1e-8)return []
  return hits
}

export function fanDanger(g,h){
  if(g.replay||g.winner!=null||!h.hp||h.teleportGuards||g.practice?.guard.has(h)||
    g.settings.shotWarnings===false)return
  for(const u of g.heroes){
    const f=u.fan
    if(!u.hp||u.retired||u.team===h.team||f?.x==null||!inSight(g,f,h.team,h))continue
    // A visible outbound shot is public. Its return direction could
    // reveal a caster moving in brush, so only show that leg in sight.
    const legs=fanPath(g.time,u,f,g.concealed(u,h.team)?null:u)
    const hits=fanRisk(g,legs,h)
    if(!hits.length)continue
    const first=hits[0]
    const entering=!strikeDash(h)&&!!first.point&&!fanArrival(g.time,first.leg,h)
    const fixed=h.stun>g.time||h.recall||walkLocked(g,h)
    return {hits,entering,exit:fixed||entering?undefined:fanExit(g,h,legs,hits)}
  }
}
