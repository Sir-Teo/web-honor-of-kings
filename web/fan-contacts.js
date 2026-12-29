import {projectSpellSequence} from './team-aid.js'
import {strikeDash} from './strike-motion.js'
import {previewWait} from './skill-buffer.js'
import {minionMagicDamage} from './strikes.js'
import {fanFrames,movingFanArrival,fanMotion} from './fan-motion.js'
import {fanCrossing,fanPower,qiaoDamage} from './xiao-qiao.js'
import {fanRelease,fanSpeed,fanFront,fanWidth,fanDistance} from './qiao-timing.js'
import {shroudGuardEnd} from './wukong.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

// Flash turns the windup. Once the fan has left, moving its owner can
// only change the catch point. Never change the live projectile here.
export function fanPath(t,u,f,catcher=u){
  const legs=[]
  const origin=f.x==null?catcher:f
  let {x,y}=origin
  let wait=Math.max(0,f.release-t)
  if(f.left){
    const dx=f.x==null&&catcher.face&&catcher!==u?catcher.face.x:f.dx
    const dy=f.x==null&&catcher.face&&catcher!==u?catcher.face.y:f.dy
    legs.push({x,y,dx,dy,width:f.width,length:f.left,wait,seen:f.seen,back:false})
    x+=f.left*dx
    y+=f.left*dy
    wait+=f.left/fanSpeed
  }
  if(catcher){
    const dx=catcher.x-x,dy=catcher.y-y,length=Math.hypot(dx,dy)
    if(length>1e-8)legs.push({x,y,dx:dx/length,dy:dy/length,width:f.width,
      length,wait,seen:f.left?null:f.seen,back:true})
  }
  return legs
}

// At the turn the same tick can sweep both legs. Advance from the
// original release time so rounding the turn never delays the return.
export function fanArrival(t,leg,e,point=e){
  if(leg.seen?.has(e))return
  if(leg.curve&&point===e)return movingFanArrival(leg,e,null,leg.curve)
  // A committed leap can enter a leg from outside its original line.
  // Scan both edges, including a touchdown behind the leading edge.
  if(e.halberd&&point===e){
    const {sweeps}=fanFrames({time:t},[leg])
    return movingFanArrival(leg,e,null,sweeps[+leg.back])
  }
  const along=fanCrossing(leg,point,leg.length)
  if(along==null)return
  const wait=leg.wait+Math.max(0,along-fanFront)/fanSpeed
  let at=impactTime(t,wait)
  if(e.untargetableUntil>at){
    at=impactTime(t,e.untargetableUntil-t)
    const end=impactTime(t,leg.wait+Math.min(leg.length,along+fanFront)/fanSpeed)
    if(at>end||at-t-1/tickRate>leg.wait+(along+fanFront)/fanSpeed+1e-8)return
  }
  return {at,along,leg,target:e}
}

export function fanContact(t,leg,e,motion){
  const points=motion?.paths.get(e)?.points
  return points||leg.curve||e.halberd&&motion?movingFanArrival(leg,e,points,motion.sweeps[+leg.back]):fanArrival(t,leg,e)
}

// A hero defeated on the way out cannot weaken the return. Dark
// Curtain can leave them alive and immune through only part of it.
function missesReturn(g,e,entry,at,viewer){
  const first=entry.hits[0]
  if(!first||first.blocked||e.teleportGuards||g.practice?.guard.has(e))return false
  const {health,curtainUntil}=projectSpellSequence(g,e,[first],viewer)
  return !health||curtainUntil>at
}

// Use a private record per target. An immune or blocked contact still
// consumes that leg, but does not reduce the power of subsequent hits.
export function fanTrace(g,u,f,hidden,catcher=u,horizon=Infinity,motion){
  const legs=motion?.trackedLegs??motion?.legs??fanPath(g.time,u,f,catcher),contacts=new Map()
  let count=f.hits
  for(const leg of legs){
    if(leg.wait>horizon+1e-8)break
    const events=[]
    for(const e of g.units){
      if(!e.hp||e.team===u.team||e.kind==='base'||e.kind==='tower'||e.returning)continue
      const contact=fanContact(g.time,leg,e,motion)
      if(!contact||contact.at>g.time+horizon+1e-8||hidden(e))continue
      events.push(contact)
    }
    events.sort((a,b)=>a.at-b.at||a.along-b.along)
    for(const event of events){
      const {at,target:e}=event
      let entry=contacts.get(e)
      if(!entry)contacts.set(e,entry={hits:[],guard:0,shroud:e.shroud})
      if(entry.fallen||e.invulnerable>at||entry.guard>at)continue
      if(leg.back&&e.hero&&missesReturn(g,e,entry,at,motion?.legs?e.team:u.team))continue
      const blocked=entry.shroud>at
      if(blocked){
        entry.shroud=0
        entry.guard=shroudGuardEnd(at)
      }
      const power=fanPower(f.power,count)
      entry.hits.push({at,power,u,slot:0,spell:true,magic:true,source:f,back:leg.back,blocked})
      if(!blocked){
        if(event.point&&event.point!==e)entry.point??=event.point
        // A lethal outward hit spends power once, even at a turn where
        // the two sweeps share a tick. A protected soldier stays in play.
        if(!leg.back&&e.kind==='minion'&&!e.teleportGuards&&!g.practice?.guard.has(e)&&
          minionMagicDamage(g,u,e,power,at)>=e.hp)entry.fallen=true
        count++
      }
    }
  }
  return {legs,contacts}
}

export function fanThrow(g,u,v,bot=false){
  const wait=!bot&&u===g.player?previewWait(g,0):0
  return {dx:v.x,dy:v.y,release:advanceTime(g.time,wait+fanRelease),left:fanDistance,width:fanWidth,
    hits:0,power:qiaoDamage(u,0)}
}

export function fanAim(g,u,v,hidden){
  const f=fanThrow(g,u,v)
  const motion=g.heroes.some(e=>strikeDash(e)&&e.team!==u.team)?fanMotion(g,u,fanPath(g.time,u,f),hidden):undefined
  return fanTrace(g,u,f,hidden,u,Infinity,motion)
}

// Keep the selected hero in both sweeps. Prefer more total hero damage
// at the same contact count, including falloff from visible soldiers.
// A small margin inside the box leaves room for target movement.
export function assistedFan(g,u,primary,aim){
  const d=aim.distance
  if(!(d>fanWidth&&d<=fanDistance+fanFront)||g.concealed(primary,u.team))return aim
  const seen=new Map()
  function hidden(e){
    if(!seen.has(e))seen.set(e,g.concealed(e,u.team))
    return seen.get(e)
  }
  let best=0,choice=aim
  for(const side of [0,-.5,.5,-1,1]){
    const sin=side*(fanWidth-.25)/d,cos=Math.sqrt(1-sin*sin)
    const v=side?{x:aim.x*cos-aim.y*sin,y:aim.y*cos+aim.x*sin,distance:d}:aim
    const {contacts}=fanAim(g,u,v,hidden)
    if(!contacts.get(primary)?.hits.some(hit=>!hit.blocked))continue
    let score=0
    for(const [e,{hits}] of contacts){
      if(!e.hero||e.teleportGuards||g.practice?.guard.has(e))continue
      for(const hit of hits)if(!hit.blocked)score+=hit.power
    }
    if(score>best+1e-8){best=score;choice=v}
  }
  return choice
}
