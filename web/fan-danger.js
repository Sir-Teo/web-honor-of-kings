import {fanPath,fanArrival} from './fan-contacts.js'
import {fanSpeed,fanFront} from './qiao-timing.js'
import {shroudGuardEnd} from './wukong.js'
import {impactTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {clearLine} from './nav.js'
import {exposed} from './bot-common.js'

// Precompute each sweep along the current ray. The two boxes can
// overlap on the turn tick, before the next movement command runs.
function boxes(t,h,leg){
  const x=h.x-leg.x,y=h.y-leg.y
  const along=x*leg.dx+y*leg.dy,side=x*leg.dy-y*leg.dx
  const start=Math.round((impactTime(t,leg.wait)-t)*tickRate)
  const end=Math.round((impactTime(t,leg.wait+leg.length/fanSpeed)-t)*tickRate)
  const frames=[]
  for(let i=start;i<=end;i++){
    const at=impactTime(t,i/tickRate)
    if(h.untargetableUntil>at)continue
    const lo=Math.max(0,((i-1)/tickRate-leg.wait)*fanSpeed)-fanFront
    const hi=Math.min(leg.length,(i/tickRate-leg.wait)*fanSpeed)+fanFront
    frames.push({at,lo:lo-along,hi:hi-along,elapsed:(i-1)/tickRate})
  }
  return {leg,side,frames}
}

// Score both passes, including a return that would miss a stationary
// hero. A late dodge can still prevent the second hit.
function fanExit(g,h,legs,hits){
  const tracks=legs.filter(l=>!l.seen?.has(h)).map(l=>boxes(g.time,h,l))
  const side=hits[0].leg
  const angle=Math.atan2(side.dx,-side.dy)
  let best=Infinity,exit
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8,v={x:Math.cos(a),y:Math.sin(a)}
    const speed=g.walkSpeed(h,v)
    if(!(speed>0))continue
    for(let d=.5;d<=4;d+=.5){
      const end={x:h.x+v.x*d,y:h.y+v.y*d}
      const cost=d/speed+.01*dist(end,h.spawn)
      if(cost>=best||!clearLine(h,end)||exposed(g,h,end))continue
      let count=0,shroud=h.shroud,guard=0
      for(const {leg,frames,side} of tracks){
        const forward=v.x*leg.dx+v.y*leg.dy,lateral=v.x*leg.dy-v.y*leg.dx
        for(const {at,lo,hi,elapsed} of frames){
          const travel=Math.min(d,elapsed*speed)
          const x=travel*forward
          if(x<lo-1e-8||x>hi+1e-8||Math.abs(side+travel*lateral)>leg.width+1e-8)continue
          if(h.invulnerable>at||guard>at)break
          if(shroud>at){shroud=0;guard=shroudGuardEnd(at)}
          else count++
          break
        }
      }
      if(count>=hits.length||count*10+cost>=best)continue
      best=count*10+cost
      exit={...v,d,hits:count}
    }
  }
  return exit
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
    const hits=[]
    let shroud=h.shroud,guard=0
    for(const leg of legs){
      const hit=fanArrival(g.time,leg,h)
      if(!hit||h.invulnerable>hit.at||guard>hit.at)continue
      if(shroud>hit.at){shroud=0;guard=shroudGuardEnd(hit.at);continue}
      hits.push(hit)
    }
    if(!hits.length||h.recall&&h.recall<hits[0].at-1e-8)continue
    const t=g.time
    const fixed=h.stun>t||h.beam>t||h.teleport||h.hammerDash||h.mechJump
    return {hits,exit:fixed?undefined:fanExit(g,h,legs,hits)}
  }
}
