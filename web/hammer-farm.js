import {fork} from './unit.js'
import {canPetrify} from './contact-control.js'
import {steeringInput,steeringPath} from './ground-steering.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {gainSpinStack,hammerPoint,hammerPowerAt,hammerPulseAt,hurricaneHammer,shockAndAwe,spinPulses} from './wuyan.js'

export const activeHammer=(u,team)=>(u.quake||u.hurricane)&&u.team===team&&u.hp&&!u.retired

// The dash moves before each pulse. Steering resumes after landing,
// with each new speed stack available on the pulse tick's walk.
function hammerPath(g,u){
  const t=g.time,dash=!(u.stun>advanceTime(t,1/tickRate))&&u.hammerDash
  const moving=u===(g.livePlayer??g.player)&&!g.botPlayer&&steeringInput(g)
  const end=dash?.end??t
  const landing=dash?hammerPoint(u,t,end-t):u
  if(!moving)return at=>at<end?hammerPoint(u,t,at-t):landing
  const spin={...u.hurricane}
  const runner=Object.assign(fork(u),{x:landing.x,y:landing.y,
    walkFrom:Math.max(end,u.walkFrom||0),hurricane:spin})
  const path=steeringPath(g,runner)
  return at=>{
    while(spin.count<spinPulses&&hammerPulseAt(spin,spin.count)<=at+1e-8){
      path(impactTime(t,hammerPulseAt(spin,spin.count)-t))
      gainSpinStack(spin)
    }
    return at<end?hammerPoint(u,t,at-t):path(at)
  }
}

// Shock and Awe locks its center on cast. Hurricane Hammer samples
// the current center and the victim's distance again on every turn.
export function hammerFrames(g,team,seconds,include){
  if(g.replay)return
  const events=[],paths=new Map(),end=g.time+seconds+1e-8
  for(const u of g.heroes){
    if(!activeHammer(u,team))continue
    const {quake,hurricane:spin}=u
    if(quake&&quake.warning.strike.life===u.life){
      const at=impactTime(g.time,quake.end-g.time),radius=shockAndAwe.width
      if(at<=end&&include(quake.center,radius,u,quake.center))
        events.push({u,at,center:quake.center,radius,point:u,quake})
    }
    if(!spin)continue
    const path=hammerPath(g,u)
    paths.set(u,path)
    for(let i=spin.count;i<spinPulses;i++){
      const at=impactTime(g.time,hammerPulseAt(spin,i)-g.time)
      if(at>end)break
      const center=path(at),radius=hurricaneHammer.reach
      if(include(center,radius,u,u))events.push({u,at,center,radius,point:center,spin})
    }
  }
  if(!events.length)return
  events.sort((a,b)=>a.at-b.at)
  let next=0
  const stone=new Map()
  return {last:events.at(-1).at,paths,advance(frame,hit){
    while(next<events.length&&events[next].at<=frame.time+1e-8){
      const {u,at,center,radius,point,quake,spin}=events[next++]
      for(const b of frame.enemies(u,radius,center)){
        if(b.invulnerable>at||b.immune>at&&!(b.shroud>at))continue
        // Never roll petrification in a preview. A moving victim may
        // have stopped at a prior contact instead of reaching this one.
        const p=stone.get(b)
        if(p&&(p.x!==b.x||p.y!==b.y))continue
        if(!(b.shroud>at)&&canPetrify(u,b,at))stone.set(b,{x:b.x,y:b.y})
        const power=quake?quake.damage(b):hammerPowerAt(spin,Math.hypot(center.x-b.x,center.y-b.y))
        const name=quake?'Shock and Awe':power>spin.power?'Hurricane edge':'Hurricane'
        hit({u,at,power,name,point},b)
      }
    }
  }}
}
