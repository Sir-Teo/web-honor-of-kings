import {fanTrace,fanPath,fanArrival,fanThrow,assistedFan} from './fan-contacts.js'
import {fanCrossing} from './xiao-qiao.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {previewWait} from './skill-buffer.js'
import {fanMotion,fanCurve} from './fan-motion.js'
import {fanRelease,fanDistance,fanWidth,fanFront} from './qiao-timing.js'
import {flashLanding,flashTurn} from './common.js'
import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {sweepWindows,windows,turn,margin,facing} from './aim-windows.js'
import {coversStrike} from './strike-shapes.js'

// Fan keeps walking through the draw. The live queue drains before
// this tick's walk, so it includes a step that held aim has yet to take.
export function fanOrigin(g,u,queued=false){
  if(u!==g.player||g.botPlayer||g.replay||!steeringInput(g))return u
  const release=u.fan?.release??advanceTime(g.time,fanRelease+previewWait(g,0))
  return queued?steerBefore(g,u,release,g.time-1/tickRate,u,0):steerBefore(g,u,release)
}

function forecast(g,u,f,hidden,catcher,origin=catcher===u?fanOrigin(g,u):catcher){
  const moving=catcher===u&&origin!==u
  const legs=fanPath(g.time,u,f,origin),back=legs.at(-1)
  function trace(first){
    if(moving&&back?.back)back.curve=fanCurve(g,u,back,first)
    const motion=fanMotion(g,u,legs,hidden)
    if(back?.curve)motion.trackedLegs=legs
    return {trace:fanTrace(g,u,f,hidden,origin,Infinity,motion),motion}
  }
  const pass=trace()
  // Only an unblocked hit grants the caster Breeze. That first contact
  // cannot depend on the speed it grants, so a single recheck suffices.
  if(moving){
    let first=Infinity
    for(const {hits} of pass.trace.contacts.values())for(const hit of hits)if(!hit.blocked)first=Math.min(first,hit.at)
    if(first!==Infinity)return trace(first)
  }
  return pass
}

// Preview an actual cast, a held throw or a proposed Flash landing.
// After release the current fan is fixed and only the catcher changes.
export function fanPreview(g,u,aim,hidden,catcher=u){
  const f=u.fan??fanThrow(g,u,aim)
  const {trace,motion}=forecast(g,u,f,hidden,catcher)
  const trails=[]
  if(motion)for(const {e,points} of motion.paths.values()){
    if(!points||!e.hero||e.halberd)continue
    const entry=trace.contacts.get(e)
    if(entry){
      if(entry.point)trails.push({target:e,p:entry.point,inside:true})
      continue
    }
    for(const leg of trace.legs){
      const hit=fanArrival(g.time,leg,e)
      if(!hit)continue
      const p=points[Math.round((hit.at-g.time)*tickRate)-1]
      if(p)trails.push({target:e,p,inside:false})
      break
    }
  }
  for(const [target,{point}] of trace.contacts){
    if(target.halberd&&point&&point!==target)trails.push({target,p:point,inside:true})
  }
  // Keep misses out of the damage and steering calculations. Only
  // explain a dodge while a visible windup is actually in the line.
  const dodges=[]
  for(const e of g.heroes){
    if(!e.halberd||!e.hp||e.team===u.team||e.untargetableUntil>g.time||
      trace.contacts.has(e)||hidden(e))continue
    if(trace.legs.some(leg=>!leg.seen?.has(e)&&(leg.curve?
      leg.curve.some(step=>fanCrossing(step,e,step.length)!=null):fanCrossing(leg,e,leg.length)!=null)))dodges.push(e)
  }
  return {...trace,trails,motion,dodges}
}

// Put the returning boxes on the outward axis. At the tip the same
// position can qualify on both legs, so keep their windows separate.
function headings(u,motion,advance,primary,group,area,direct,walking){
  // Split spans at the edge of the forward half-circle. A close runner
  // can cross the caster before the midpoint of an otherwise useful span.
  const side=Math.atan2(direct.y,direct.x)+Math.PI/2
  const cuts=[(side+turn)%turn,(side+Math.PI)%turn]
  const end=advance+fanDistance
  const passes=motion.sweeps.map((frames,back)=>frames.map(({lo,hi,width})=>
    back?{lo:end-hi,hi:end-lo,width}:{lo:advance+lo,hi:advance+hi,width}))
  for(const {e,points} of motion.paths.values()){
    if(e!==primary&&!group)continue
    if(!points||e===primary&&!walking)windows(cuts,area,u,e,0)
    if(!points)continue
    for(const [i,steps] of passes.entries()){
      const start=motion.sweeps[i][0].n-1
      for(const [a,b] of sweepWindows(u,steps,points,start))
        cuts.push((a+turn)%turn,b%turn)
    }
  }
  return cuts.sort((a,b)=>a-b)
}

// Keep both passes on the selected hero whenever possible. An extra
// soldier may take the first full-power hit even if the hero count ties.
export function botFan(g,u,primary,direct){
  return tapFan(g,u,primary,direct,false,{bot:true})
}

export function tapFan(g,u,primary,direct,locked,{flash=false,bot=false,origin=u,position=primary}={}){
  const group=bot||g.settings.groupAim&&!locked
  const landing=flash?flashLanding(u,direct):origin
  if(!landing)return direct
  const f=flash?u.fan:fanThrow(g,u,direct,bot)
  const visibility=new Map()
  function hidden(e){
    if(!visibility.has(e))visibility.set(e,g.concealed(e,u.team))
    return visibility.get(e)
  }
  const walking=origin!==u
  let motion=fanMotion(g,u,fanPath(g.time,u,f,landing),hidden,bot)
  if(walking&&!motion){
    const paths=new Map()
    for(const e of g.heroes)if(e.hp&&e.team!==u.team&&!hidden(e))paths.set(e,{e})
    motion={paths,sweeps:[]}
  }
  if(!motion||!motion.paths.has(primary))
    return bot?null:group&&!flash?assistedFan(g,u,primary,direct):direct
  if(!walking&&!group&&!motion.paths.get(primary).points)return direct
  const advance=dist(origin,landing)
  const area={lo:advance-fanFront,hi:advance+fanDistance+fanFront,width:fanWidth}
  const cuts=headings(origin,motion,advance,primary,group,area,direct,walking)
  if(walking){
    // A near target can leave the returning box even while the outgoing
    // leg crosses its center. Try both flanks inside the outward window.
    const center=Math.atan2(direct.y,direct.x)
    const arc=Math.asin(Math.min(1,fanWidth/dist(origin,position)))
    for(const offset of [-.5,0,.5])cuts.push((center+offset*arc+turn)%turn)
    cuts.sort((a,b)=>a-b)
  }
  function score(v,catcher){
    const shot=flash?f:{...f,dx:v.x,dy:v.y}
    const {contacts}=origin!==u?forecast(g,u,shot,hidden,u,origin).trace:fanTrace(g,u,shot,hidden,catcher,Infinity,motion)
    let main=0,out=0,power=0,total=0
    for(const [e,{hits}] of contacts){
      if(!e.hero||e.teleportGuards||g.practice?.guard.has(e))continue
      for(const hit of hits){
        if(hit.blocked||e.recall>g.time&&e.recall<hit.at-1e-8)continue
        if(e===primary){
          main++
          if(!hit.back)out++
          power+=hit.power
        }
        if(group||e===primary)total+=hit.power
      }
    }
    return {main,out,power,total,stop:+coversStrike(area,origin,v,position)}
  }
  let best=score(direct,landing),aim=direct,room=0
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<2*margin)continue
    const v=facing(cuts[i]+width/2)
    if(v.x*direct.x+v.y*direct.y<=0)continue
    const point=flash?flashTurn(u,landing,v):u
    if(!point)continue
    const rank=score(v,point)
    if(!rank.main)continue
    const gain=rank.main-best.main||rank.out-best.out||rank.total-best.total||
      rank.power-best.power||rank.stop-best.stop
    if(gain<0||!gain&&(aim===direct||width<=room))continue
    best=rank
    aim=v
    room=width
  }
  return bot&&!best.main?null:aim
}
